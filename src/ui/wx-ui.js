// 《咔嚓捏捏铺》原创「治愈手作小店」微信小游戏总控层（纯原生 Canvas 2D · 60 FPS 高锐度直绘）
// 零 WebGL/Three.js 纹理上传瓶颈，Retina 原生矢量描边，整合顾客接单、32 款全品类解压台、三步淋蜡手作台与灵动岛四边安全区。
import { TOY_MAP, getToyMeta } from '../game/catalog.js';
import {
  createSaveStore,
  sanitizeRecipe,
  formatRecipeLabel,
  decodeRecipeQuery,
  encodeRecipeQuery,
} from '../game/save.js';
import { getCurrentOrder } from '../game/orders.js';
import { createAnalytics } from '../game/analytics.js';
import { ARTISAN_THEMES, createFxLayer, drawPill, drawText, drawCustomerAvatar } from './artisan-kit.js';
import { drawPlayStage } from './play-view.js';
import { drawHomeView } from './home-view.js';

const TEMP_CYCLE = ['chilled', 'room', 'warm'];
const TRAY_CYCLE = ['ceramic', 'wood', 'silicone'];

export function startWxUI({
  title,
  launchToys,
  canvas,
  width,
  height,
  dpr,
  engine,
  audio,
  createOffscreenCanvas,
  loadImage,
  menu,
  safe = { top: 0, right: 0, bottom: 0, left: 0 },
  wxPlatform,
  launchQuery = {},
  rewardedAd = null,
}) {
  const nie = engine;
  const g = canvas.getContext('2d');
  let W = width, H = height;
  // 直接原生 Canvas 2D 渲染：最高支持 3x Retina 物理像素，字体与描边极度锐利且零 GPU 纹理上传开销！
  let s = Math.min(Math.max(1, dpr || 2), 3);

  function syncCanvasSize() {
    canvas.width = Math.round(W * s);
    canvas.height = Math.round(H * s);
  }
  syncCanvasSize();

  const saveStore = createSaveStore(wxPlatform.storage);
  if (!ARTISAN_THEMES[saveStore.data.theme]) {
    saveStore.data.theme = 'wood';
    saveStore.persist();
  }
  const analytics = createAnalytics((ev, props) => wxPlatform.reportEvent(ev, props));
  const fx = createFxLayer();
  analytics.track('app_enter', { platform: 'wx', renderer: 'canvas2d' });

  audio.setMuted(!saveStore.data.sound);

  function getTheme() {
    return ARTISAN_THEMES[saveStore.data.theme] || ARTISAN_THEMES.wood;
  }

  function computeSafeInsets(winW, winH, rawSafe, curMenu) {
    const mobileLand = winW > winH && winH <= 540;
    const sL = Math.max(mobileLand ? 68 : 14, (rawSafe?.left || 0) + 12);
    const sR = Math.max(mobileLand ? 68 : 14, (rawSafe?.right || 0) + 12);
    const tY = curMenu ? Math.max(curMenu.top, (rawSafe?.top || 0) + 8) : Math.max(mobileLand ? 12 : 18, (rawSafe?.top || 0) + 8);
    const tH = curMenu ? Math.max(34, curMenu.height) : 36;
    const rS = curMenu ? Math.max(winW - curMenu.left + 10, sR) : sR;
    const bP = Math.max(14, (rawSafe?.bottom || 0) + 8);
    return { safeLeft: sL, safeRight: sR, topY: tY, topH: tH, rightSafe: rS, botPad: bP };
  }
  let { safeLeft, safeRight, topY, topH, rightSafe, botPad } = computeSafeInsets(W, H, safe, menu);

  const state = {
    title,
    page: 'home',             // 'home' | 'play'
    homeTab: 'counter',       // 'counter' | 'shelf' | 'recipes' | 'studio'
    shelfCat: 'all',          // 'all' | 'crisp' | 'ball' | 'fizz' | 'other'
    curToyId: 'peach',
    curTitle: '爆浆白桃',
    curTool: 'poke',
    curPct: 0,
    curIsWax: true,
    curSessionId: 0,
    curIsDaily: false,
    activeOrder: null,
    orderJustCompleted: false,
    orderCompleteText: '',
    crispCombo: 0,
    comboUntil: 0,
    drawerOpen: false,
    workshopOpen: false,
    workshopStep: 1,
    goldGrantedDraft: false,
    unlockModalToy: null,
    qualityTier: 'high',
    scrollY: 0,
    scrollVel: 0,
    maxScroll: 0,
    draft: sanitizeRecipe({
      shape: 'peach',
      coreStyle: 'burst',
      coreColor: '#ff96b2',
      waxColor: '#fffaf5',
      waxLayers: 2,
      tempMode: 'chilled',
      trayKind: 'ceramic',
      topping: 'sprinkles',
    }),
  };

  let toastText = '';
  let toastUntil = 0;
  let dirty = true;
  let hits = [];
  let pressedId = null;

  const thumbs = {};
  for (const t of launchToys) {
    loadImage(t.thumb, im => { thumbs[t.id] = im; dirty = true; });
  }
  const art = { shopBg: null, shopBgCache: null, customerSheet: null };
  function rebuildShopBgCache() {
    if (!art.shopBg || !art.shopBg.width) return;
    const bc = createOffscreenCanvas();
    bc.width = Math.round(W * s);
    bc.height = Math.round(H * s);
    const bgCtx = bc.getContext('2d');
    const ir = art.shopBg.width / art.shopBg.height;
    const cr = bc.width / bc.height;
    let sw = art.shopBg.width, sh = art.shopBg.height, sx = 0, sy = 0;
    if (cr > ir) { sh = art.shopBg.width / cr; sy = (art.shopBg.height - sh) * 0.55; }
    else { sw = art.shopBg.height * cr; sx = (art.shopBg.width - sw) * 0.5; }
    bgCtx.drawImage(art.shopBg, sx, sy, sw, sh, 0, 0, bc.width, bc.height);
    art.shopBgCache = bc;
  }
  loadImage('shop-bg.jpg', im => { art.shopBg = im; rebuildShopBgCache(); dirty = true; });
  loadImage('customers.jpg', im => { art.customerSheet = im; dirty = true; });

  function toast(msg, ms = 2200) {
    toastText = msg;
    toastUntil = Date.now() + ms;
    dirty = true;
  }

  function openToySession(toyId, opts = {}) {
    state.curSessionId += 1;
    state.curToyId = toyId;
    state.curIsDaily = !!opts.isDailyTaste;
    state.activeOrder = opts.order || null;
    state.orderJustCompleted = false;
    state.orderCompleteText = '';
    const meta = getToyMeta(toyId);
    state.curTitle = opts.title || (meta ? meta.name : '定制脆皮');
    state.curPct = 0;
    state.curIsWax = meta ? meta.gameplay === 'wax' : true;
    state.drawerOpen = false;
    state.workshopOpen = false;
    state.unlockModalToy = null;
    state.page = 'play';
    nie.setPaused?.(false);
    saveStore.beginToySession(state.curSessionId, toyId);

    nie.enterToyById(toyId, {
      title: state.curTitle,
      tempMode: opts.tempMode || (meta ? meta.defaultTemp : 'chilled'),
      trayKind: opts.trayKind || saveStore.data.lastTrayKind || 'ceramic',
      diyRecipe: opts.diyRecipe || null,
    });
    nie.selectTool(state.curTool);
    analytics.track('playable_ready', { toy: toyId, hasOrder: !!state.activeOrder });
    dirty = true;
  }

  function startOrder(ord) {
    openToySession(ord.toy, {
      title: ord.title,
      tempMode: ord.tempMode,
      trayKind: ord.trayKind,
      diyRecipe: ord.diy || null,
      isDailyTaste: !!ord.isDailyTaste,
      order: ord,
    });
  }

  function enterLiveWorkshop() {
    state.page = 'play';
    nie.setPaused?.(false);
    state.drawerOpen = false;
    state.workshopOpen = true;
    state.workshopStep = 1;
    state.orderJustCompleted = false;
    const clean = sanitizeRecipe(state.draft);
    nie.enterToyById('diy', {
      title: '淋蜡手作台',
      tempMode: clean.tempMode,
      trayKind: clean.trayKind,
      diyRecipe: clean,
    });
    dirty = true;
  }

  function applyEntryQuery(query) {
    if (!query || typeof query !== 'object') return false;
    const shared = decodeRecipeQuery(query);
    if (shared) {
      openToySession('diy', {
        title: `好友配方 · ${formatRecipeLabel(shared)}`,
        tempMode: shared.tempMode,
        trayKind: shared.trayKind,
        diyRecipe: shared,
      });
      toast('已载入好友同款手作配方');
      return true;
    }
    if (query.toy && TOY_MAP[query.toy]) {
      openToySession(query.toy);
      return true;
    }
    return false;
  }

  function shareRecipeCard(recipe) {
    const clean = sanitizeRecipe(recipe);
    analytics.track('share_click', { shape: clean.shape, layers: clean.waxLayers });
    wxPlatform.shareAppMessage({
      title: `我在《${title}》做的${formatRecipeLabel(clean)}，来听它咔嚓裂开！`,
      imageUrl: 'share.jpg',
      query: encodeRecipeQuery(clean),
    });
  }

  nie.onTactile?.(ev => {
    if (state.page !== 'play') return;
    const now = Date.now();
    state.crispCombo = now < state.comboUntil ? state.crispCombo + 1 : 1;
    state.comboUntil = now + 1600;
    fx.spawnTactile(ev.kind, ev.x, ev.y, ev.tempMode);
    if (saveStore.data.vibrate) {
      wxPlatform.vibrateShort(ev.kind === 'peel' ? 'medium' : 'light');
    }
  });

  nie.onProgress(ev => {
    if (state.page !== 'play' || state.workshopOpen) return;
    state.curIsWax = !!ev.isWax;
    state.curPct = ev.pct;
    const targetPct = state.activeOrder ? (state.activeOrder.targetPct || 80) : (ev.isWax ? 96 : 100);
    const reached = ev.pct >= targetPct || ev.complete;

    if (reached && !state.orderJustCompleted) {
      const res = saveStore.settleRound(state.curSessionId, state.curIsDaily);
      state.orderJustCompleted = true;
      audio.celebrate();
      fx.spawnCelebration(W, H);
      if (res.coinsAdded > 0) fx.spawnCoinPop(W / 2, H * 0.42, res.coinsAdded);

      if (state.activeOrder) {
        state.orderCompleteText = res.coinsAdded > 0
          ? `${state.activeOrder.customer.name}超满意！+${res.coinsAdded} 金币`
          : `${state.activeOrder.customer.name}超满意！可继续捏`;
      } else if (res.stampAdded) {
        analytics.track('daily_stamp', { weekCount: res.weekStamps.count });
        state.orderCompleteText = `试吃盖章！+${res.coinsAdded}币 · 周印章 ${res.weekStamps.count}/3`;
      } else if (res.coinsAdded > 0) {
        state.orderCompleteText = `解压达成！+${res.coinsAdded} 金币`;
      } else {
        state.orderCompleteText = '全碎达成！划过托盘还能碾碎蜡片';
      }
      if (res.coinsAdded > 0 || res.stampAdded) {
        analytics.track('session_complete', { toy: ev.toy, isOrder: !!state.activeOrder, coinsAdded: res.coinsAdded });
      }
    }
  });

  const actions = {
    goHome() {
      state.drawerOpen = false;
      state.workshopOpen = false;
      state.orderJustCompleted = false;
      state.page = 'home';
      state.scrollY = 0;
      state.scrollVel = 0;
      nie.setPaused?.(true);
      dirty = true;
    },
    switchHomeTab(tab) {
      state.homeTab = tab;
      state.scrollY = 0;
      state.scrollVel = 0;
      dirty = true;
    },
    setShelfCategory(cat) {
      state.shelfCat = cat;
      state.scrollY = 0;
      state.scrollVel = 0;
      dirty = true;
    },
    startOrder(ord) { startOrder(ord); },
    startNextOrder() {
      const next = getCurrentOrder(saveStore.data.squeezeRounds || 0);
      startOrder(next);
    },
    toggleSound() {
      saveStore.data.sound = !saveStore.data.sound;
      saveStore.persist();
      audio.setMuted(!saveStore.data.sound);
      toast(saveStore.data.sound ? 'ASMR 音效已开启' : '已静音（保留裂纹与拟声词反馈）');
      dirty = true;
    },
    toggleVibrate() {
      saveStore.data.vibrate = !saveStore.data.vibrate;
      saveStore.persist();
      toast(saveStore.data.vibrate ? '破壳轻振已开启' : '破壳轻振已关闭');
      dirty = true;
    },
    selectTool(id) {
      state.curTool = id;
      nie.selectTool(id);
      dirty = true;
    },
    resetToy() {
      nie.loadToy(state.curToyId);
      state.curPct = 0;
      state.orderJustCompleted = false;
      toast('已复原全新状态');
      dirty = true;
    },
    toggleDrawer() {
      state.drawerOpen = !state.drawerOpen;
      dirty = true;
    },
    cycleTemp() {
      const next = TEMP_CYCLE[(TEMP_CYCLE.indexOf(nie.PRO.tempMode) + 1) % TEMP_CYCLE.length];
      nie.setTempMode(next, true);
      saveStore.data.lastTempMode = next;
      saveStore.persist();
      toast(next === 'chilled' ? '冰箱冰脆 -4°C：更易脆裂、声更清亮' : next === 'warm' ? '手温捂热 36°C：黏软醇厚' : '已切换室温 22°C');
      dirty = true;
    },
    cycleTray() {
      const next = TRAY_CYCLE[(TRAY_CYCLE.indexOf(nie.PRO.trayKind) + 1) % TRAY_CYCLE.length];
      nie.setTray(next, true);
      saveStore.data.lastTrayKind = next;
      saveStore.persist();
      toast(`托盘已换：${next === 'wood' ? '胡桃木盘' : next === 'silicone' ? '硅胶防滑垫' : '釉面陶瓷盘'}`);
      dirty = true;
    },
    openWorkshop() { enterLiveWorkshop(); },
    openWorkshopFromHome() { enterLiveWorkshop(); },
    setWorkshopStep(step) { state.workshopStep = step; dirty = true; },
    closeWorkshop() {
      state.workshopOpen = false;
      dirty = true;
    },
    updateDraft(patch) {
      Object.assign(state.draft, patch);
      state.draft = sanitizeRecipe(state.draft);
      if (patch.trayKind) nie.setTray(patch.trayKind, true);
      nie.setDiyRecipe?.(state.draft);
      dirty = true;
    },
    async pickWorkshopTopping(v) {
      if (v !== 'gold' || state.goldGrantedDraft) {
        actions.updateDraft({ topping: v });
        return;
      }
      if (saveStore.data.goldFoilTrials > 0) {
        saveStore.consumeGoldFoilTrial();
        state.goldGrantedDraft = true;
        actions.updateDraft({ topping: 'gold' });
        toast(`已用 1 张金箔券（余 ${saveStore.data.goldFoilTrials} 张）`);
        return;
      }
      const adGate = saveStore.canShowRewardedAd(Date.now(), false);
      if (!rewardedAd || !adGate.allowed) return;
      const reqId = `wx_gold_${Date.now()}`;
      nie.setPaused(true);
      analytics.track('ad_show', { placement: 'workshop_gold', requestId: reqId });
      const res = await rewardedAd.show();
      nie.setPaused(false);
      if (res.completed) {
        analytics.track('ad_complete', { placement: 'workshop_gold', requestId: reqId });
        const grant = saveStore.recordAdRewardGranted(reqId);
        if (grant.granted) {
          analytics.track('ad_reward', { placement: 'workshop_gold', requestId: reqId });
          state.goldGrantedDraft = true;
          actions.updateDraft({ topping: 'gold' });
          toast('金箔已添加！保存配方后重玩将保留效果');
        }
      } else {
        toast('未完整观看，未扣除任何资源');
      }
      dirty = true;
    },
    saveDraftRecipe() {
      const clean = sanitizeRecipe({ ...state.draft, tempMode: 'chilled', trayKind: state.draft.trayKind });
      saveStore.saveRecipe(clean);
      analytics.track('save_recipe', { shape: clean.shape, layers: clean.waxLayers, topping: clean.topping });
      toast(`已存入配方簿：${formatRecipeLabel(clean)}`);
      dirty = true;
    },
    dipHotWax() {
      nie.triggerDipAnim?.();
      toast(`蘸热蜡锅定型完成（${state.draft.waxLayers} 层脆壳）`);
      dirty = true;
    },
    chillAndPlay() {
      const clean = sanitizeRecipe({ ...state.draft, tempMode: 'chilled' });
      state.draft = clean;
      openToySession('diy', {
        title: formatRecipeLabel(clean),
        tempMode: 'chilled',
        trayKind: clean.trayKind,
        diyRecipe: clean,
      });
      toast('已速冻 -4°C，马上开捏！');
    },
    shareCurrent() {
      shareRecipeCard({
        shape: state.curToyId === 'peach' ? 'peach' : 'crisp',
        tempMode: nie.PRO.tempMode,
        trayKind: nie.PRO.trayKind,
        waxLayers: state.draft.waxLayers || 2,
      });
    },
    playDailyTaste(daily) {
      openToySession(daily.toy, {
        title: `今日试吃 · ${daily.title}`,
        tempMode: daily.tempMode,
        trayKind: daily.trayKind,
        diyRecipe: daily.diy || null,
        isDailyTaste: true,
      });
    },
    claimWeekly(choice) {
      const res = saveStore.claimWeeklyReward(choice);
      if (res.ok) {
        audio.celebrate();
        fx.spawnCelebration(W, H);
        toast('已领取 1 张金箔体验券！');
        dirty = true;
      }
    },
    onToyCardTap(toy) {
      if (!saveStore.isToyUnlocked(toy.id)) {
        state.unlockModalToy = toy;
        dirty = true;
        return;
      }
      openToySession(toy.id);
    },
    closeUnlockModal() { state.unlockModalToy = null; dirty = true; },
    confirmUnlockToy(toy) {
      const res = saveStore.unlockToy(toy.id);
      if (!res.ok) { toast(`金币不足，还差 ${res.need} 金币`); return; }
      state.unlockModalToy = null;
      audio.celebrate();
      fx.spawnCelebration(W, H);
      toast(`「${toy.name}」已上架展柜！`);
      openToySession(toy.id);
    },
    playSavedRecipe(r) {
      openToySession('diy', { title: formatRecipeLabel(r), tempMode: r.tempMode, trayKind: r.trayKind, diyRecipe: r });
    },
    shareSavedRecipe(r) { shareRecipeCard(r); },
    setTheme(id) {
      if (!ARTISAN_THEMES[id]) return;
      saveStore.data.theme = id;
      saveStore.persist();
      toast(`小店装潢已换为「${ARTISAN_THEMES[id].name}」`);
      dirty = true;
    },
    setQuality(tier) {
      state.qualityTier = tier;
      s = tier === 'low' ? Math.min(dpr || 2, 1.5) : tier === 'high' ? Math.min(dpr || 2, 3) : Math.min(dpr || 2, 2);
      syncCanvasSize();
      rebuildShopBgCache();
      toast(`画质已切至：${tier === 'low' ? '流畅省电' : tier === 'high' ? '高清质感' : '均衡标准'}`);
      dirty = true;
    },
  };

  function addHit(id, x, y, w, h, fn) {
    hits.push({ id, x, y, w, h, fn });
  }

  // ── 治愈手作台清晰桌面背景（高对比奶油格子壁纸 + 暖色实木操作台面，让 2.5D 捏捏极其锐利立体）──
  function drawStudioBackdrop(theme) {
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.bg[0]);
    grad.addColorStop(0.55, theme.bg[1]);
    grad.addColorStop(1, theme.bg[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // 清爽手账方格底纹（低开销，极大提升画面锐度与手作感）
    g.strokeStyle = 'rgba(130, 88, 60, 0.055)';
    g.lineWidth = 1;
    const step = 28;
    g.beginPath();
    for (let x = 0; x < W; x += step) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 0; y < H; y += step) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();

    // 底部柔和木质台面边线
    const tableY = H * 0.72;
    const tGrad = g.createLinearGradient(0, tableY, 0, H);
    tGrad.addColorStop(0, 'rgba(218, 184, 152, 0.16)');
    tGrad.addColorStop(1, 'rgba(196, 156, 120, 0.28)');
    g.fillStyle = tGrad;
    g.fillRect(0, tableY, W, H - tableY);
    g.fillStyle = 'rgba(166, 118, 82, 0.16)';
    g.fillRect(0, tableY, W, 2);
  }

  function computeStageLayout() {
    const isLand = W > H;
    if (state.workshopOpen) {
      if (isLand) {
        const panelW = Math.min(340, Math.round(W * 0.45));
        const availW = W - panelW;
        return {
          cx: safeLeft + (availW - safeLeft) * 0.52,
          cy: H * 0.54,
          r: Math.min(availW * 0.27, H * 0.29, 118),
        };
      }
      const sheetH = Math.min(Math.round(H * 0.48), 336);
      const topLim = topY + topH + 14;
      const botLim = H - sheetH - 12;
      return {
        cx: W / 2,
        cy: (topLim + botLim) * 0.5,
        r: Math.min(W * 0.24, (botLim - topLim) * 0.34, 96),
      };
    }

    if (isLand) {
      return {
        cx: W / 2,
        cy: H * 0.54,
        r: Math.min(W * 0.17, H * 0.30, 128),
      };
    }
    const topLim = state.activeOrder ? topY + topH + 98 : topY + topH + 78;
    const botLim = H - botPad - 76;
    return {
      cx: W / 2,
      cy: topLim + (botLim - topLim) * 0.5,
      r: Math.min(W * 0.33, (botLim - topLim) * 0.31, 136),
    };
  }

  function renderFrame(dt = 0) {
    hits = [];
    const theme = getTheme();
    g.save();
    g.setTransform(s, 0, 0, s, 0, 0);

    const viewCtx = {
      g, W, H, topY, topH, safeLeft, safeRight, rightSafe, botPad, theme, state, nie,
      saveStore, rewardedAd, analytics, launchToys, thumbs, art,
      addHit, pressedId, actions,
    };

    if (state.page === 'home') {
      g.clearRect(0, 0, W, H);
      drawHomeView(viewCtx);
      fx.updateAndDraw(g, dt);
    } else {
      drawStudioBackdrop(theme);
      const stage = computeStageLayout();
      nie.render(g, W, H, stage.cx, stage.cy, stage.r);

      // 横屏营业模式右下角小店吉祥物互动反应（按下时 Q 弹眯眼加油，零性能开销！）
      if (state.activeOrder && !state.workshopOpen && W > H) {
        const mx = safeLeft + 92;
        const my = H - botPad - 34;
        g.save();
        g.translate(mx, my);
        if (nie.pressing) g.scale(1.08, 0.92);
        drawCustomerAvatar(g, state.activeOrder.customer, 0, 0, 24, nie.pressing || state.orderJustCompleted, art.customerSheet);
        g.restore();
      }

      fx.updateAndDraw(g, dt);
      drawPlayStage(viewCtx);
    }

    if (toastText && Date.now() < toastUntil) {
      const tw = Math.min(W - safeLeft - safeRight - 16, Math.max(150, toastText.length * 13 + 32));
      const tx = (W - tw) / 2;
      const ty = topY + topH + 14;
      drawPill(g, tx, ty, tw, 34, 'rgba(62,38,26,0.92)', 'rgba(255,248,240,0.3)');
      drawText(g, toastText, W / 2, ty + 17, 12, '#fff9f2', 'center', '700');
    } else if (toastText) {
      toastText = '';
    }

    g.restore();
    dirty = false;
  }

  // ── 触摸分发（按压反馈 + 60fps 惯性滚动 + 零延迟 2.5D 捏捏输入） ──
  let dragStartY = 0, lastMoveY = 0, lastMoveT = 0, dragScrollStart = 0;
  let isDraggingHome = false, touchOnUi = false, pendingHit = null;

  function findHit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function onTouch(type, e) {
    const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
    if (!t) return;
    const x = t.x ?? t.clientX ?? t.pageX;
    const y = t.y ?? t.clientY ?? t.pageY;

    if (state.page === 'home') {
      if (type === 'touchstart') {
        state.scrollVel = 0;
        dragStartY = lastMoveY = y;
        lastMoveT = Date.now();
        dragScrollStart = state.scrollY;
        isDraggingHome = false;
        pendingHit = findHit(x, y);
        pressedId = pendingHit ? pendingHit.id : null;
        dirty = true;
      } else if (type === 'touchmove') {
        if (state.unlockModalToy) return;
        const dy = y - dragStartY;
        if (Math.abs(dy) > 6) {
          isDraggingHome = true;
          pressedId = null;
          pendingHit = null;
        }
        const now = Date.now();
        const dtMs = Math.max(8, now - lastMoveT);
        state.scrollVel = ((lastMoveY - y) / dtMs) * 1000;
        lastMoveY = y; lastMoveT = now;
        state.scrollY = Math.max(0, Math.min(state.maxScroll, dragScrollStart - dy));
        dirty = true;
      } else if (type === 'touchend' || type === 'touchcancel') {
        const hitToRun = !isDraggingHome && type === 'touchend' ? pendingHit : null;
        pressedId = null;
        pendingHit = null;
        if (hitToRun) hitToRun.fn();
        dirty = true;
      }
      return;
    }

    if (type === 'touchstart') {
      touchOnUi = false;
      pendingHit = findHit(x, y);
      if (pendingHit) {
        touchOnUi = true;
        pressedId = pendingHit.id;
        dirty = true;
        return;
      }
      if (state.workshopOpen) {
        const inSheet = W > H ? (x > W - Math.min(340, Math.round(W * 0.45))) : (y > H - Math.min(Math.round(H * 0.48), 336));
        if (inSheet) { touchOnUi = true; return; }
      }
      analytics.trackOnce('first_touch', 'first_touch', { toy: state.curToyId });
      nie.onPointerDown(x, y);
      return;
    }

    if (touchOnUi) {
      if (type === 'touchend' || type === 'touchcancel') {
        const hitToRun = type === 'touchend' ? pendingHit : null;
        pressedId = null;
        pendingHit = null;
        touchOnUi = false;
        if (hitToRun) hitToRun.fn();
        dirty = true;
      }
      return;
    }

    if (type === 'touchmove') nie.onPointerMove(x, y);
    else if (type === 'touchend' || type === 'touchcancel') nie.onPointerUp();
  }

  function tickFrame(dt) {
    const now = Date.now();
    if (toastText && now >= toastUntil) dirty = true;
    if (state.crispCombo > 0 && now >= state.comboUntil) state.crispCombo = 0;

    if (state.page === 'home') {
      if (!isDraggingHome && Math.abs(state.scrollVel) > 12) {
        state.scrollY += state.scrollVel * dt;
        state.scrollVel *= Math.exp(-6.5 * dt);
        if (state.scrollY < 0) { state.scrollY = 0; state.scrollVel = 0; }
        else if (state.scrollY > state.maxScroll) { state.scrollY = state.maxScroll; state.scrollVel = 0; }
        dirty = true;
      }
      if (dirty || fx.hasActive()) {
        renderFrame(dt);
      }
      return;
    }

    // Play 模式：每帧推进轻量化 2.5D 弹簧物理与粒子并直绘，全机型稳锁 60 FPS！
    nie.step(dt);
    renderFrame(dt);
  }

  // ── 初始入口 ──
  if (!applyEntryQuery(launchQuery)) {
    state.page = 'home';
    state.homeTab = 'counter';
    nie.setPaused?.(true);
  }
  renderFrame(0);

  return {
    tickFrame,
    onTouch,
    hidden: h => {
      nie.setPaused(!!h || state.page === 'home');
    },
    onResize(newW, newH, newDpr, newMenu, newSafe = { top: 0, right: 0, bottom: 0, left: 0 }) {
      if (!newW || !newH) return;
      W = newW;
      H = newH;
      s = state.qualityTier === 'low'
        ? Math.min(newDpr || dpr || 2, 1.5)
        : state.qualityTier === 'high'
          ? Math.min(newDpr || dpr || 2, 3)
          : Math.min(newDpr || dpr || 2, 2);
      ({ safeLeft, safeRight, topY, topH, rightSafe, botPad } = computeSafeInsets(W, H, newSafe, newMenu));
      syncCanvasSize();
      rebuildShopBgCache();
      dirty = true;
      renderFrame(0);
    },
    onReenterQuery: q => applyEntryQuery(q),
    getActiveShareRecipe: () => saveStore.data.recipes[0] || sanitizeRecipe({
      shape: state.curToyId === 'peach' ? 'peach' : 'crisp',
      tempMode: nie.PRO.tempMode,
      trayKind: nie.PRO.trayKind,
      waxLayers: 2,
    }),
  };
}
