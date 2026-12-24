// 轻量级纯微信小游戏 ASMR 音频引擎（直接播放预制 MP3 片段 + 冷暖音高调制，零复杂节点兼容坑）
import SOUND_META from '../wx/sounds-meta.js';

export function createAudioEngine(wxPlatform) {
  let ctx = null;
  let muted = false;
  let tempPitch = 1.0;
  const buffers = {};
  const loading = {};

  function wake() {
    if (!ctx) {
      try { ctx = wxPlatform.createWebAudioContext(); } catch { return; }
    }
    if (ctx && ctx.state === 'suspended') {
      try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch {}
    }
    // 预热核心脆壳与揉捏音色
    preload('crack1');
    preload('crack2');
    preload('shatter');
    preload('squish');
  }

  function preload(name) {
    if (!ctx || buffers[name] || loading[name] || !SOUND_META[name]) return;
    loading[name] = true;
    wxPlatform.readFile(`sounds/${name}.mp3`).then(ab => {
      if (!ctx) return;
      ctx.decodeAudioData(ab, buf => {
        buffers[name] = buf;
      }, () => {});
    }).catch(() => {});
  }

  function playSlice(name, gainVal = 0.75, pitchMul = 1.0) {
    if (muted || !ctx) return;
    const buf = buffers[name];
    if (!buf) { preload(name); return; }
    const meta = SOUND_META[name];
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.6, Math.min(1.6, pitchMul * tempPitch * (0.94 + Math.random() * 0.12)));
      const g = ctx.createGain();
      g.gain.value = gainVal;
      src.connect(g);
      g.connect(ctx.destination);
      if (meta && meta.on && meta.on.length) {
        const hit = meta.on[(Math.random() * meta.on.length) | 0];
        const start = hit[0];
        const dur = Math.max(0.09, Math.min(0.42, (hit[1] - hit[0]) + 0.12));
        src.start(0, start, dur);
      } else {
        src.start(0, Math.random() * Math.max(0.1, buf.duration - 0.3), 0.25);
      }
    } catch {}
  }

  let lastSquishAt = 0;
  return {
    wake,
    setMuted(m) { muted = !!m; },
    get muted() { return muted; },
    setTempMode(mode) {
      tempPitch = mode === 'chilled' ? 1.16 : mode === 'warm' ? 0.86 : 1.0;
    },
    crack(strong = false) {
      playSlice(strong ? 'shatter' : (Math.random() < 0.5 ? 'crack1' : 'crack2'), strong ? 0.85 : 0.72, strong ? 1.05 : 1.0);
    },
    peel() {
      playSlice('shatter', 0.78, 0.94);
    },
    crush() {
      playSlice('crack2', 0.65, 1.22);
    },
    squish(kind = 'squish') {
      const now = Date.now();
      if (now - lastSquishAt < 180) return;
      lastSquishAt = now;
      const key = kind === 'fluid' ? 'slime' : kind === 'soap' ? 'soap' : kind === 'fizz' ? 'fizz' : kind === 'bead' ? 'pop' : 'squish';
      playSlice(key, 0.58, 1.0);
    },
    dip() {
      playSlice('slime', 0.68, 0.92);
    },
    chill() {
      playSlice('pop', 0.72, 1.28);
    },
    celebrate() {
      playSlice('pop', 0.8, 1.15);
      setTimeout(() => playSlice('crack1', 0.75, 1.25), 90);
    },
  };
}
