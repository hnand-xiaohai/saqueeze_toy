// 纯微信小游戏平台能力层（直接封装 wx.* 原生接口）
// 涵盖画布、安全区、胶囊位置、文件系统、本地存储、轻振动、WebAudio、来电音频中断恢复、分享、激励视频与事件上报。

const safe = (fn, fallback = null) => {
  try { return fn(); } catch { return fallback; }
};

export function createWxPlatform() {
  const api = typeof wx !== 'undefined' ? wx : null;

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
      if (!api) return null;
      return safe(() => {
        const v = api.getStorageSync(key);
        return v === '' || v === undefined ? null : v;
      }, null);
    },
    setItem(key, val) {
      if (!api) return;
      const str = typeof val === 'string' ? val : JSON.stringify(val);
      safe(() => api.setStorageSync(key, str));
    },
    removeItem(key) {
      if (!api) return;
      safe(() => api.removeStorageSync(key));
    },
  };

  function createCanvas() {
    return api.createCanvas();
  }

  function createImage() {
    return api.createImage();
  }

  function readFileSync(filePath) {
    return api.getFileSystemManager().readFileSync(filePath);
  }

  function readFile(filePath) {
    return new Promise((resolve, reject) => {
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
    return api.createWebAudioContext();
  }

  function onTouch(handlers) {
    if (!api) return;
    if (handlers.start) api.onTouchStart(e => handlers.start(e));
    if (handlers.move) api.onTouchMove(e => handlers.move(e));
    if (handlers.end) api.onTouchEnd(e => handlers.end(e));
    if (handlers.cancel) api.onTouchCancel(e => handlers.cancel(e));
  }

  function onLifecycle({ onShow, onHide, onAudioInterrupt, onResize }) {
    if (!api) return;
    if (onHide) api.onHide(() => onHide());
    if (onShow) api.onShow(res => onShow(res || {}));
    if (onAudioInterrupt && api.onAudioInterruptionBegin) {
      api.onAudioInterruptionBegin(() => onAudioInterrupt(true));
    }
    if (onAudioInterrupt && api.onAudioInterruptionEnd) {
      api.onAudioInterruptionEnd(() => onAudioInterrupt(false));
    }
    if (onResize && api.onWindowResize) {
      api.onWindowResize(res => onResize(res || {}));
    }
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

  // 微信激励视频广告封装（未配置 adUnitId 时隐藏入口；严格按 isEnded === true 发放奖励）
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
        return new Promise(resolve => {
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
    if (!api || !api.reportEvent) return;
    safe(() => api.reportEvent(eventName, props));
  }

  function showModal(title, content) {
    if (!api || !api.showModal) return;
    safe(() => api.showModal({ title, content, showCancel: false }));
  }

  return {
    name: 'wx',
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
    createRewardedAd,
    reportEvent,
    showModal,
  };
}
