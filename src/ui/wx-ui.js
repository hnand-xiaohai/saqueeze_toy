// 《咔嚓捏捏铺》原创「治愈手作小店」微信小游戏总控层
// 整合：顾客轻接单营业、自由解压台、三步淋蜡手作台、60fps 渲染节流与 iPhone 灵动岛四边安全区。
import * as THREE from 'three';
import { click, wake, touch as gameTouch, hidden, setVibrate, window as win, innerWidth as W0, innerHeight as H0 } from '../wx/shim.js';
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
import { ARTISAN_THEMES, createFxLayer, drawPill, drawText } from './artisan-kit.js';
import { drawPlayStage } from './play-view.js';
import { drawHomeView } from './home-view.js';

const TEMP_CYCLE = ['chilled', 'room', 'warm'];
const TRAY_CYCLE = ['ceramic', 'wood', 'silicone'];

export function startWxUI({
  title,
  launchToys,
  engine,
  canvas2d,
  loadImage,
  dpr,
  menu,
  safe = { top: 0, right: 0, bottom: 0, left: 0 },
  wxPlatform,
  launchQuery = {},
  rewardedAd = null,
}) {
  const { renderer, scene } = win.__r;
  const nie = engine || win.__nie;
  // 严格整数倍 2x DPR（与 WebGL 渲染像素 1:1 对齐，消除小数倍缩放导致的字体发虚）
  let W = W0, H = H0, s = Math.min(Math.max(1, Math.round(dpr || 2)), 2);

  const saveStore = createSaveStore(wxPlatform.storage);
  if (!ARTISAN_THEMES[saveStore.data.theme]) {
    saveStore.data.theme = 'wood';
    saveStore.persist();
  }
  const analytics = createAnalytics((ev, props) => wxPlatform.reportEvent(ev, props));
  const fx = createFxLayer();
  analytics.track('app_enter', { platform: 'wx' });

  // ── 2D UI 叠加层 ──
  const cv = canvas2d();
  cv.width = Math.round(W * s);
  cv.height = Math.round(H * s);
  const g = cv.getContext('2d');
  let tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const geo = new THREE.PlaneGeometry(2, 2);
  {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  }
  const quadMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(geo, quadMat);
  quad.frustumCulled = false;
  const uiScene = new THREE.Scene();
  uiScene.add(quad);
  const uiCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let bgTex = null;
  function getTheme() {
    return ARTISAN_THEMES[saveStore.data.theme] || ARTISAN_THEMES.wood;
  }
  function apply3DBackground() {
    const th = getTheme();
    const b = canvas2d(); b.width = 4; b.height = 256;
    const c = b.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, th.bg[0]); gr.addColorStop(0.55, th.bg[1]); gr.addColorStop(1, th.bg[2]);
    c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace;
    if (bgTex) bgTex.dispose();
    bgTex = t;
    scene.background = t;
  }
  apply3DBackground();

  setVibrate(saveStore.data.vibrate);
  if (!saveStore.data.sound) click('sound');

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
    page: 'play',             // 'play' | 'home'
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
    workshopStep: 1,          // 1: 挑内芯 | 2: 蘸热蜡 | 3: 撒料速冻
    goldGrantedDraft: false,
    unlockModalToy: null,
    qualityTier: 'mid',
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
  let hudDirty = false;
  let hits = [];
  let pressedId = null;
  let lastFrameTime = Date.now();
  let lastFxDrawTime = 0;
  let lastHudUploadTime = 0;

  const thumbs = {};
  for (const t of launchToys) {
    loadImage(t.thumb, im => { thumbs[t.id] = im; dirty = true; });
  }
  const art = { shopBg: null, shopBgCache: null, customerSheet: null };
  function rebuildShopBgCache() {
    if (!art.shopBg || !art.shopBg.width) return;
    const bc = canvas2d();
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
    nie.setWorkshopPreview?.(false);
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
    nie.setWorkshopPreview?.(true);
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
    // 捏动期间仅标记 hudDirty，走 90ms 节流合并上传，绝不打断 3D 60fps 物理帧
    hudDirty = true;
  });

  nie.onProgress(ev => {
    if (state.page !== 'play' || state.workshopOpen) return;
    state.curIsWax = !!ev.isWax;
    if (state.curPct !== ev.pct) {
      state.curPct = ev.pct;
      hudDirty = true;
    }
    const targetPct = state.activeOrder ? (state.activeOrder.targetPct || 80) : (ev.isWax ? 96 : 100);
    const reached = ev.pct >= targetPct || ev.complete;

    if (reached && !state.orderJustCompleted) {
      const res = saveStore.settleRound(state.curSessionId, state.curIsDaily);
      state.orderJustCompleted = true;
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
      dirty = true;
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
      nie.setWorkshopPreview?.(false);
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
      click('sound');
      toast(saveStore.data.sound ? 'ASMR 音效已开启' : '已静音（保留裂纹与拟声词反馈）');
      dirty = true;
    },
    toggleVibrate() {
      saveStore.data.vibrate = !saveStore.data.vibrate;
      saveStore.persist();
      setVibrate(saveStore.data.vibrate);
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
      nie.setWorkshopPreview?.(false);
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
      apply3DBackground();
      nie.setWorkbenchTheme?.(id);
      toast(`小店装潢已换为「${ARTISAN_THEMES[id].name}」`);
      dirty = true;
    },
    setQuality(tier) {
      state.qualityTier = tier;
      nie.setQuality?.(tier);
      toast(`画质已切至：${tier === 'low' ? '流畅省电' : tier === 'high' ? '高清质感' : '均衡标准'}`);
      dirty = true;
    },
  };

  function addHit(id, x, y, w, h, fn) {
    hits.push({ id, x, y, w, h, fn });
  }

  function redraw(dt = 0) {
    hits = [];
    const theme = getTheme();
    g.save();
    g.setTransform(s, 0, 0, s, 0, 0);
    g.clearRect(0, 0, W, H);

    const viewCtx = {
      g, W, H, topY, topH, safeLeft, safeRight, rightSafe, botPad, theme, state, nie,
      saveStore, rewardedAd, analytics, launchToys, thumbs, art,
      addHit, pressedId, actions,
    };

    if (state.page === 'home') {
      drawHomeView(viewCtx);
      fx.updateAndDraw(g, dt);
    } else {
      fx.updateAndDraw(g, dt);
      drawPlayStage(viewCtx);
    }

    if (toastText && Date.now() < toastUntil) {
      const tw = Math.min(W - safeLeft - safeRight - 16, Math.max(150, toastText.length * 13 + 32));
      const tx = (W - tw) / 2;
      const ty = topY + topH + 14;
      drawPill(g, tx, ty, tw, 34, 'rgba(62,38,26,0.9)', 'rgba(255,248,240,0.28)');
      drawText(g, toastText, W / 2, ty + 17, 12, '#fff9f2', 'center', '700');
    } else if (toastText) {
      toastText = '';
    }

    g.restore();
    tex.needsUpdate = true;
    dirty = false;
  }

  // ── 触摸分发（按压反馈 + 60fps 惯性滚动） ──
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
    wake();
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
    gameTouch({ type, changedTouches: e.changedTouches });
  }

  function afterFrame() {
    const now = Date.now();
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (state.page === 'home' && !isDraggingHome && Math.abs(state.scrollVel) > 12) {
      state.scrollY += state.scrollVel * dt;
      state.scrollVel *= Math.exp(-6.5 * dt);
      if (state.scrollY < 0) { state.scrollY = 0; state.scrollVel = 0; }
      else if (state.scrollY > state.maxScroll) { state.scrollY = state.maxScroll; state.scrollVel = 0; }
      dirty = true;
    }

    if (toastText && now >= toastUntil) dirty = true;
    if (state.crispCombo > 0 && now >= state.comboUntil) { state.crispCombo = 0; hudDirty = true; }

    // 交互点击（dirty）立即重绘 0 延迟；捏动过程中的进度/连击/拟声词合并按 ~12fps（85ms）上传纹理，让 3D 捏动全程稳住 60fps
    if (dirty) {
      redraw(dt);
      hudDirty = false;
      lastFxDrawTime = now;
      lastHudUploadTime = now;
    } else if ((hudDirty || fx.hasActive()) && now - lastHudUploadTime >= 85) {
      redraw((now - lastFxDrawTime) / 1000);
      hudDirty = false;
      lastFxDrawTime = now;
      lastHudUploadTime = now;
    }

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(uiScene, uiCam);
    renderer.autoClear = prevAutoClear;
  }

  // ── 初始入口：优先解析微信分享配方卡，否则直接进入手绘治愈小店柜台（蜜桃兔兔订单 #01 就绪） ──
  if (!applyEntryQuery(launchQuery)) {
    state.page = 'home';
    state.homeTab = 'counter';
    nie.setPaused?.(true);
  }
  redraw(0);

  return {
    afterFrame,
    onTouch,
    hidden: h => {
      hidden(h);
      nie.setPaused(!!h || state.page === 'home');
    },
    onResize(newW, newH, newDpr, newMenu, newSafe = { top: 0, right: 0, bottom: 0, left: 0 }) {
      if (!newW || !newH) return;
      W = newW;
      H = newH;
      s = Math.min(Math.max(1, Math.round(newDpr || dpr || 2)), 2);
      ({ safeLeft, safeRight, topY, topH, rightSafe, botPad } = computeSafeInsets(W, H, newSafe, newMenu));
      rebuildShopBgCache();
      cv.width = Math.round(W * s);
      cv.height = Math.round(H * s);
      tex.dispose();
      tex = new THREE.CanvasTexture(cv);
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      quadMat.map = tex;
      quadMat.needsUpdate = true;
      dirty = true;
      redraw(0);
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
