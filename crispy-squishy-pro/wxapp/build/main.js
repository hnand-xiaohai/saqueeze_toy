// 微信小游戏 / 抖音小游戏共用入口：初始化平台适配器 → 建画布 → 启动 3D 引擎 → 启动《咔嚓捏捏铺》界面层
import { platform, setup, setAfterFrame, diag } from './shim.js';
import { boot } from './game.js';
import { startUI } from './ui.js';
import { GAME_TITLE, GAME_SUBTITLE, TOY_CATALOG, getLaunchToys } from '../../js/core/catalog.js';
import { encodeRecipeQuery, formatRecipeLabel } from '../../js/core/save.js';

function main() {
  const canvas = platform.createCanvas();
  const info = platform.getWindowInfo();
  const allToys = TOY_CATALOG.map(t => ({ toy: t.id, name: t.name }));

  try { diag.force = platform.storage.getItem('nie-ldr') || ''; } catch {}

  setup({
    canvas,
    width: info.windowWidth,
    height: info.windowHeight,
    dpr: info.pixelRatio,
    toys: allToys,
  });

  boot();

  const menu = platform.getMenuButtonRect();
  const safeBottom = info.safeArea ? Math.max(0, (info.screenHeight || info.windowHeight) - info.safeArea.bottom) : 0;
  const launchQuery = platform.getLaunchQuery();
  const recorder = platform.createGameRecorder();
  // 激励视频位 ID 留待流量主开通后通过构建变量注入，未配置时自动隐藏入口
  const rewardedAd = platform.createRewardedAd(typeof __AD_UNIT_GOLD__ !== 'undefined' ? __AD_UNIT_GOLD__ : '');

  const ui = startUI({
    title: GAME_TITLE,
    subtitle: GAME_SUBTITLE,
    launchToys: getLaunchToys(),
    dpr: info.pixelRatio,
    menu,
    safeBottom,
    platform,
    launchQuery,
    recorder,
    rewardedAd,
    canvas2d: () => platform.createCanvas(),
    loadImage: (src, cb) => {
      const im = platform.createImage();
      im.onload = () => cb(im);
      im.src = src;
    },
  });

  setAfterFrame(ui.afterFrame);
  platform.onTouch({
    start: e => ui.onTouch('touchstart', e),
    move: e => ui.onTouch('touchmove', e),
    end: e => ui.onTouch('touchend', e),
    cancel: e => ui.onTouch('touchcancel', e),
  });
  platform.onLifecycle({
    onHide: () => ui.hidden(true),
    onShow: res => {
      ui.hidden(false);
      if (res && res.query) ui.onReenterQuery?.(res.query);
    },
  });

  platform.setupShare(kind => {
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
  platform.showModal('加载失败', String((e && e.message) || e));
}

export { ui };
