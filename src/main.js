// 《咔嚓捏捏铺》纯微信小游戏主入口
import { wxPlatform, setup, setAfterFrame, diag, resize } from './wx/shim.js';
import { bootEngine } from './engine/squishy-engine.js';
import { startWxUI } from './ui/wx-ui.js';
import { GAME_TITLE, GAME_SUBTITLE, TOY_CATALOG, getLaunchToys } from './game/catalog.js';
import { encodeRecipeQuery, formatRecipeLabel } from './game/save.js';

function main() {
  const canvas = wxPlatform.createCanvas();
  const info = wxPlatform.getWindowInfo();
  const allToys = TOY_CATALOG.map(t => ({ toy: t.id, name: t.name }));

  try { diag.force = wxPlatform.storage.getItem('nie-ldr') || ''; } catch {}

  setup({
    canvas,
    width: info.windowWidth,
    height: info.windowHeight,
    dpr: info.pixelRatio,
    toys: allToys,
  });

  const engine = bootEngine();

  const menu = wxPlatform.getMenuButtonRect();
  const safeBottom = info.safeArea ? Math.max(0, (info.screenHeight || info.windowHeight) - info.safeArea.bottom) : 0;
  const launchQuery = wxPlatform.getLaunchQuery();
  const rewardedAd = wxPlatform.createRewardedAd(typeof __WX_AD_UNIT_GOLD__ !== 'undefined' ? __WX_AD_UNIT_GOLD__ : '');

  const ui = startWxUI({
    title: GAME_TITLE,
    subtitle: GAME_SUBTITLE,
    launchToys: getLaunchToys(),
    engine,
    dpr: info.pixelRatio,
    menu,
    safeBottom,
    wxPlatform,
    launchQuery,
    rewardedAd,
    canvas2d: () => wxPlatform.createCanvas(),
    loadImage: (src, cb) => {
      const im = wxPlatform.createImage();
      im.onload = () => cb(im);
      im.src = src;
    },
  });

  setAfterFrame(ui.afterFrame);
  wxPlatform.onTouch({
    start: e => ui.onTouch('touchstart', e),
    move: e => ui.onTouch('touchmove', e),
    end: e => ui.onTouch('touchend', e),
    cancel: e => ui.onTouch('touchcancel', e),
  });
  wxPlatform.onLifecycle({
    onHide: () => ui.hidden(true),
    onShow: res => {
      ui.hidden(false);
      if (res && res.query) ui.onReenterQuery?.(res.query);
    },
    onAudioInterrupt: interrupted => {
      ui.hidden(interrupted);
    },
    onResize: () => {
      const next = wxPlatform.getWindowInfo();
      const nextMenu = wxPlatform.getMenuButtonRect();
      const nextSafeBottom = next.safeArea ? Math.max(0, (next.screenHeight || next.windowHeight) - next.safeArea.bottom) : 0;
      resize(next.windowWidth, next.windowHeight, next.pixelRatio);
      ui.onResize?.(next.windowWidth, next.windowHeight, next.pixelRatio, nextMenu, nextSafeBottom);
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
