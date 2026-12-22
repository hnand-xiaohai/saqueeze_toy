// 跨端小游戏适配层（微信 wx / 抖音 tt 通用）：
// 补全浏览器 DOM / Pointer / AudioContext 接口，打包时由 esbuild inject 注入游戏核心。
import { DataTexture, RGBAFormat, UnsignedByteType, LinearFilter, LinearMipmapLinearFilter } from 'three';
import SOUND_META from './sounds-meta.js';
import { createPlatformAdapter } from '../../platform/adapter.js';

export const platform = createPlatformAdapter();

let node = null;
const cvL = {}, winL = {}, docL = {};
const target = store => ({
  addEventListener(t, f) { (store[t] ||= []).push(f); },
  removeEventListener(t, f) { const a = store[t]; if (a) { const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); } },
});
const fire = (store, t, e) => { for (const f of (store[t] || []).slice()) f(e); };

export let innerWidth = 375, innerHeight = 667, devicePixelRatio = 2;
export const performance = { now: () => Date.now() - T0 };
const T0 = Date.now();
const G = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
let afterFrame = null;
export const setAfterFrame = f => { afterFrame = f; };

// 性能分档自适应：连续平均每帧超 21ms 自动降像素比（3 -> 2.5 -> 2 -> 1.5），保证低配机稳定 >= 30 FPS
let fSum = 0, fN = 0, fLast = 0, fCool = 0;
function adapt(now) {
  const r = window.__r && window.__r.renderer; if (!r) return;
  const d = now - fLast; fLast = now; if (d > 0 && d < 200) { fSum += d; fN++; }
  if (fN < 45) return;
  const avg = fSum / fN; fSum = fN = 0; diag.ms1 = Math.round(avg);
  if (fCool > 0) { fCool--; return; }
  const pr = r.getPixelRatio();
  if (avg > 21 && pr > 1.5) { r.setPixelRatio(Math.max(1.5, pr - 0.5)); diag.pr = r.getPixelRatio(); fCool = 2; }
}
export const requestAnimationFrame = f => G.requestAnimationFrame(() => { const t = performance.now(); adapt(t); f(t); if (afterFrame) afterFrame(); });
export const cancelAnimationFrame = id => G.cancelAnimationFrame(id);
export const matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });

let vibrateOn = true;
export const setVibrate = v => { vibrateOn = !!v; };
export const navigator = {
  userAgent: platform.name === 'tt' ? 'tt-minigame' : 'wx-miniprogram',
  vibrate() { if (!vibrateOn) return; platform.vibrateShort('light'); },
};

const canvasEl = {
  style: {},
  get width() { return node.width; }, set width(v) { node.width = v; },
  get height() { return node.height; }, set height(v) { node.height = v; },
  get clientWidth() { return innerWidth; }, get clientHeight() { return innerHeight; },
  getContext: (t, a) => { const gl = node.getContext(t, a); if (gl && !diag.done) { diag.done = true; try { probe(gl); } catch (e) { diag.err = String(e && e.message || e); } } return gl; },
  getBoundingClientRect: () => ({ left: 0, top: 0, x: 0, y: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight }),
  setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => false, focus() {},
  getRootNode: () => document,
  ...target(cvL),
};

export const diag = { platform: platform.name };
export const __ldr = () => !!diag.ldr, __ldrT = () => !!diag.ldrT, __noms = () => !!diag.noms;
function probe(gl) {
  const fbo = attach => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); return ok; };
  diag.ver = String(gl.getParameter(gl.VERSION)).replace('WebGL ', '').slice(0, 22);
  diag.cbf = !!gl.getExtension('EXT_color_buffer_float'); diag.cbh = !!gl.getExtension('EXT_color_buffer_half_float');
  diag.ms = fbo(() => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, 4, 4); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r); gl.bindRenderbuffer(gl.RENDERBUFFER, null); });
  diag.hf = false; diag.hfms = false;
  try {
    const mk = (internal, type, n, minf) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, n, n, 0, gl.RGBA, type, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, minf || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, f]; };
    const good = px => px[0] > 100 && px[0] < 156 && px[1] > 40 && px[1] < 90 && px[2] > 200;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float; uniform sampler2D t; out vec4 o; void main(){ o = texture(t, vec2(.5)); }'));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const [tb, fb] = mk(gl.RGBA8, gl.UNSIGNED_BYTE, 2);
    const sample = tex => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 2, 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(pr, 't'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
    const [ta, fa] = mk(gl.RGBA16F, gl.HALF_FLOAT, 2);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      gl.viewport(0, 0, 2, 2); gl.clearColor(0.5, 0.25, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const px = sample(ta); diag.px = px[0] + ',' + px[1] + ',' + px[2]; diag.hf = good(px);
    }
    if (diag.hf) {
      const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA16F, 4, 4);
      const fm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fm); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        gl.viewport(0, 0, 4, 4); gl.clearColor(0.5, 0.25, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        const [tc, fc] = mk(gl.RGBA16F, gl.HALF_FLOAT, 4, gl.LINEAR_MIPMAP_LINEAR);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fc); gl.blitFramebuffer(0, 0, 4, 4, 0, 0, 4, 4, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, tc); gl.generateMipmap(gl.TEXTURE_2D);
        const px = sample(tc); diag.px2 = px[0] + ',' + px[1] + ',' + px[2]; diag.hfms = good(px) && gl.getError() === gl.NO_ERROR;
        gl.deleteTexture(tc); gl.deleteFramebuffer(fc);
      }
      gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteRenderbuffer(rb); gl.deleteFramebuffer(fm);
    }
    gl.disableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.useProgram(null); gl.deleteProgram(pr); gl.deleteBuffer(vb);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(ta); gl.deleteFramebuffer(fa); gl.deleteTexture(tb); gl.deleteFramebuffer(fb); gl.clearColor(0, 0, 0, 0);
    while (gl.getError() !== gl.NO_ERROR) {}
  } catch (e) { diag.err = String(e && e.message || e).slice(0, 40); }
  diag.ldr = diag.force === 'on' ? true : diag.force === 'off' || diag.force === 'hemi' ? false : !diag.hf; diag.noms = !diag.ms;
  diag.ldrT = diag.force === 'on' ? true : diag.force === 'hdrt' ? false : !diag.hfms;
}

export function __bakeEnv(renderer, scene, THREE, Room) {
  const bake = k => {
    const room = new Room();
    if (k > 1) room.traverse(o => { if (o.isLight) o.intensity /= k; else if (o.material && o.material.isMeshBasicMaterial) o.material.color.multiplyScalar(1 / k); });
    return new THREE.PMREMGenerator(renderer).fromScene(room, 0.04);
  };
  const peek = rt => {
    const t = new THREE.WebGLRenderTarget(16, 16), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false })); sc.add(m);
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(t); renderer.render(sc, cam); renderer.setRenderTarget(old);
    const px = new Uint8Array(16 * 16 * 4); renderer.readRenderTargetPixels(t, 0, 0, 16, 16, px);
    let mx = 0; for (let i = 0; i < px.length; i += 4) mx = Math.max(mx, px[i], px[i+1], px[i+2]);
    t.dispose(); m.geometry.dispose(); m.material.dispose(); return mx;
  };
  const hemi = () => { scene.environment = null; scene.add(new THREE.HemisphereLight(0xffffff, 0xeadff2, 2.0)); };
  if (diag.force === 'hemi') { hemi(); diag.env = 'hemi'; return; }
  if (diag.force !== 'on' && diag.force !== 'off') try {
    const b = new Uint8Array(platform.readFileSync('env.bin')), W = 384, H = 512;
    if (b.length !== W * H * 4) throw new Error('env.bin ' + b.length);
    const px = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat, one = h(1), P = []; for (let e = 0; e < 256; e++) P[e] = Math.pow(2, e - 128) / 255;
    for (let i = 0; i < b.length; i += 4) { const k = P[b[i+3]]; px[i] = h(b[i] * k); px[i+1] = h(b[i+1] * k); px[i+2] = h(b[i+2] * k); px[i+3] = one; }
    const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
    t.mapping = THREE.CubeUVReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
    scene.environment = t; scene.environmentIntensity = 0.88; diag.env = 'pre';
    return;
  } catch (e) { diag.pre = String(e && e.message || e).slice(0, 30); }
  let rt = null, k = 1, mx = -1, mode = 'H';
  try {
    if (!diag.ldr) { rt = bake(1); mx = peek(rt); }
    if (diag.ldr || (mx === 0 && diag.force !== 'off')) { diag.ldr = true; diag.ldrT = true; k = 12; mode = (mx === 0 ? 'H0>' : '') + 'L'; rt = bake(12); mx = peek(rt); }
  } catch (e) { diag.err = 'env:' + String(e && e.message || e).slice(0, 40); mx = 0; }
  diag.env = mode + mx;
  if (mx === 0 && diag.force !== 'off') { hemi(); diag.env += '>hemi'; return; }
  scene.environment = rt.texture; scene.environmentIntensity = 0.88 * k;
}

try { for (const lv of ['error', 'warn']) { const o = console[lv]; console[lv] = function (...a) { try { (diag.log ||= []).length < 3 && diag.log.push(a.map(x => String(x && x.message || x)).join(' ').replace(/\s+/g, ' ').slice(0, 110)); } catch (e) {} return o.apply(console, a); }; } } catch (e) {}

const els = {};
const classList = () => ({ add() {}, remove() {}, toggle() {}, contains: () => false });
function stub(id, dataset) {
  return els[id] ||= {
    id, style: {}, dataset: dataset || {}, classList: classList(), textContent: '', innerHTML: '', value: '', onclick: null, oninput: null,
    addEventListener() {}, removeEventListener() {},
    querySelector: () => stub('_none'),
    querySelectorAll: () => [],
    setAttribute() {},
  };
}
const groups = {
  tools: ['poke', 'pinch', 'palm', 'peel'].map(t => stub('tool-' + t, { tool: t })),
  feel: ['bouncy', 'slow', 'water'].map(f => stub('feel-' + f, { feel: f })),
  cards: [],
};
function mk2d() {
  const c = platform.createCanvas(), get = c.getContext.bind(c);
  c.getContext = t => {
    const g = get(t);
    if (g && !g.roundRect) g.roundRect = function (x, y, w, h, r) {
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
    return g;
  };
  return c;
}
export const document = {
  hidden: false, body: stub('body'),
  getElementById: id => id === 'stage' ? canvasEl : stub(id),
  querySelector: s => {
    const m = /^#tools button\[data-tool="(\w+)"\]$/.exec(s);
    if (m) return groups.tools.find(b => b.dataset.tool === m[1]) || null;
    const cm = /^\.card\[data-toy="(\w+)"\]$/.exec(s);
    if (cm) return groups.cards.find(b => b.dataset.toy === cm[1]) || null;
    return null;
  },
  querySelectorAll: s => s === '#tools button' ? groups.tools : s === '#feel button' ? groups.feel : s === '.card[data-toy]' ? groups.cards : [],
  createElement: () => mk2d(), createElementNS: () => mk2d(),
  ...target(docL),
};
canvasEl.ownerDocument = document;
export const window = {
  ...target(winL),
  NIE_SOUNDS: {
    meta: SOUND_META,
    load: n => platform.readFile('sounds/' + n + '.mp3'),
  },
};
export const addEventListener = window.addEventListener, removeEventListener = window.removeEventListener;

export const localStorage = {
  length: 0, key: () => null,
  removeItem(k) { platform.storage.removeItem(k); },
  setItem(k, v) { if (k.startsWith('nie-hint') || k.startsWith('kacha-') || k.startsWith('nie-diy')) platform.storage.setItem(k, String(v)); },
  getItem: k => {
    if (k.startsWith('nie-thumbs-')) return JSON.stringify(Object.fromEntries(groups.cards.map(c => [c.dataset.toy, 'x'])));
    return platform.storage.getItem(k);
  },
};

export function __tex(cv) {
  const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data;
  const t = new DataTexture(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), w, h, RGBAFormat, UnsignedByteType);
  t.flipY = true; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true;
  return t;
}

export function AudioContext() {
  const c = platform.createWebAudioContext();
  const fix = n => { try { const k = n.connect; n.connect = function (d, ...a) { k.call(n, d, ...a); return d; }; } catch (e) {} return n; };
  const passThrough = () => fix(c.createGain());
  return {
    get currentTime() { return c.currentTime; }, get sampleRate() { return c.sampleRate; }, get state() { return c.state; }, get destination() { return c.destination; },
    resume: () => { try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); return p; } catch (e) {} },
    close: () => c.close(),
    createBuffer: (...a) => c.createBuffer(...a),
    decodeAudioData: (...a) => c.decodeAudioData(...a),
    createBufferSource: () => fix(c.createBufferSource()),
    createBiquadFilter: () => fix(c.createBiquadFilter()),
    createGain: () => fix(c.createGain()),
    createOscillator: () => fix(c.createOscillator()),
    createStereoPanner: () => (c.createStereoPanner ? fix(c.createStereoPanner()) : Object.assign(passThrough(), { pan: { value: 0, setValueAtTime() {} } })),
    createConvolver: () => (c.createConvolver ? fix(c.createConvolver()) : Object.assign(passThrough(), { buffer: null })),
    createDynamicsCompressor: () => (c.createDynamicsCompressor ? fix(c.createDynamicsCompressor()) : passThrough()),
  };
}

export function setup(o) {
  node = o.canvas; innerWidth = o.width; innerHeight = o.height; devicePixelRatio = o.dpr;
  groups.cards = o.toys.map(t => stub('card-' + t.toy, { toy: t.toy, name: t.name }));
}
export const el = id => els[id];
export const click = id => { const e = els[id]; if (e && e.onclick) e.onclick(); };
export function wake() { fire(winL, 'click', {}); }
export function hidden(h) { document.hidden = h; if (h) { fire(docL, 'visibilitychange', {}); fire(winL, 'pagehide', {}); } }
export function resize(w, h) { innerWidth = w; innerHeight = h; fire(winL, 'resize', {}); }
const TYPES = { touchstart: 'pointerdown', touchmove: 'pointermove', touchend: 'pointerup', touchcancel: 'pointercancel' };
let primary = null;
export function touch(e) {
  const type = TYPES[e.type]; if (!type) return;
  for (const t of e.changedTouches || []) {
    const x = t.x ?? t.clientX ?? t.pageX, y = t.y ?? t.clientY ?? t.pageY, id = t.identifier || 0;
    if (type === 'pointerdown' && primary === null) primary = id;
    const ev = {
      type, pointerId: id + 1, pointerType: 'touch', isPrimary: primary === id,
      button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
      clientX: x, clientY: y, pageX: x, pageY: y, offsetX: x, offsetY: y,
      target: canvasEl, currentTarget: canvasEl, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false,
      preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {},
    };
    if (type === 'pointerup' || type === 'pointercancel') { if (primary === id) primary = null; }
    fire(cvL, type, ev); fire(docL, type, ev); fire(winL, type, ev);
  }
}
