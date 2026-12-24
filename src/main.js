// 《咔嚓捏捏铺》纯微信小游戏主入口（纯原生 Canvas 2D · 60 FPS 高锐度架构）
import { createWxPlatform } from './wx/platform.js';
import { createAudioEngine } from './engine/audio-2d.js';
import { createSquish2DEngine } from './engine/squish2d-engine.js';
import { startWxUI } from './ui/wx-ui.js';
import { GAME_TITLE, GAME_SUBTITLE, getLaunchToys } from './game/catalog.js';
import { encodeRecipeQuery, formatRecipeLabel } from './game/save.js';

const wxPlatform = createWxPlatform();

function calcSafe(winInfo) {
  const sa = winInfo && winInfo.safeArea;
  if (!sa) return { top: 0, right: 0, bottom: 0, left: 0 };
  const sw = winInfo.screenWidth || winInfo.windowWidth;
  const sh = winInfo.screenHeight || winInfo.windowHeight;
  return {
    top: Math.max(0, Math.round(sa.top || 0)),
    left: Math.max(0, Math.round(sa.left || 0)),
    right: Math.max(0, Math.round(sw - (sa.right ?? sw))),
    bottom: Math.max(0, Math.round(sh - (sa.bottom ?? sh))),
  };
}

function main() {
  const canvas = wxPlatform.createCanvas();
  const info = wxPlatform.getWindowInfo();
  const audio = createAudioEngine(wxPlatform);
  const engine = createSquish2DEngine(audio);

  const menu = wxPlatform.getMenuButtonRect();
  const safe = calcSafe(info);
  const launchQuery = wxPlatform.getLaunchQuery();
  const rewardedAd = wxPlatform.createRewardedAd(typeof __WX_AD_UNIT_GOLD__ !== 'undefined' ? __WX_AD_UNIT_GOLD__ : '');

  const ui = startWxUI({
    title: GAME_TITLE,
    subtitle: GAME_SUBTITLE,
    launchToys: getLaunchToys(),
    canvas,
    width: info.windowWidth,
    height: info.windowHeight,
    dpr: info.pixelRatio || 2,
    engine,
    audio,
    menu,
    safe,
    wxPlatform,
    launchQuery,
    rewardedAd,
    createOffscreenCanvas: () => wxPlatform.createCanvas(),
    loadImage: (src, cb) => {
      const im = wxPlatform.createImage();
      im.onload = () => cb(im);
      im.src = src;
    },
  });

  wxPlatform.onTouch({
    start: e => { audio.wake(); ui.onTouch('touchstart', e); },
    move: e => ui.onTouch('touchmove', e),
    end: e => ui.onTouch('touchend', e),
    cancel: e => ui.onTouch('touchcancel', e),
  });

  let paused = false;
  wxPlatform.onLifecycle({
    onHide: () => { paused = true; ui.hidden(true); },
    onShow: res => {
      paused = false;
      ui.hidden(false);
      if (res && res.query) ui.onReenterQuery?.(res.query);
    },
    onAudioInterrupt: interrupted => {
      paused = !!interrupted;
      ui.hidden(paused);
    },
    onResize: () => {
      const next = wxPlatform.getWindowInfo();
      const nextMenu = wxPlatform.getMenuButtonRect();
      const nextSafe = calcSafe(next);
      ui.onResize?.(next.windowWidth, next.windowHeight, next.pixelRatio || 2, nextMenu, nextSafe);
    },
  });

  wxPlatform.setupShare(kind => {
    const shareRecipe = ui.getActiveShareRecipe?.();
    if (shareRecipe) {
      return {
        title: `我的${formatRecipeLabel(shareRecipe)}，你会怎么剥？`,
        imageUrl: kind === 'timeline' ? 'share-timeline.jpg' : 'share.jpg',
        query: encodeRecipeQuery(shareRecipe),
      };
    }
    return {
      title: `${GAME_TITLE} · ${GAME_SUBTITLE}`,
      imageUrl: kind === 'timeline' ? 'share-timeline.jpg' : 'share.jpg',
    };
  });

  // ── 60 FPS 原生主循环 ──
  const raf = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (cb => setTimeout(() => cb(Date.now()), 16));
  let lastT = Date.now();

  function tick() {
    raf(tick);
    const now = Date.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (paused) return;
    ui.tickFrame(dt);
  }
  raf(tick);

  return ui;
}

let ui = null;
try {
  ui = main();
} catch (e) {
  console.error(e);
  wxPlatform.showModal('加载失败', String((e && e.message) || e));
}

export { ui };
