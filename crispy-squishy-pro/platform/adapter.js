// 跨端小游戏平台适配层：统一封装微信小游戏（wx）与抖音小游戏（tt）能力
// 包括画布、文件系统、存储、轻振动、WebAudio、生命周期、分享、抖音侧边栏复访、主动录屏、激励视频与统计。

const G = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;

export function detectPlatform() {
  if (typeof tt !== 'undefined' && tt && typeof tt.createCanvas === 'function') return 'tt';
  if (typeof wx !== 'undefined' && wx && typeof wx.createCanvas === 'function') return 'wx';
  return 'web';
}

export function createPlatformAdapter() {
  const name = detectPlatform();
  const api = name === 'tt' ? G.tt : name === 'wx' ? G.wx : null;

  const safe = (fn, fallback = null) => {
    try { return fn(); } catch { return fallback; }
  };

  function getWindowInfo() {
    if (!api) return { windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: null, screenHeight: 667 };
    return safe(() => (api.getWindowInfo ? api.getWindowInfo() : api.getSystemInfoSync()), {
      windowWidth: 375, windowHeight: 667, pixelRatio: 2, safeArea: null, screenHeight: 667,
    });
  }

  function getMenuButtonRect() {
    if (!api || !api.getMenuButtonBoundingClientRect) return null;
    const rect = safe(() => api.getMenuButtonBoundingClientRect(), null);
    return rect && rect.height ? rect : null;
  }

  function getLaunchQuery() {
    if (!api || !api.getLaunchOptionsSync) return {};
    const opt = safe(() => api.getLaunchOptionsSync(), null);
    return (opt && opt.query && typeof opt.query === 'object') ? opt.query : {};
  }

  const storage = {
    getItem(key) {
      if (!api) return safe(() => globalThis.localStorage?.getItem(key) ?? null, null);
      return safe(() => {
        const v = api.getStorageSync(key);
        return v === '' || v === undefined ? null : v;
      }, null);
    },
    setItem(key, val) {
      const str = typeof val === 'string' ? val : JSON.stringify(val);
      if (!api) { safe(() => globalThis.localStorage?.setItem(key, str)); return; }
      safe(() => api.setStorageSync(key, str));
    },
    removeItem(key) {
      if (!api) { safe(() => globalThis.localStorage?.removeItem(key)); return; }
      safe(() => api.removeStorageSync(key));
    },
  };

  function createCanvas() {
    return api ? api.createCanvas() : document.createElement('canvas');
  }

  function createImage() {
    return api ? api.createImage() : new Image();
  }

  function readFileSync(filePath) {
    if (!api || !api.getFileSystemManager) throw new Error('No FileSystemManager');
    return api.getFileSystemManager().readFileSync(filePath);
  }

  function readFile(filePath) {
    return new Promise((resolve, reject) => {
      if (!api || !api.getFileSystemManager) { reject(new Error('No FileSystemManager')); return; }
      try {
        api.getFileSystemManager().readFile({
          filePath,
          success: res => resolve(res.data),
          fail: reject,
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  function vibrateShort(type = 'light') {
    if (!api || !api.vibrateShort) return;
    safe(() => api.vibrateShort({ type }));
  }

  function createWebAudioContext() {
    if (api && api.createWebAudioContext) return api.createWebAudioContext();
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    return Ctx ? new Ctx() : null;
  }

  function onTouch(handlers) {
    if (!api) return;
    if (handlers.start) api.onTouchStart(e => handlers.start(e));
    if (handlers.move) api.onTouchMove(e => handlers.move(e));
    if (handlers.end) api.onTouchEnd(e => handlers.end(e));
    if (handlers.cancel) api.onTouchCancel(e => handlers.cancel(e));
  }

  function onLifecycle({ onShow, onHide }) {
    if (!api) return;
    if (onHide) api.onHide(() => onHide());
    if (onShow) api.onShow(res => onShow(res || {}));
  }

  function setupShare(getPayload) {
    if (!api) return;
    safe(() => {
      if (api.showShareMenu) {
        api.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] });
      }
      if (api.onShareAppMessage) {
        api.onShareAppMessage(() => getPayload('message'));
      }
      if (api.onShareTimeline) {
        api.onShareTimeline(() => getPayload('timeline'));
      }
    });
  }

  function shareAppMessage(payload) {
    if (!api || !api.shareAppMessage) return false;
    safe(() => api.shareAppMessage(payload));
    return true;
  }

  // 抖音必接能力：侧边栏复访检测与跳转
  function checkSidebarAvailable(cb) {
    if (name !== 'tt' || !api || !api.checkScene) { cb(false); return; }
    safe(() => {
      api.checkScene({
        scene: 'sidebar',
        success: res => cb(!!(res && res.isExist)),
        fail: () => cb(false),
      });
    }, () => cb(false));
  }

  function navigateToSidebar(cb) {
    if (name !== 'tt' || !api || !api.navigateToScene) { cb?.(false); return; }
    safe(() => {
      api.navigateToScene({
        scene: 'sidebar',
        success: () => cb?.(true),
        fail: () => cb?.(false),
      });
    });
  }

  // 抖音主动录屏与发布能力（无能力时返回 null，界面自动隐藏录屏按钮）
  function createGameRecorder() {
    if (name !== 'tt' || !api || !api.getGameRecorderManager) return null;
    const mgr = safe(() => api.getGameRecorderManager(), null);
    if (!mgr) return null;
    let active = false;
    let lastVideoPath = '';
    const listeners = { state: null };

    mgr.onStart(() => {
      active = true;
      listeners.state?.({ active: true });
    });
    mgr.onStop(res => {
      active = false;
      lastVideoPath = (res && res.videoPath) || '';
      listeners.state?.({ active: false, videoPath: lastVideoPath });
    });
    mgr.onError(err => {
      active = false;
      listeners.state?.({ active: false, error: String(err && err.errMsg || err || '录屏异常') });
    });

    return {
      get active() { return active; },
      get videoPath() { return lastVideoPath; },
      onState(fn) { listeners.state = fn; },
      start(duration = 30) {
        if (active) return;
        safe(() => mgr.start({ duration }));
      },
      stop() {
        if (!active) return;
        safe(() => mgr.stop());
      },
      publish(title = '我的脆皮捏捏，听它咔嚓裂开') {
        if (!lastVideoPath || !api.shareAppMessage) return false;
        safe(() => {
          api.shareAppMessage({
            channel: 'video',
            title,
            extra: { videoPath: lastVideoPath, videoTopics: ['咔嚓捏捏铺', '脆皮捏捏', '解压'] },
          });
        });
        return true;
      },
    };
  }

  // 激励视频广告封装（未配置 adUnitId 或无能力时自动隐藏入口；严格按 isEnded === true 发放奖励）
  function createRewardedAd(adUnitId) {
    if (!adUnitId || !api || !api.createRewardedVideoAd) return null;
    const ad = safe(() => api.createRewardedVideoAd({ adUnitId }), null);
    if (!ad) return null;
    let ready = false;
    ad.onLoad(() => { ready = true; });
    ad.onError(() => { ready = false; });
    safe(() => ad.load());

    return {
      get ready() { return ready; },
      show() {
        return new Promise((resolve) => {
          const onClose = res => {
            ad.offClose?.(onClose);
            const completed = !!(res && res.isEnded);
            resolve({ shown: true, completed });
            safe(() => ad.load());
          };
          ad.onClose(onClose);
          ad.show().catch(() => {
            ad.load().then(() => ad.show()).catch(() => {
              ad.offClose?.(onClose);
              resolve({ shown: false, completed: false });
            });
          });
        });
      },
    };
  }

  function reportEvent(eventName, props = {}) {
    if (!api) return;
    if (name === 'wx' && api.reportEvent) {
      safe(() => api.reportEvent(eventName, props));
    } else if (name === 'tt' && api.reportAnalytics) {
      safe(() => api.reportAnalytics(eventName, props));
    }
  }

  function showModal(title, content) {
    if (api && api.showModal) {
      safe(() => api.showModal({ title, content, showCancel: false }));
    }
  }

  return {
    name,
    api,
    getWindowInfo,
    getMenuButtonRect,
    getLaunchQuery,
    storage,
    createCanvas,
    createImage,
    readFileSync,
    readFile,
    vibrateShort,
    createWebAudioContext,
    onTouch,
    onLifecycle,
    setupShare,
    shareAppMessage,
    checkSidebarAvailable,
    navigateToSidebar,
    createGameRecorder,
    createRewardedAd,
    reportEvent,
    showModal,
  };
}
