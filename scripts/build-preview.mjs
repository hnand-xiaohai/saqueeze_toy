// 生成「纯微信小游戏线上试玩版」到 preview-dist/（供 GitHub Pages 部署试玩）
// 直接运行完全一致的 minigame/game.js 与资源，通过轻量 wx 运行时壳在浏览器中 1:1 模拟微信小游戏原生 Canvas 2D 容器。
import { mkdirSync, copyFileSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const miniDir = join(root, 'minigame');
const outDir = join(root, 'preview-dist');

mkdirSync(join(outDir, 'sounds'), { recursive: true });
mkdirSync(join(outDir, 'thumbs'), { recursive: true });

for (const f of ['game.js', 'game.json', 'share.jpg', 'share-timeline.jpg', 'shop-bg.jpg', 'customers.jpg']) {
  copyFileSync(join(miniDir, f), join(outDir, f));
}
for (const f of readdirSync(join(miniDir, 'sounds'))) {
  copyFileSync(join(miniDir, 'sounds', f), join(outDir, 'sounds', f));
}
for (const f of readdirSync(join(miniDir, 'thumbs'))) {
  copyFileSync(join(miniDir, 'thumbs', f), join(outDir, 'thumbs', f));
}

// 生成 game.js 内容哈希用于手机浏览器强制防缓存
const buildVer = createHash('sha1').update(readFileSync(join(miniDir, 'game.js'))).digest('hex').slice(0, 8);

const previewHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
<meta http-equiv="Pragma" content="no-cache">
<meta http-equiv="Expires" content="0">
<title>咔嚓捏捏铺 · 微信小游戏试玩版</title>
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
  html, body {
    margin: 0; width: 100%; height: 100%; height: 100dvh; overflow: hidden;
    background: #fff8f0;
    font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  #shell {
    position: fixed;
    inset: 0;
    width: 100dvw;
    height: 100dvh;
    overflow: hidden;
    background: #fff8f0;
  }
  #shell canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  #wxCapsule { display: none; }
  #simToast {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
    background: rgba(62, 38, 26, 0.92); color: #fff; padding: 8px 16px;
    border-radius: 999px; font-size: 12px; opacity: 0; transition: opacity .2s;
    pointer-events: none; z-index: 50; white-space: nowrap;
  }
  #simToast.on { opacity: 1; }
</style>
</head>
<body>
<div id="shell">
  <div id="safeProbe" style="position:fixed;inset:0;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);"></div>
  <div id="wxCapsule"></div>
</div>
<div id="simToast"></div>
<script>
(function () {
  const shell = document.getElementById('shell');
  const simToastEl = document.getElementById('simToast');
  let toastTimer = 0;
  function simToast(msg) {
    simToastEl.textContent = msg;
    simToastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => simToastEl.classList.remove('on'), 2400);
  }

  const touchHandlers = { start: [], move: [], end: [], cancel: [] };
  const hideHandlers = [], showHandlers = [], resizeHandlers = [];
  let mainCanvas = null;
  let audioCtx = null;

  function rectSize() {
    const r = shell.getBoundingClientRect();
    return { w: Math.max(200, Math.round(r.width)), h: Math.max(300, Math.round(r.height)) };
  }
  function getSafeInsets() {
    const p = document.getElementById('safeProbe');
    if (!p) return { top: 0, right: 0, bottom: 0, left: 0 };
    const cs = getComputedStyle(p);
    return {
      top: Math.round(parseFloat(cs.paddingTop) || 0),
      right: Math.round(parseFloat(cs.paddingRight) || 0),
      bottom: Math.round(parseFloat(cs.paddingBottom) || 0),
      left: Math.round(parseFloat(cs.paddingLeft) || 0),
    };
  }

  function bindInput(cv) {
    let mouseDown = false;
    const toTouch = (clientX, clientY, id) => {
      const r = cv.getBoundingClientRect();
      return { x: clientX - r.left, y: clientY - r.top, clientX: clientX - r.left, clientY: clientY - r.top, identifier: id };
    };
    const emit = (kind, list) => {
      const ev = { touches: list, changedTouches: list };
      for (const fn of touchHandlers[kind]) fn(ev);
    };

    cv.addEventListener('pointerdown', e => {
      mouseDown = true;
      cv.setPointerCapture?.(e.pointerId);
      emit('start', [toTouch(e.clientX, e.clientY, e.pointerId)]);
    });
    cv.addEventListener('pointermove', e => {
      if (!mouseDown && e.pointerType === 'mouse') return;
      emit('move', [toTouch(e.clientX, e.clientY, e.pointerId)]);
    });
    cv.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') mouseDown = false;
      emit('end', [toTouch(e.clientX, e.clientY, e.pointerId)]);
    });
    cv.addEventListener('pointercancel', e => {
      if (e.pointerType === 'mouse') mouseDown = false;
      emit('cancel', [toTouch(e.clientX, e.clientY, e.pointerId)]);
    });
  }

  const launchQuery = {};
  for (const [k, v] of new URLSearchParams(location.search)) launchQuery[k] = v;

  const soundCache = {};
  window.GameGlobal = window;
  window.wx = {
    createCanvas() {
      const c = document.createElement('canvas');
      if (!mainCanvas) {
        mainCanvas = c;
        const { w, h } = rectSize();
        const dpr = Math.min(window.devicePixelRatio || 2, 3);
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        shell.appendChild(c);
        bindInput(c);
      }
      return c;
    },
    createImage() { return new Image(); },
    getWindowInfo() {
      const { w, h } = rectSize();
      const si = getSafeInsets();
      return {
        windowWidth: w,
        windowHeight: h,
        screenWidth: w,
        screenHeight: h,
        pixelRatio: Math.min(window.devicePixelRatio || 2, 3),
        safeArea: { top: si.top, left: si.left, right: w - si.right, bottom: h - si.bottom, width: w - si.left - si.right, height: h - si.top - si.bottom },
      };
    },
    getSystemInfoSync() { return this.getWindowInfo(); },
    getMenuButtonBoundingClientRect() { return null; },
    getLaunchOptionsSync() { return { query: launchQuery }; },
    getStorageSync(k) { try { return localStorage.getItem(k); } catch { return ''; } },
    setStorageSync(k, v) { try { localStorage.setItem(k, String(v)); } catch {} },
    removeStorageSync(k) { try { localStorage.removeItem(k); } catch {} },
    vibrateShort() { try { navigator.vibrate?.(12); } catch {} },
    createWebAudioContext() {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      return audioCtx;
    },
    getFileSystemManager() {
      return {
        readFile({ filePath, success, fail }) {
          if (soundCache[filePath]) { success?.({ data: soundCache[filePath].slice(0) }); return; }
          fetch('./' + filePath).then(r => r.arrayBuffer()).then(buf => {
            soundCache[filePath] = buf;
            success?.({ data: buf.slice(0) });
          }).catch(err => fail?.(err));
        },
      };
    },
    onTouchStart(fn) { touchHandlers.start.push(fn); },
    onTouchMove(fn) { touchHandlers.move.push(fn); },
    onTouchEnd(fn) { touchHandlers.end.push(fn); },
    onTouchCancel(fn) { touchHandlers.cancel.push(fn); },
    onHide(fn) { hideHandlers.push(fn); },
    onShow(fn) { showHandlers.push(fn); },
    onWindowResize(fn) { resizeHandlers.push(fn); },
    showShareMenu() {},
    onShareAppMessage() {},
    onShareTimeline() {},
    shareAppMessage(p) {
      const url = p && p.query ? (location.origin + location.pathname + '?' + p.query) : location.href;
      navigator.clipboard?.writeText(url).catch(() => {});
      simToast('微信转发卡已复制：' + (p?.title || '咔嚓捏捏铺'));
    },
    reportEvent() {},
    showModal({ title, content }) { simToast((title || '') + ' ' + (content || '')); },
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hideHandlers.forEach(f => f());
    else showHandlers.forEach(f => f({ query: {} }));
  });

  let lastW = 0, lastH = 0;
  function notifyResize() {
    const { w, h } = rectSize();
    if (w === lastW && h === lastH) return;
    lastW = w; lastH = h;
    resizeHandlers.forEach(f => f({ windowWidth: w, windowHeight: h }));
  }
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(notifyResize).observe(shell);
  }
  window.addEventListener('resize', notifyResize);
  window.addEventListener('orientationchange', () => setTimeout(notifyResize, 120));
})();
</script>
<script>window.module = { exports: {} }; window.exports = window.module.exports;</script>
<script src="./game.js?v=${buildVer}"></script>
</body>
</html>
`;

writeFileSync(join(outDir, 'index.html'), previewHtml);
console.log('[preview] ok: preview-dist/index.html (1:1 WeChat Minigame Native Canvas 2D container)');
