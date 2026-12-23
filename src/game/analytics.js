// 最小必要埋点模块：只采集产品验证必需事件，不采集触摸轨迹或个人隐私信息

const ALLOWED_EVENTS = new Set([
  'app_enter',
  'playable_ready',
  'first_touch',
  'first_crack',
  'session_complete',
  'switch_toy',
  'save_recipe',
  'daily_stamp',
  'ad_show',
  'ad_complete',
  'ad_reward',
  'share_click',
]);

export function createAnalytics(platformReporter = null) {
  const ring = [];
  const sentOnce = new Set();

  function track(eventName, props = {}) {
    if (!ALLOWED_EVENTS.has(eventName)) return;
    const payload = {
      event: eventName,
      ts: Date.now(),
      ...props,
    };
    ring.push(payload);
    if (ring.length > 100) ring.shift();
    if (typeof platformReporter === 'function') {
      try { platformReporter(eventName, props); } catch {}
    }
  }

  function trackOnce(key, eventName, props = {}) {
    if (sentOnce.has(key)) return;
    sentOnce.add(key);
    track(eventName, props);
  }

  function getRecentEvents() {
    return ring.slice();
  }

  return { track, trackOnce, getRecentEvents };
}
