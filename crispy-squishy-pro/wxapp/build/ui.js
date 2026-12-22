// 微信小游戏 / 抖音小游戏共用界面层：《咔嚓捏捏铺》
// 完整落地：首局直出结霜白桃漏斗、首发 8 款与统一清单、今日试吃与周印章、我的配方（3 槽位 + 白名单分享）、
// 拇指区底栏 + 可展开抽屉（温度/托盘/工坊/抖音录屏）、激励视频金箔位与频控、老存档 v1 -> v2 安全迁移。
import * as THREE from 'three';
import { click, wake, touch as gameTouch, hidden, setVibrate, window as win, innerWidth as W0, innerHeight as H0 } from './shim.js';
import { TOY_MAP, getToyMeta } from '../../js/core/catalog.js';
import {
  createSaveStore,
  getDailyTaste,
  sanitizeRecipe,
  formatRecipeLabel,
  decodeRecipeQuery,
  encodeRecipeQuery,
  MAX_LOCAL_RECIPES,
} from '../../js/core/save.js';
import { createAnalytics } from '../../js/core/analytics.js';
import { createFirstSessionGuide } from '../../js/core/first-session.js';

const THEME = {
  bg: ['#fdeef6', '#f7e3f2', '#e3dcff'],
  ink: '#47344d',
  sub: 'rgba(71,52,77,0.74)',
  accent: '#e0527a',
  ice: '#1c66ad',
  warm: '#b55215',
  soft: '#ffeaf2',
  card: 'rgba(255,255,255,0.88)',
};

const TOOLS = [
  ['poke', '戳'],
  ['pinch', '捏'],
  ['palm', '压'],
  ['peel', '剥'],
];

const TEMP_CYCLE = ['chilled', 'room', 'warm'];
const TRAY_CYCLE = ['ceramic', 'wood', 'silicone'];

export function startUI({
  title,
  launchToys,
  canvas2d,
  loadImage,
  dpr,
  menu,
  safeBottom = 0,
  platform,
  launchQuery = {},
  recorder = null,
  rewardedAd = null,
}) {
  const { renderer, scene } = win.__r;
  const nie = win.__nie;
  const W = W0, H = H0, s = Math.min(dpr, 2);

  const saveStore = createSaveStore(platform.storage);
  const analytics = createAnalytics((ev, props) => platform.reportEvent(ev, props));
  const guide = createFirstSessionGuide(saveStore, analytics);

  analytics.track('app_enter', { platform: platform.name });

  // ── 2D UI 贴图叠加层 ──
  const cv = canvas2d();
  cv.width = Math.round(W * s);
  cv.height = Math.round(H * s);
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  const geo = new THREE.PlaneGeometry(2, 2);
  {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  }
  const quad = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  quad.frustumCulled = false;
  const uiScene = new THREE.Scene();
  uiScene.add(quad);
  const uiCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // 设置柔和渐变 3D 背景
  {
    const b = canvas2d(); b.width = 4; b.height = 256;
    const c = b.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, THEME.bg[0]); gr.addColorStop(0.45, THEME.bg[1]); gr.addColorStop(1, THEME.bg[2]);
    c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
  }

  setVibrate(saveStore.data.vibrate);
  if (!saveStore.data.sound) click('sound');

  // ── 界面状态 ──
  let page = 'play'; // 'play' | 'home'
  let curToyId = 'peach';
  let curTitle = '爆浆白桃';
  let curTool = 'poke';
  let curPct = 0;
  let curIsWax = true;
  let curSessionId = 0;
  let curIsDaily = false;
  let drawerOpen = false;
  let workshopOpen = false;
  let goldGrantedDraft = false;
  let sidebarAvailable = false;
  let recordingActive = false;
  let lastVideoPath = '';
  let toastText = '';
  let toastUntil = 0;
  let dirty = true;
  let scrollY = 0, maxScroll = 0;
  let hits = [];

  const draft = sanitizeRecipe({
    shape: 'peach',
    coreStyle: 'burst',
    waxLayers: 2,
    tempMode: 'chilled',
    trayKind: 'ceramic',
    topping: 'sprinkles',
  });

  // 缩略图加载
  const thumbs = {};
  for (const t of launchToys) {
    loadImage(t.thumb, im => { thumbs[t.id] = im; dirty = true; });
  }

  // 抖音侧边栏复访检测
  platform.checkSidebarAvailable(ok => {
    sidebarAvailable = !!ok;
    dirty = true;
  });

  if (recorder) {
    recorder.onState(st => {
      recordingActive = !!st.active;
      if (st.videoPath) {
        lastVideoPath = st.videoPath;
        toast('录屏完成，点击「发布视频」可预览并分享');
      } else if (st.error) {
        toast('录屏提示：' + st.error);
      }
      dirty = true;
    });
  }

  function toast(msg, ms = 2200) {
    toastText = msg;
    toastUntil = Date.now() + ms;
    dirty = true;
  }

  function openToySession(toyId, opts = {}) {
    curSessionId += 1;
    curToyId = toyId;
    curIsDaily = !!opts.isDailyTaste;
    const meta = getToyMeta(toyId);
    curTitle = opts.title || (meta ? meta.name : '定制脆皮');
    curPct = 0;
    curIsWax = meta ? meta.gameplay === 'wax' : true;
    drawerOpen = false;
    workshopOpen = false;
    page = 'play';
    saveStore.beginToySession(curSessionId, toyId);

    nie.enterToyById(toyId, {
      title: curTitle,
      tempMode: opts.tempMode || (meta ? meta.defaultTemp : 'chilled'),
      trayKind: opts.trayKind || saveStore.data.lastTrayKind || 'ceramic',
      diyRecipe: opts.diyRecipe || null,
    });
    nie.selectTool(curTool);
    analytics.track('playable_ready', { toy: toyId, isDailyTaste: curIsDaily });
    dirty = true;
  }

  function applyEntryQuery(query) {
    if (!query || typeof query !== 'object') return false;
    const shared = decodeRecipeQuery(query);
    if (shared) {
      guide.start(false);
      openToySession('diy', {
        title: `好友配方 · ${formatRecipeLabel(shared)}`,
        tempMode: shared.tempMode,
        trayKind: shared.trayKind,
        diyRecipe: shared,
      });
      toast('已载入好友同款配方');
      return true;
    }
    if (query.toy && TOY_MAP[query.toy]) {
      guide.start(false);
      openToySession(query.toy);
      return true;
    }
    return false;
  }

  // 监听底层进度：首局漏斗 + 单次会话金币结算 + 今日试吃印章
  nie.onProgress(ev => {
    if (page !== 'play') return;
    curIsWax = !!ev.isWax;
    if (curPct !== ev.pct) {
      curPct = ev.pct;
      dirty = true;
    }
    if (ev.isWax) {
      const prevStage = guide.getSnapshot().stage;
      const snap = guide.onCrackProgress(ev.toy, ev.pct, ev.tempMode);
      if (snap.stage !== prevStage) dirty = true;
    }
    if (ev.complete) {
      const res = saveStore.settleRound(curSessionId, curIsDaily);
      if (res.coinsAdded > 0 || res.stampAdded) {
        analytics.track('session_complete', { toy: ev.toy, isDailyTaste: curIsDaily, coinsAdded: res.coinsAdded });
        if (res.stampAdded) {
          analytics.track('daily_stamp', { weekCount: res.weekStamps.count });
          toast(`今日试吃达成！+${res.coinsAdded} 金币 · 周印章 ${res.weekStamps.count}/3`, 2600);
        } else if (res.coinsAdded > 0) {
          toast(`解压达成！+${res.coinsAdded} 金币（当前 ${res.coins}）`, 2200);
        }
        dirty = true;
      }
    }
  });

  // ── 绘制工具 ──
  const topY = menu ? menu.top : 42;
  const topH = menu ? menu.height : 32;
  const rightSafe = menu ? (W - menu.left + 8) : 14;
  const botPad = Math.max(12, safeBottom + 6);

  function rrect(x, y, w, h, r) {
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  }
  function pill(x, y, w, h, fill, stroke) {
    rrect(x, y, w, h, h / 2);
    g.fillStyle = fill;
    g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
  }
  function addHit(x, y, w, h, fn) {
    hits.push({ x, y, w, h, fn });
  }
  function txt(str, x, y, size, color, align = 'center', weight = '600') {
    g.font = `${weight} ${size}px -apple-system,"PingFang SC",sans-serif`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(str, x, y);
  }

  function drawPlayUI() {
    // 1. 顶栏（避开平台胶囊）：返回捏捏铺 + 静音 + 金币
    const bx = 12, bw = 74;
    pill(bx, topY, bw, topH, THEME.card, 'rgba(255,255,255,0.95)');
    txt('‹ 捏捏铺', bx + bw / 2, topY + topH / 2, 13, THEME.ink, 'center', '700');
    addHit(bx, topY, bw, topH, () => {
      drawerOpen = false;
      workshopOpen = false;
      page = 'home';
      scrollY = 0;
      dirty = true;
    });

    const soundW = 46;
    const soundX = W - rightSafe - soundW;
    pill(soundX, topY, soundW, topH, THEME.card);
    txt(saveStore.data.sound ? '🔊' : '🔇', soundX + soundW / 2, topY + topH / 2, 14, THEME.ink);
    addHit(soundX, topY, soundW, topH, () => {
      saveStore.data.sound = !saveStore.data.sound;
      saveStore.persist();
      click('sound');
      dirty = true;
    });

    const coinW = 64;
    const coinX = soundX - coinW - 6;
    pill(coinX, topY, coinW, topH, THEME.card);
    txt(`🪙${saveStore.data.coins}`, coinX + coinW / 2, topY + topH / 2, 12, THEME.ink, 'center', '700');

    // 2. 第二行：玩具名称 + 温度标签 + 碎裂/揉捏进度条
    const row2Y = topY + topH + 14;
    const deg = Math.round(nie.PRO.tempC);
    const tempCol = nie.PRO.tempMode === 'chilled' ? THEME.ice : nie.PRO.tempMode === 'warm' ? THEME.warm : THEME.ink;
    const tempTag = nie.PRO.tempMode === 'chilled' ? `冰脆 ${deg}°C` : nie.PRO.tempMode === 'warm' ? `微暖 ${deg}°C` : `室温 ${deg}°C`;
    txt(`${curTitle} · ${tempTag}`, W / 2, row2Y, 15, tempCol, 'center', '800');

    const barW = 148, barH = 18, barX = (W - barW) / 2, barY = row2Y + 14;
    pill(barX, barY, barW, barH, 'rgba(255,255,255,0.75)');
    const fillW = Math.max(barH, Math.round((barW * Math.min(100, curPct)) / 100));
    if (curPct > 0) pill(barX, barY, fillW, barH, 'rgba(224,82,122,0.28)');
    const progTxt = curIsWax ? (curPct >= 96 ? '全碎达成' : `脆壳 ${curPct}%`) : (curPct >= 100 ? '揉捏达成' : `揉捏 ${curPct}%`);
    txt(progTxt, W / 2, barY + barH / 2, 11, THEME.ink, 'center', '700');

    // 3. 底部拇指区：戳/捏/压/剥 + 重置 + 抽屉开关
    const dockH = 52;
    const dockY = H - botPad - dockH;
    const dockX = 10, dockW = W - 20;
    pill(dockX, dockY, dockW, dockH, THEME.card, 'rgba(255,255,255,0.95)');

    const btnCount = 6; // 4 tools + reset + drawer
    const slotW = (dockW - 12) / btnCount;
    for (let i = 0; i < TOOLS.length; i++) {
      const [id, label] = TOOLS[i];
      const x = dockX + 6 + i * slotW;
      const on = curTool === id;
      if (on) pill(x + 2, dockY + 6, slotW - 4, dockH - 12, THEME.accent);
      txt(label, x + slotW / 2, dockY + dockH / 2, 13, on ? '#fff' : THEME.ink, 'center', '700');
      addHit(x, dockY, slotW, dockH, () => {
        curTool = id;
        nie.selectTool(id);
        dirty = true;
      });
    }

    // 重置按钮
    const rx = dockX + 6 + 4 * slotW;
    txt('重置', rx + slotW / 2, dockY + dockH / 2, 12, THEME.ink, 'center', '700');
    addHit(rx, dockY, slotW, dockH, () => {
      nie.loadToy(curToyId);
      curPct = 0;
      toast('已复原全新状态（重置不重复结算金币）');
      dirty = true;
    });

    // 抽屉开关（收起温度/托盘/工坊/录屏）
    const dx = dockX + 6 + 5 * slotW;
    if (drawerOpen) pill(dx + 2, dockY + 6, slotW - 4, dockH - 12, THEME.soft);
    txt(drawerOpen ? '收起' : '更多', dx + slotW / 2, dockY + dockH / 2, 12, drawerOpen ? THEME.accent : THEME.ink, 'center', '700');
    addHit(dx, dockY, slotW, dockH, () => {
      drawerOpen = !drawerOpen;
      dirty = true;
    });

    // 4. 可展开抽屉（温度 / 托盘 / 淋蜡工坊 / 抖音录屏）
    if (drawerOpen && !workshopOpen) {
      const items = [
        {
          label: nie.PRO.tempMode === 'chilled' ? '温度:冰脆' : nie.PRO.tempMode === 'warm' ? '温度:微暖' : '温度:室温',
          fn: () => {
            const next = TEMP_CYCLE[(TEMP_CYCLE.indexOf(nie.PRO.tempMode) + 1) % TEMP_CYCLE.length];
            nie.setTempMode(next, true);
            saveStore.data.lastTempMode = next;
            saveStore.persist();
            toast(`已切换温度：${next === 'chilled' ? '-4°C 冰脆' : next === 'warm' ? '36°C 手温' : '22°C 室温'}`);
            dirty = true;
          },
        },
        {
          label: nie.PRO.trayKind === 'wood' ? '托盘:木盘' : nie.PRO.trayKind === 'silicone' ? '托盘:硅胶' : '托盘:陶瓷',
          fn: () => {
            const next = TRAY_CYCLE[(TRAY_CYCLE.indexOf(nie.PRO.trayKind) + 1) % TRAY_CYCLE.length];
            nie.setTray(next, true);
            saveStore.data.lastTrayKind = next;
            saveStore.persist();
            toast(`已切换托盘：${next === 'wood' ? '胡桃木' : next === 'silicone' ? '硅胶垫' : '陶瓷盘'}`);
            dirty = true;
          },
        },
        {
          label: '淋蜡工坊',
          fn: () => {
            drawerOpen = false;
            workshopOpen = true;
            dirty = true;
          },
        },
      ];

      if (recorder) {
        items.push({
          label: recordingActive ? '停止录屏' : (lastVideoPath ? '发布视频' : '录制视频'),
          fn: () => {
            if (recordingActive) recorder.stop();
            else if (lastVideoPath) { recorder.publish(`我在《${title}》捏碎了${curTitle}`); lastVideoPath = ''; }
            else recorder.start(30);
            dirty = true;
          },
        });
      }

      const drH = 44;
      const drY = dockY - drH - 10;
      const drW = dockW;
      pill(dockX, drY, drW, drH, THEME.card, 'rgba(255,255,255,0.95)');
      const iw = (drW - 12) / items.length;
      for (let i = 0; i < items.length; i++) {
        const ix = dockX + 6 + i * iw;
        txt(items[i].label, ix + iw / 2, drY + drH / 2, 12, THEME.ink, 'center', '700');
        addHit(ix, drY, iw, drH, items[i].fn);
      }
    }

    // 5. 首局非阻塞轻引导条
    const snap = guide.getSnapshot();
    if (snap.active && snap.promptText && !drawerOpen && !workshopOpen) {
      const gy = dockY - 48;
      const gw = Math.min(W - 24, 340);
      const gx = (W - gw) / 2;
      pill(gx, gy, gw, 38, 'rgba(255,255,255,0.92)', 'rgba(224,82,122,0.28)');
      if (snap.ctaLabel) {
        txt(snap.promptText.slice(0, 14) + '…', gx + 12, gy + 19, 11, THEME.ink, 'left', '600');
        const cw = 96;
        pill(gx + gw - cw - 6, gy + 5, cw, 28, THEME.accent);
        txt(snap.ctaLabel, gx + gw - cw / 2 - 6, gy + 19, 11, '#fff', 'center', '700');
        addHit(gx + gw - cw - 6, gy + 5, cw, 28, () => {
          if (snap.ctaAction === 'select_peel') {
            curTool = 'peel';
            nie.selectTool('peel');
            toast('已切换「剥」手势，沿裂缝滑动掀开脆皮');
          } else if (snap.ctaAction === 'switch_warm_peach') {
            guide.onSwitchToWarm();
            openToySession('peach', { title: '手温白桃 · 36°C', tempMode: 'warm' });
          } else if (snap.ctaAction === 'save_current_recipe') {
            saveStore.saveRecipe({
              shape: 'peach', coreStyle: 'burst', waxLayers: 2,
              tempMode: nie.PRO.tempMode, trayKind: nie.PRO.trayKind, topping: 'sprinkles',
            });
            analytics.track('save_recipe', { shape: 'peach', source: 'first_session' });
            guide.complete();
            toast('已存入「我的配方」');
          }
          dirty = true;
        });
      } else {
        txt(snap.promptText, W / 2, gy + 19, 12, THEME.ink, 'center', '700');
      }
    }

    // 6. 轻量淋蜡工坊弹窗（白桃/团子、1~3 层蜡、内芯、金箔激励位、存配方）
    if (workshopOpen) drawWorkshopModal();
  }

  function drawWorkshopModal() {
    g.fillStyle = 'rgba(40,24,48,0.36)';
    g.fillRect(0, 0, W, H);
    const mw = Math.min(W - 24, 340), mh = 340;
    const mx = (W - mw) / 2, my = Math.max(topY + 12, (H - mh) / 2);
    rrect(mx, my, mw, mh, 22);
    g.fillStyle = '#fffafc';
    g.fill();

    txt('DIY 淋蜡工坊', mx + 18, my + 24, 16, THEME.ink, 'left', '800');
    pill(mx + mw - 54, my + 10, 42, 26, THEME.soft);
    txt('关闭', mx + mw - 33, my + 23, 12, THEME.accent);
    addHit(mx + mw - 54, my + 10, 42, 26, () => { workshopOpen = false; dirty = true; });

    const drawChoiceRow = (label, y, options, curVal, onPick) => {
      txt(label, mx + 18, y, 12, THEME.sub, 'left', '700');
      const bw = (mw - 36 - (options.length - 1) * 6) / options.length;
      for (let i = 0; i < options.length; i++) {
        const [val, txtLabel] = options[i];
        const bx = mx + 18 + i * (bw + 6);
        const on = curVal === val;
        pill(bx, y + 12, bw, 30, on ? THEME.accent : 'rgba(91,70,96,0.08)');
        txt(txtLabel, bx + bw / 2, y + 27, 11, on ? '#fff' : THEME.ink, 'center', '700');
        addHit(bx, y + 12, bw, 30, () => onPick(val));
      }
    };

    drawChoiceRow('造型模板（首版）', my + 56, [['peach', '白桃'], ['crisp', '圆团']], draft.shape, v => {
      draft.shape = v; dirty = true;
    });
    drawChoiceRow('内芯与蜡层', my + 114, [[1, '1层薄脆'], [2, '2层标准'], [3, '3层厚壳']], draft.waxLayers, v => {
      draft.waxLayers = v; dirty = true;
    });
    drawChoiceRow('温度手感', my + 172, [['chilled', '冰脆 -4°C'], ['room', '室温 22°C'], ['warm', '手温 36°C']], draft.tempMode, v => {
      draft.tempMode = v; dirty = true;
    });

    // 撒料（金箔支持免费周印章券或激励视频；无资格或录屏中自动隐藏广告按钮）
    const adGate = saveStore.canShowRewardedAd(Date.now(), recordingActive);
    const canShowGold = goldGrantedDraft || saveStore.data.goldFoilTrials > 0 || (rewardedAd && rewardedAd.ready && adGate.allowed);
    const topOpts = [['sprinkles', '彩虹糖珠'], ['nuts', '坚果碎']];
    if (canShowGold) {
      topOpts.push(['gold', goldGrantedDraft ? '金箔(已享)' : saveStore.data.goldFoilTrials > 0 ? `金箔券(${saveStore.data.goldFoilTrials})` : '看视频加金箔']);
    }
    drawChoiceRow('表面撒料', my + 230, topOpts, draft.topping, async v => {
      if (v !== 'gold' || goldGrantedDraft) {
        draft.topping = v; dirty = true; return;
      }
      if (saveStore.data.goldFoilTrials > 0) {
        saveStore.consumeGoldFoilTrial();
        goldGrantedDraft = true;
        draft.topping = 'gold';
        toast('已使用 1 张金箔体验券');
        dirty = true;
        return;
      }
      if (!rewardedAd || !adGate.allowed) return;
      const reqId = `mg_gold_${Date.now()}`;
      nie.setPaused(true);
      analytics.track('ad_show', { placement: 'workshop_gold', requestId: reqId });
      const res = await rewardedAd.show();
      nie.setPaused(false);
      if (res.completed) {
        analytics.track('ad_complete', { placement: 'workshop_gold', requestId: reqId });
        const grant = saveStore.recordAdRewardGranted(reqId);
        if (grant.granted) {
          analytics.track('ad_reward', { placement: 'workshop_gold', requestId: reqId });
          goldGrantedDraft = true;
          draft.topping = 'gold';
          toast('本次配方已添加金箔！保存后重玩保留');
        }
      } else {
        toast('未完整观看，未扣除任何资源');
      }
      dirty = true;
    });

    // 底部按钮：存配方 + 速冻开捏
    const fY = my + mh - 48;
    const fW = (mw - 42) / 2;
    pill(mx + 18, fY, fW, 34, 'rgba(91,70,96,0.1)');
    txt(`存配方 (${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES})`, mx + 18 + fW / 2, fY + 17, 12, THEME.ink, 'center', '700');
    addHit(mx + 18, fY, fW, 34, () => {
      saveStore.saveRecipe(draft);
      analytics.track('save_recipe', { shape: draft.shape, layers: draft.waxLayers, topping: draft.topping });
      toast(`已保存：${formatRecipeLabel(draft)}`);
      dirty = true;
    });

    pill(mx + 24 + fW, fY, fW, 34, THEME.accent);
    txt('开始开捏', mx + 24 + fW + fW / 2, fY + 17, 13, '#fff', 'center', '700');
    addHit(mx + 24 + fW, fY, fW, 34, () => {
      const clean = sanitizeRecipe(draft);
      openToySession('diy', {
        title: formatRecipeLabel(clean),
        tempMode: clean.tempMode,
        trayKind: clean.trayKind,
        diyRecipe: clean,
      });
    });
  }

  function drawHomeUI() {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, THEME.bg[0]); gr.addColorStop(0.5, THEME.bg[1]); gr.addColorStop(1, THEME.bg[2]);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    let y = topY + 6 - scrollY;
    const pad = 14, cw = W - pad * 2;
    const codex = saveStore.getLaunchCodexProgress();

    // 顶栏标题 + 金币 + 图鉴
    txt(title, pad, y + 14, 22, THEME.ink, 'left', '800');
    txt(`🪙 ${saveStore.data.coins}  ·  图鉴 ${codex.owned}/${codex.total}`, pad, y + 36, 12, THEME.sub, 'left', '600');
    y += 56;

    // 抖音侧边栏复访入口（仅抖音宿主支持时显示）
    if (sidebarAvailable) {
      rrect(pad, y, cw, 40, 14);
      g.fillStyle = 'rgba(255,244,230,0.92)';
      g.fill();
      txt('从抖音侧边栏返回，一键续捏今日配方 ›', pad + 14, y + 20, 12, THEME.warm, 'left', '700');
      addHit(pad, y, cw, 40, () => platform.navigateToSidebar());
      y += 50;
    }

    // 今日试吃卡片 + 周印章
    const daily = getDailyTaste();
    const st = saveStore.getWeekStampStatus();
    const dailyH = st.canClaim ? 122 : 94;
    rrect(pad, y, cw, dailyH, 18);
    g.fillStyle = THEME.card;
    g.fill();
    txt(`今日试吃 · ${daily.title}${st.todayDone ? '（已盖章）' : ''}`, pad + 14, y + 22, 14, THEME.ink, 'left', '800');
    txt(daily.subtitle, pad + 14, y + 42, 11, THEME.sub, 'left', '600');
    pill(pad + cw - 86, y + 14, 74, 30, THEME.accent);
    txt(st.todayDone ? '再试' : '试吃', pad + cw - 49, y + 29, 12, '#fff', 'center', '700');
    addHit(pad + cw - 86, y + 14, 74, 30, () => {
      guide.complete();
      openToySession(daily.toy, {
        title: `今日试吃 · ${daily.title}`,
        tempMode: daily.tempMode,
        trayKind: daily.trayKind,
        diyRecipe: daily.diy || null,
        isDailyTaste: true,
      });
    });

    txt(`本周印章 ${st.count}/${st.target}（任意 3 天得金箔券）`, pad + 14, y + 72, 11, THEME.sub, 'left', '600');
    if (st.canClaim) {
      pill(pad + 14, y + 86, 116, 26, THEME.accent);
      txt('领金箔体验券', pad + 72, y + 99, 11, '#fff', 'center', '700');
      addHit(pad + 14, y + 86, 116, 26, () => {
        saveStore.claimWeeklyReward('gold');
        toast('已领取 1 张金箔体验券');
        dirty = true;
      });
    }
    y += dailyH + 12;

    // 我的配方（3 槽位）
    rrect(pad, y, cw, 76, 18);
    g.fillStyle = THEME.card;
    g.fill();
    txt(`我的配方 (${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES})`, pad + 14, y + 18, 13, THEME.ink, 'left', '800');
    const slotW = (cw - 28 - 12) / 3;
    for (let i = 0; i < MAX_LOCAL_RECIPES; i++) {
      const sx = pad + 14 + i * (slotW + 6);
      const r = saveStore.data.recipes[i];
      rrect(sx, y + 32, slotW, 34, 12);
      g.fillStyle = r ? THEME.soft : 'rgba(91,70,96,0.06)';
      g.fill();
      txt(r ? formatRecipeLabel(r).slice(0, 6) : `+ 槽位${i + 1}`, sx + slotW / 2, y + 49, 11, r ? THEME.accent : THEME.sub, 'center', '700');
      addHit(sx, y + 32, slotW, 34, () => {
        if (r) {
          guide.complete();
          openToySession('diy', { title: formatRecipeLabel(r), tempMode: r.tempMode, trayKind: r.trayKind, diyRecipe: r });
        } else {
          page = 'play';
          workshopOpen = true;
          dirty = true;
        }
      });
    }
    y += 88;

    // 首发 8 款卡片网格
    txt('首发精选 · 8 款', pad, y + 10, 14, THEME.ink, 'left', '800');
    y += 26;
    const cols = 2, gap = 10, cardW = (cw - gap) / cols, cardH = cardW + 34;
    for (let i = 0; i < launchToys.length; i++) {
      const t = launchToys[i];
      const col = i % cols, row = (i / cols) | 0;
      const cx = pad + col * (cardW + gap);
      const cy = y + row * (cardH + gap);
      const unlocked = saveStore.isToyUnlocked(t.id);

      rrect(cx, cy, cardW, cardH, 18);
      g.fillStyle = THEME.card;
      g.fill();

      const im = thumbs[t.id];
      const imgPad = 8, imgS = cardW - imgPad * 2;
      if (im) {
        g.save();
        rrect(cx + imgPad, cy + imgPad, imgS, imgS, 14);
        g.clip();
        if (!unlocked) g.globalAlpha = 0.55;
        g.drawImage(im, cx + imgPad, cy + imgPad, imgS, imgS);
        g.restore();
      }

      txt(t.name, cx + cardW / 2, cy + imgS + 20, 13, THEME.ink, 'center', '700');
      if (!unlocked) {
        pill(cx + cardW / 2 - 36, cy + imgS - 18, 72, 22, THEME.accent);
        txt(`🔒 ${t.price}币`, cx + cardW / 2, cy + imgS - 7, 11, '#fff', 'center', '700');
      }

      addHit(cx, cy, cardW, cardH, () => {
        if (!saveStore.isToyUnlocked(t.id)) {
          const res = saveStore.unlockToy(t.id);
          if (!res.ok) {
            toast(`需 ${t.price} 金币解锁（还差 ${res.need} 币）`);
            dirty = true;
            return;
          }
          toast(`已解锁「${t.name}」`);
        }
        guide.complete();
        openToySession(t.id);
      });
    }
    const totalRows = Math.ceil(launchToys.length / cols);
    const contentBottom = y + totalRows * (cardH + gap) + botPad + 20 + scrollY;
    maxScroll = Math.max(0, contentBottom - H);
  }

  function redraw() {
    hits = [];
    g.save();
    g.setTransform(s, 0, 0, s, 0, 0);
    g.clearRect(0, 0, W, H);

    if (page === 'home') drawHomeUI();
    else drawPlayUI();

    if (toastText && Date.now() < toastUntil) {
      const tw = Math.min(W - 36, Math.max(160, toastText.length * 13 + 28));
      const tx = (W - tw) / 2;
      const ty = topY + topH + 56;
      pill(tx, ty, tw, 32, 'rgba(42,28,50,0.86)');
      txt(toastText, W / 2, ty + 16, 12, '#fff', 'center', '600');
    } else if (toastText) {
      toastText = '';
    }

    g.restore();
    tex.needsUpdate = true;
    dirty = false;
  }

  // ── 触摸分发 ──
  let dragStartY = 0, dragScrollStart = 0, isDraggingHome = false, touchOnUi = false;

  function onTouch(type, e) {
    wake();
    const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
    if (!t) return;
    const x = t.x ?? t.clientX ?? t.pageX;
    const y = t.y ?? t.clientY ?? t.pageY;

    if (page === 'home') {
      if (type === 'touchstart') {
        dragStartY = y;
        dragScrollStart = scrollY;
        isDraggingHome = false;
      } else if (type === 'touchmove') {
        const dy = y - dragStartY;
        if (Math.abs(dy) > 6) isDraggingHome = true;
        scrollY = Math.max(0, Math.min(maxScroll, dragScrollStart - dy));
        dirty = true;
      } else if (type === 'touchend' && !isDraggingHome) {
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i];
          if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            h.fn();
            break;
          }
        }
      }
      return;
    }

    // Play 页：先检测是否点在 UI 按钮/弹窗上
    if (type === 'touchstart') {
      touchOnUi = false;
      for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
          touchOnUi = true;
          h.fn();
          return;
        }
      }
      if (workshopOpen) { touchOnUi = true; return; }
      analytics.trackOnce('first_touch', 'first_touch', { toy: curToyId });
    }
    if (touchOnUi || workshopOpen) {
      if (type === 'touchend' || type === 'touchcancel') touchOnUi = false;
      return;
    }
    gameTouch({ type, changedTouches: e.changedTouches });
  }

  function afterFrame() {
    if (toastText && Date.now() >= toastUntil) dirty = true;
    if (dirty) redraw();
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(uiScene, uiCam);
    renderer.autoClear = prevAutoClear;
  }

  // ── 初始入口：先看分享/落地参数，否则首局直出结霜白桃 ──
  if (!applyEntryQuery(launchQuery)) {
    guide.start(true);
    openToySession('peach', { title: '爆浆白桃', tempMode: 'chilled', trayKind: 'ceramic' });
  }
  redraw();

  return {
    afterFrame,
    onTouch,
    hidden: h => {
      hidden(h);
      nie.setPaused(!!h);
    },
    onReenterQuery: q => applyEntryQuery(q),
    getActiveShareRecipe: () => saveStore.data.recipes[0] || sanitizeRecipe({
      shape: curToyId === 'peach' ? 'peach' : 'crisp',
      tempMode: nie.PRO.tempMode,
      trayKind: nie.PRO.trayKind,
      waxLayers: 2,
    }),
  };
}
