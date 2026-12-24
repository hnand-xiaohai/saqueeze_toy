// 《咔嚓捏捏铺》60 FPS 高锐度 2.5D 过程式脆壳 + 流心 + 软体物理引擎
// 零 WebGL/Three.js 开销，纯原生 Canvas 2D 高清矢量描边 + 硬投影 + 光泽流心 + 碎壳飞溅 + 托盘二次碾碎。
// 所有 32 款玩具均由统一高精度视觉与物理参数驱动，千元机与 iPhone 均稳锁 60 FPS。

const TOY_VISUALS = {
  // ── 脆皮捏捏（19 款）──
  peach:       { shape: 'peach',  shell: '#fff5f7', shell2: '#ffd0de', core: '#ff8fab', jam: '#ff4d7d', rim: '#7c3f4f', label: '爆浆白桃',   sub: 'PEACH',     hasJam: true,  clear: 0.35 },
  pineapple:   { shape: 'bun',    shell: '#f5b856', shell2: '#d98829', core: '#ffdf9e', jam: '#f09c2b', rim: '#6e4219', label: '酥皮菠萝包', sub: 'CRISPY BUN', hasJam: false, lattice: true },
  sweetpotato: { shape: 'oval',   shell: '#9e4b66', shell2: '#6e2d44', core: '#f7b733', jam: '#e87e04', rim: '#4f1e30', label: '流心烤红薯', sub: 'SWEET POTATO', hasJam: true },
  crisp:       { shape: 'round',  shell: '#fffaf2', shell2: '#f2e3d0', core: '#ff9ebb', jam: '#ff7096', rim: '#6b483d', label: '经典脆皮',   sub: 'CRISPY',    hasJam: false },
  burger:      { shape: 'bun',    shell: '#ebb060', shell2: '#c98232', core: '#8d5524', jam: '#e63946', rim: '#5c3416', label: '多汁汉堡',   sub: 'BURGER',    hasJam: true },
  donut:       { shape: 'donut',  shell: '#ff9ebc', shell2: '#f06c96', core: '#f5cb8c', jam: '#ff4d7d', rim: '#6e3244', label: '糖霜甜甜圈', sub: 'DONUT',     hasJam: false, sprinkles: true },
  berry:       { shape: 'peach',  shell: '#ff6b81', shell2: '#d63447', core: '#ffb3c1', jam: '#e63946', rim: '#661a24', label: '冰脆草莓',   sub: 'BERRY',     hasJam: true },
  layer:       { shape: 'round',  shell: '#e0f2ff', shell2: '#b3dcff', core: '#c7b8ff', jam: '#8e7aff', rim: '#3f5175', label: '多层脆皮',   sub: '3-LAYER',   hasJam: false, thick: 1.35 },
  fries:       { shape: 'pill',   shell: '#ffd166', shell2: '#e5a428', core: '#fff3c4', jam: '#e63946', rim: '#6e4c14', label: '金黄薯条',   sub: 'FRIES',     hasJam: true },
  bread:       { shape: 'bun',    shell: '#e8b578', shell2: '#c48646', core: '#fff4dc', jam: '#f5c26b', rim: '#63401f', label: '脆皮吐司',   sub: 'BREAD',     hasJam: false },
  melon:       { shape: 'round',  shell: '#76c893', shell2: '#40916c', core: '#ff6b7a', jam: '#e63946', rim: '#26593e', label: '冰镇西瓜',   sub: 'MELON',     hasJam: true },
  carrot:      { shape: 'oval',   shell: '#ff924c', shell2: '#e0641f', core: '#ffb870', jam: '#ff7733', rim: '#6e3010', label: '脆脆胡萝卜', sub: 'CARROT',    hasJam: false },
  hotdog:      { shape: 'oval',   shell: '#f2bd79', shell2: '#cc8943', core: '#d9534f', jam: '#ffd166', rim: '#5e3418', label: '脆皮热狗',   sub: 'HOTDOG',    hasJam: true },
  ice:         { shape: 'pill',   shell: '#6b3e26', shell2: '#472514', core: '#fff3dc', jam: '#ff9ebb', rim: '#381b0c', label: '脆皮雪糕',   sub: 'ICE BAR',   hasJam: false },
  egg:         { shape: 'round',  shell: '#d8efe4', shell2: '#aed6c4', core: '#fffdf7', jam: '#ff9500', rim: '#3e6656', label: '流心咸鸭蛋', sub: 'SALTED EGG', hasJam: true },
  apple:       { shape: 'round',  shell: '#ff758f', shell2: '#d94862', core: '#fff5d6', jam: '#ffb703', rim: '#69212f', label: '脆皮苹果片', sub: 'APPLE',     hasJam: false },
  mango:       { shape: 'oval',   shell: '#ffd166', shell2: '#f4a226', core: '#ffbe0b', jam: '#ff8800', rim: '#73440a', label: '芒果爆浆',   sub: 'MANGO',     hasJam: true, thick: 1.25 },
  choco:       { shape: 'round',  shell: '#5c341f', shell2: '#3b1e10', core: '#9c6644', jam: '#2e1508', rim: '#241006', label: '黑巧脆球',   sub: 'CHOCO',     hasJam: true },
  citrus:      { shape: 'round',  shell: '#ffae42', shell2: '#e88317', core: '#ffe599', jam: '#ff9f1c', rim: '#6e3c09', label: '柑橘脆片',   sub: 'CITRUS',    hasJam: true },

  // ── 球皮捏捏（5 款）──
  malt:        { shape: 'round',  shell: '#fff3d6', shell2: '#f5d487', core: '#ffdf91', jam: '#f5b73b', rim: '#75531c', label: '麦芽糖球',   sub: 'MALT',      mode: 'soft' },
  bead:        { shape: 'round',  shell: '#ffd6e5', shell2: '#ffacc7', core: '#ff8fab', jam: '#ff5c8a', rim: '#73354a', label: '沙沙粉珠',   sub: 'PINK BEAD', mode: 'bead', beadCols: ['#ff7aa2', '#ffb3c6', '#fff0f5', '#ff4d7d'] },
  brick:       { shape: 'round',  shell: '#e3f2fd', shell2: '#bbdefb', core: '#90caf9', jam: '#42a5f5', rim: '#355473', label: '颗粒积木',   sub: 'BRICKS',    mode: 'bead', beadCols: ['#ff6b6b', '#ffd166', '#4ecdc4', '#5c7cfa'] },
  pearl:       { shape: 'round',  shell: '#d8f3ff', shell2: '#a2d9ff', core: '#72c2ff', jam: '#3898ff', rim: '#2d5678', label: '海洋蓝珠',   sub: 'PEARL',     mode: 'bead', beadCols: ['#4ea8de', '#90e0ef', '#caf0f8', '#0077b6'] },
  butter:      { shape: 'pill',   shell: '#fff3b0', shell2: '#f7dc6f', core: '#ffe680', jam: '#f4c430', rim: '#6e5818', label: '丝滑黄油条', sub: 'BUTTER',    mode: 'soft' },

  // ── 气泡捏捏（4 款）──
  fizz:        { shape: 'pouch',  shell: '#f7f7a8', shell2: '#e8df6b', core: '#fff9c4', jam: '#ffd166', rim: '#69621e', label: '柠檬气泡袋', sub: 'LEMON FIZZ',  mode: 'fizz' },
  fizzO:       { shape: 'pouch',  shell: '#ffd08a', shell2: '#f5a642', core: '#ffe4b5', jam: '#ff8c24', rim: '#734514', label: '橘子气泡水', sub: 'ORANGE FIZZ', mode: 'fizz' },
  fizzC:       { shape: 'pouch',  shell: '#b07b5c', shell2: '#7a4b32', core: '#c99372', jam: '#5c2e14', rim: '#3d1e0d', label: '冰可乐气泡', sub: 'COLA FIZZ',   mode: 'fizz' },
  fizzL:       { shape: 'pouch',  shell: '#ffe5ec', shell2: '#ffc2d1', core: '#fff5f7', jam: '#ff8fab', rim: '#753f4d', label: '荔枝苏打袋', sub: 'LYCHEE FIZZ', mode: 'fizz' },

  // ── 趣味软泥（4 款）──
  slime:       { shape: 'blob',   shell: '#a8f0dc', shell2: '#6bd9bc', core: '#86e3d2', jam: '#3fc7a8', rim: '#246656', label: '云朵史莱姆', sub: 'SLIME',      mode: 'fluid' },
  cake:        { shape: 'bun',    shell: '#fff5f8', shell2: '#ffd6e2', core: '#ff9ebb', jam: '#ff4d7d', rim: '#6e3748', label: '草莓奶油蛋糕', sub: 'CAKE',      mode: 'soft', face: true },
  cat:         { shape: 'round',  shell: '#fff6e8', shell2: '#f5dfc0', core: '#ffd8a8', jam: '#f59f00', rim: '#6b4c30', label: '奶油小猫',   sub: 'CREAM CAT',  mode: 'soft', face: true },
  soap:        { shape: 'round',  shell: '#d8f3dc', shell2: '#95d5b2', core: '#b7e4c7', jam: '#52b788', rim: '#2b5940', label: '清脆肥皂球', sub: 'SOAP BALL',  mode: 'soap' },

  // ── DIY 定制 ──
  diy:         { shape: 'peach',  shell: '#fffaf5', shell2: '#f2e4d8', core: '#ff96b2', jam: '#ff5c8a', rim: '#6e434d', label: '手作定制',   sub: 'HANDMADE',   hasJam: true },
};

const TRAY_STYLES = {
  ceramic:  { base: '#fffdf9', rim: '#e0cfc0', inner: '#f7efe6', shadow: 'rgba(72,42,24,0.18)', accent: '#d9b99b' },
  wood:     { base: '#c79260', rim: '#8f5d32', inner: '#b37d4b', shadow: 'rgba(58,32,14,0.25)', accent: '#754822' },
  silicone: { base: '#f0e2f7', rim: '#c8b0d6', inner: '#e5d4f0', shadow: 'rgba(78,52,96,0.16)', accent: '#b79cc7' },
};

function roundRectPath(g, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export function createSquish2DEngine(audio) {
  const PRO = {
    tempMode: 'chilled',
    tempC: -4,
    trayKind: 'ceramic',
    crackPct: 0,
    kneadProgress: 0,
    paused: false,
    dipAnim: 0,
    diy: {
      shape: 'peach', coreStyle: 'burst', coreColor: '#ff96b2',
      waxColor: '#fffaf5', waxLayers: 2, waxClear: 0.35, topping: 'sprinkles',
    },
  };

  let toyId = 'peach';
  let tool = 'poke';
  let vis = TOY_VISUALS.peach;
  let playing = false;

  // 舞台中心与半径（由外部布局动态设置，确保与 2D UI 完美居中且零遮挡）
  let cx = 200, cy = 400, stageR = 128;

  // 软体弹性形变状态（弹簧阻尼，极速 60fps）
  let squashX = 1, squashY = 1, vSqX = 0, vSqY = 0;
  let offsetX = 0, offsetY = 0, vOffX = 0, vOffY = 0;
  let pressing = false;
  let pressX = 0, pressY = 0;
  let lastDragX = 0, lastDragY = 0;
  let pressTime = 0;

  // 脆壳多边形碎片（Voronoi 网格扇片）
  let shards = [];
  // 掉落到托盘的碎渣 & 撒料粒子
  let crumbs = [];
  // 流心扩散团（爆浆效果）
  let jamBlobs = [];
  // 珠子 / 气泡 / 肥皂球粒子
  let subItems = [];
  let toppings = [];

  const progressListeners = new Set();
  const tactileListeners = new Set();
  const emitProgress = p => { for (const f of progressListeners) try { f(p); } catch {} };
  const emitTactile = p => { for (const f of tactileListeners) try { f(p); } catch {} };

  function seedRand(seed) {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  }

  function isWaxToy() {
    return !vis.mode || vis.mode === 'wax';
  }

  function buildToyGeometry() {
    shards = [];
    crumbs = [];
    jamBlobs = [];
    subItems = [];
    toppings = [];
    PRO.crackPct = 0;
    PRO.kneadProgress = 0;
    squashX = squashY = 1;
    vSqX = vSqY = offsetX = offsetY = vOffX = vOffY = 0;

    const rnd = seedRand(toyId.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 13));

    if (isWaxToy()) {
      // 生成 28 块带清晰几何边缘的多边形脆壳片（3 圈同心多边形，无缝覆盖主体）
      const rings = [
        { r0: 0,    r1: 0.36, n: 6 },
        { r0: 0.36, r1: 0.72, n: 10 },
        { r0: 0.72, r1: 1.02, n: 12 },
      ];
      let id = 0;
      for (const ring of rings) {
        const aOff = rnd() * Math.PI * 2;
        for (let i = 0; i < ring.n; i++) {
          const a0 = aOff + (i / ring.n) * Math.PI * 2;
          const a1 = aOff + ((i + 1) / ring.n) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const rm = (ring.r0 + ring.r1) * 0.5;
          const jitter = () => (rnd() - 0.5) * 0.06;
          const pts = ring.r0 === 0
            ? [
                [0, 0],
                [Math.cos(a0) * ring.r1 + jitter(), Math.sin(a0) * ring.r1 + jitter()],
                [Math.cos(am) * (ring.r1 + 0.03), Math.sin(am) * (ring.r1 + 0.03)],
                [Math.cos(a1) * ring.r1 + jitter(), Math.sin(a1) * ring.r1 + jitter()],
              ]
            : [
                [Math.cos(a0) * ring.r0, Math.sin(a0) * ring.r0],
                [Math.cos(a0) * ring.r1 + jitter(), Math.sin(a0) * ring.r1 + jitter()],
                [Math.cos(am) * (ring.r1 + 0.025), Math.sin(am) * (ring.r1 + 0.025)],
                [Math.cos(a1) * ring.r1 + jitter(), Math.sin(a1) * ring.r1 + jitter()],
                [Math.cos(a1) * ring.r0, Math.sin(a1) * ring.r0],
              ];
          shards.push({
            id: id++,
            nx: Math.cos(am) * rm,
            ny: Math.sin(am) * rm,
            pts,
            state: 0, // 0=完好 1=起裂 2=脱落落盘 3=二次碾碎消失
            hp: (vis.thick || 1) * (PRO.diy && toyId === 'diy' ? (0.7 + PRO.diy.waxLayers * 0.35) : 1),
            dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, vrot: 0, scale: 1,
          });
        }
      }
      // 表面撒料（糖珠/坚果/金箔）
      const topType = toyId === 'diy' ? PRO.diy.topping : (vis.sprinkles ? 'sprinkles' : 'none');
      if (topType && topType !== 'none') {
        const cols = topType === 'gold'
          ? ['#ffd700', '#ffea70', '#d4af37']
          : topType === 'nuts'
            ? ['#b0723b', '#8c5323', '#d49b5e']
            : ['#ff6b81', '#ffd166', '#4ecdc4', '#a78bfa', '#60a5fa'];
        for (let i = 0; i < 24; i++) {
          const a = rnd() * Math.PI * 2;
          const r = Math.sqrt(rnd()) * 0.78;
          toppings.push({
            nx: Math.cos(a) * r,
            ny: Math.sin(a) * r,
            rot: rnd() * Math.PI,
            col: cols[i % cols.length],
            kind: topType,
            attached: true,
            vx: 0, vy: 0,
          });
        }
      }
    } else if (vis.mode === 'bead') {
      const cols = vis.beadCols || ['#ff7aa2', '#ffb3c6', '#fff0f5'];
      for (let i = 0; i < 34; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.72;
        subItems.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, r: 0.11 + rnd() * 0.04, col: cols[i % cols.length], isBrick: toyId === 'brick' });
      }
    } else if (vis.mode === 'fizz') {
      for (let i = 0; i < 26; i++) {
        subItems.push({ x: (rnd() - 0.5) * 1.3, y: (rnd() - 0.5) * 1.2, vy: -0.25 - rnd() * 0.35, r: 0.04 + rnd() * 0.06, popped: false });
      }
    } else if (vis.mode === 'soap') {
      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          subItems.push({ x: col * 0.44, y: row * 0.44, r: 0.2, crushed: false, hp: 1 });
        }
      }
    }

    emitProgress({ toy: toyId, isWax: isWaxToy(), pct: 0, complete: false, tempMode: PRO.tempMode });
  }

  function syncDiyVisual() {
    const d = PRO.diy;
    TOY_VISUALS.diy = {
      shape: d.shape === 'peach' ? 'peach' : 'round',
      shell: d.waxColor || '#fffaf5',
      shell2: d.waxColor || '#f2e4d8',
      core: d.coreColor || '#ff96b2',
      jam: d.coreColor || '#ff5c8a',
      rim: '#5c3428',
      label: `${d.waxLayers || 2}层定制脆皮`,
      sub: 'HANDMADE',
      hasJam: d.coreStyle === 'burst',
      clear: d.waxClear || 0.3,
      thick: 0.7 + (d.waxLayers || 2) * 0.3,
    };
  }

  function loadToy(id) {
    toyId = TOY_VISUALS[id] ? id : 'peach';
    if (toyId === 'diy') syncDiyVisual();
    vis = TOY_VISUALS[toyId];
    buildToyGeometry();
  }

  function setTempMode(mode) {
    PRO.tempMode = mode;
    PRO.tempC = mode === 'chilled' ? -4 : mode === 'warm' ? 36 : 22;
    audio.setTempMode(mode);
    if (mode === 'chilled') audio.chill();
  }

  function setTray(kind) {
    PRO.trayKind = TRAY_STYLES[kind] ? kind : 'ceramic';
  }

  function spawnCrumbs(wx, wy, count, color) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 140;
      crumbs.push({
        x: wx, y: wy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 2.5 + Math.random() * 4,
        col: color,
        rot: Math.random() * Math.PI * 2,
        life: 1.0,
      });
    }
    if (crumbs.length > 90) crumbs.splice(0, crumbs.length - 90);
  }

  function updateWaxProgress() {
    let broken = 0;
    for (const s of shards) if (s.state >= 1) broken++;
    const pct = shards.length ? Math.round((broken / shards.length) * 100) : 0;
    if (pct !== PRO.crackPct) {
      PRO.crackPct = pct;
      const complete = pct >= 96;
      if (complete) audio.celebrate();
      emitProgress({ toy: toyId, isWax: true, pct, complete, tempMode: PRO.tempMode });
    }
  }

  function hitTestAndInteract(px, py, isDrag = false) {
    const nx = (px - cx) / stageR;
    const ny = (py - cy) / stageR;
    const dist = Math.hypot(nx, ny);

    // 1. 点击/划过托盘上已经掉落的碎片 -> 二次碾碎成细蜡渣！
    if (isWaxToy()) {
      for (const s of shards) {
        if (s.state === 2) {
          const sx = cx + s.nx * stageR + s.dx;
          const sy = cy + s.ny * stageR + s.dy;
          if (Math.hypot(px - sx, py - sy) < stageR * 0.24) {
            s.state = 3;
            spawnCrumbs(sx, sy, 8, vis.shell);
            audio.crush();
            emitTactile({ kind: 'crush', x: sx, y: sy, tempMode: PRO.tempMode });
            return;
          }
        }
      }
    }

    if (dist > 1.18) return;

    // 软体按压弹性形变脉冲
    const power = tool === 'palm' ? 0.22 : tool === 'pinch' ? 0.16 : 0.11;
    vSqX += power * (isDrag ? 1.4 : 4.2);
    vSqY -= power * (isDrag ? 1.4 : 4.2);
    vOffX += nx * 18;
    vOffY += ny * 18;

    const coldBoost = PRO.tempMode === 'chilled' ? 1.45 : PRO.tempMode === 'warm' ? 0.72 : 1.0;

    if (isWaxToy()) {
      const hitRadius = tool === 'palm' ? 0.75 : tool === 'peel' ? 0.48 : tool === 'pinch' ? 0.42 : 0.34;
      let crackedAny = false;
      let detachedAny = false;

      for (const s of shards) {
        if (s.state >= 2) continue;
        const d = Math.hypot(s.nx - nx, s.ny - ny);
        if (d > hitRadius) continue;

        if (tool === 'peel' && s.state >= 0) {
          // 剥壳工具：沿裂缝直接整片掀下弹飞到托盘！
          s.state = 2;
          const ang = Math.atan2(s.ny, s.nx) + (Math.random() - 0.5) * 0.5;
          const spd = (120 + Math.random() * 110) * coldBoost;
          s.vx = Math.cos(ang) * spd;
          s.vy = Math.sin(ang) * spd - 50;
          s.vrot = (Math.random() - 0.5) * 10;
          detachedAny = true;
        } else {
          s.hp -= (tool === 'palm' ? 0.85 : 0.65) * coldBoost * (isDrag ? 0.45 : 1.0);
          if (s.hp <= 0.4 && s.state === 0) {
            s.state = 1;
            crackedAny = true;
          }
          if (s.hp <= 0 && s.state === 1) {
            s.state = 2;
            const ang = Math.atan2(s.ny - ny, s.nx - nx);
            const spd = (110 + Math.random() * 130) * coldBoost;
            s.vx = Math.cos(ang) * spd;
            s.vy = Math.sin(ang) * spd - 40;
            s.vrot = (Math.random() - 0.5) * 12;
            detachedAny = true;
          }
        }
      }

      // 爆浆流心溢出
      if ((crackedAny || detachedAny || isDrag) && vis.hasJam && jamBlobs.length < 22) {
        jamBlobs.push({
          nx: nx * 0.75 + (Math.random() - 0.5) * 0.16,
          ny: ny * 0.75 + (Math.random() - 0.5) * 0.16,
          r: 0.10 + Math.random() * 0.14,
          targetR: 0.18 + Math.random() * 0.22,
        });
      }

      if (detachedAny) {
        spawnCrumbs(px, py, 6, vis.shell);
        if (tool === 'peel') audio.peel(); else audio.crack(true);
        emitTactile({ kind: tool === 'peel' ? 'peel' : 'crack', x: px, y: py, tempMode: PRO.tempMode });
        updateWaxProgress();
      } else if (crackedAny) {
        spawnCrumbs(px, py, 3, vis.shell);
        audio.crack(false);
        emitTactile({ kind: 'crack', x: px, y: py, tempMode: PRO.tempMode });
        updateWaxProgress();
      } else if (isDrag && vis.hasJam) {
        // 拖动推开流心
        for (const jb of jamBlobs) {
          const d = Math.hypot(jb.nx - nx, jb.ny - ny);
          if (d < 0.45) {
            jb.nx += (nx - jb.nx) * 0.08;
            jb.ny += (ny - jb.ny) * 0.08;
            jb.targetR = Math.min(0.42, jb.targetR + 0.008);
          }
        }
        audio.squish('squish');
      }
    } else {
      // 非脆壳玩具：珠子、气泡、肥皂球、软泥、史莱姆
      if (vis.mode === 'bead') {
        for (const b of subItems) {
          const dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy) || 0.01;
          if (d < 0.55) {
            b.vx += (dx / d) * 1.8;
            b.vy += (dy / d) * 1.8;
          }
        }
      } else if (vis.mode === 'soap') {
        for (const s of subItems) {
          if (!s.crushed && Math.hypot(s.x - nx, s.y - ny) < 0.34) {
            s.hp -= isDrag ? 0.25 : 0.65;
            if (s.hp <= 0) {
              s.crushed = true;
              spawnCrumbs(cx + s.x * stageR, cy + s.y * stageR, 10, vis.shell);
              audio.crush();
              emitTactile({ kind: 'crush', x: cx + s.x * stageR, y: cy + s.y * stageR, tempMode: PRO.tempMode });
            }
          }
        }
      } else if (vis.mode === 'fizz') {
        for (const b of subItems) {
          if (Math.hypot(b.x - nx, b.y - ny) < 0.42) {
            b.vy -= 0.6;
          }
        }
      }

      audio.squish(vis.mode || 'squish');
      const gain = isDrag ? 2.4 : 7.5;
      PRO.kneadProgress = Math.min(100, PRO.kneadProgress + gain);
      const pct = Math.round(PRO.kneadProgress);
      emitProgress({ toy: toyId, isWax: false, pct, complete: pct >= 100, tempMode: PRO.tempMode });
      if (!isDrag) emitTactile({ kind: 'crack', x: px, y: py, tempMode: PRO.tempMode });
    }
  }

  function step(dt) {
    if (!playing || PRO.paused) return;

    // 弹簧阻尼恢复（与帧率无关，极速 Q 弹）
    const k = PRO.tempMode === 'warm' ? 75 : 135;
    const damp = PRO.tempMode === 'warm' ? 14 : 11;
    vSqX += ((1 - squashX) * k - vSqX * damp) * dt;
    vSqY += ((1 - squashY) * k - vSqY * damp) * dt;
    squashX = Math.max(0.76, Math.min(1.26, squashX + vSqX * dt));
    squashY = Math.max(0.76, Math.min(1.26, squashY + vSqY * dt));

    vOffX += (-offsetX * 120 - vOffX * 14) * dt;
    vOffY += (-offsetY * 120 - vOffY * 14) * dt;
    offsetX += vOffX * dt;
    offsetY += vOffY * dt;

    if (PRO.dipAnim > 0) PRO.dipAnim = Math.max(0, PRO.dipAnim - dt * 1.6);

    // 脱落蜡片惯性飞落到托盘
    const trayMax = stageR * 1.32;
    for (const s of shards) {
      if (s.state === 2) {
        s.dx += s.vx * dt;
        s.dy += s.vy * dt;
        s.vx *= Math.exp(-4.5 * dt);
        s.vy *= Math.exp(-4.5 * dt);
        s.rot += s.vrot * dt;
        s.vrot *= Math.exp(-5 * dt);
        const rx = s.nx * stageR + s.dx, ry = s.ny * stageR + s.dy;
        const rd = Math.hypot(rx, ry);
        if (rd > trayMax) {
          const pull = trayMax / rd;
          s.dx = rx * pull - s.nx * stageR;
          s.dy = ry * pull - s.ny * stageR;
          s.vx *= -0.35; s.vy *= -0.35;
        }
      }
    }

    // 细蜡渣动画
    for (let i = crumbs.length - 1; i >= 0; i--) {
      const c = crumbs[i];
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.vx *= Math.exp(-5 * dt); c.vy *= Math.exp(-5 * dt);
      c.life -= dt * 0.55;
      if (c.life <= 0) crumbs.splice(i, 1);
    }

    // 流心缓慢扩张
    for (const jb of jamBlobs) {
      jb.r += (jb.targetR - jb.r) * Math.min(1, dt * 8);
    }

    // 珠子/气泡更新
    if (vis.mode === 'bead') {
      for (const b of subItems) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.vx *= Math.exp(-5 * dt); b.vy *= Math.exp(-5 * dt);
        const d = Math.hypot(b.x, b.y);
        if (d > 0.78) { b.x *= 0.78 / d; b.y *= 0.78 / d; b.vx *= -0.4; b.vy *= -0.4; }
      }
    } else if (vis.mode === 'fizz') {
      for (const b of subItems) {
        b.y += b.vy * dt;
        if (b.y < -0.78) { b.y = 0.78; b.vy = -0.25 - Math.random() * 0.35; }
      }
    }
  }

  function traceBodyPath(g, r) {
    if (vis.shape === 'peach') {
      g.beginPath();
      g.moveTo(0, -r * 1.02);
      g.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.12, r * 0.28, 0, r * 0.96);
      g.bezierCurveTo(-r * 1.12, r * 0.28, -r * 0.95, -r * 0.95, 0, -r * 1.02);
      g.closePath();
    } else if (vis.shape === 'oval') {
      g.beginPath();
      g.ellipse(0, 0, r * 1.08, r * 0.78, -0.18, 0, Math.PI * 2);
    } else if (vis.shape === 'pill') {
      g.beginPath();
      g.roundRect(-r * 0.72, -r * 0.95, r * 1.44, r * 1.9, r * 0.55);
    } else if (vis.shape === 'pouch') {
      g.beginPath();
      g.roundRect(-r * 0.92, -r * 0.96, r * 1.84, r * 1.92, r * 0.28);
    } else if (vis.shape === 'bun') {
      g.beginPath();
      g.ellipse(0, r * 0.04, r * 1.04, r * 0.88, 0, 0, Math.PI * 2);
    } else if (vis.shape === 'blob') {
      g.beginPath();
      const t = Date.now() * 0.002;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rr = r * (0.92 + Math.sin(a * 3 + t) * 0.05 + Math.cos(a * 2 - t) * 0.04);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
    } else {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
    }
  }

  function render(g, W, H, centerX, centerY, radius) {
    cx = centerX; cy = centerY; stageR = radius;
    const tray = TRAY_STYLES[PRO.trayKind] || TRAY_STYLES.ceramic;

    // 1. 精致 2.5D 托盘（带清晰描边与立体厚底，绝不模糊发虚）
    const trayR = stageR * 1.44;
    g.save();
    g.translate(cx, cy + stageR * 0.08);
    g.beginPath(); g.ellipse(0, 12, trayR, trayR * 0.82, 0, 0, Math.PI * 2);
    g.fillStyle = tray.shadow; g.fill();

    g.beginPath(); g.ellipse(0, 0, trayR, trayR * 0.82, 0, 0, Math.PI * 2);
    g.fillStyle = tray.base; g.fill();
    g.strokeStyle = tray.rim; g.lineWidth = 3.5; g.stroke();

    g.beginPath(); g.ellipse(0, 2, trayR * 0.86, trayR * 0.69, 0, 0, Math.PI * 2);
    g.fillStyle = tray.inner; g.fill();
    g.strokeStyle = tray.accent; g.lineWidth = 1.5; g.stroke();
    g.restore();

    // 2. 托盘上已脱落的脆壳碎片（位于主体下方/周围，点击可二次碾碎）
    for (const s of shards) {
      if (s.state !== 2) continue;
      g.save();
      g.translate(cx + s.nx * stageR + s.dx, cy + s.ny * stageR + s.dy);
      g.rotate(s.rot);
      g.beginPath();
      s.pts.forEach((p, idx) => {
        const lx = (p[0] - s.nx) * stageR;
        const ly = (p[1] - s.ny) * stageR;
        if (idx === 0) g.moveTo(lx, ly); else g.lineTo(lx, ly);
      });
      g.closePath();
      g.fillStyle = 'rgba(60,34,20,0.16)';
      g.save(); g.translate(2, 4); g.fill(); g.restore();
      g.fillStyle = vis.shell;
      g.fill();
      g.strokeStyle = vis.rim;
      g.lineWidth = 2.0;
      g.stroke();
      g.restore();
    }

    // 3. 捏捏主体（带软体 Q 弹形变 + 清晰深色插画描边 + 爆浆光泽流心）
    const dipS = PRO.dipAnim > 0 ? (1 + Math.sin(PRO.dipAnim * Math.PI) * 0.08) : 1;
    g.save();
    g.translate(cx + offsetX * 0.45, cy + offsetY * 0.45);
    g.scale(squashX * dipS, squashY * dipS);

    // 主体底部接触投影
    g.save();
    g.translate(0, 10);
    traceBodyPath(g, stageR);
    g.fillStyle = 'rgba(56,30,18,0.18)';
    g.fill();
    g.restore();

    // 内芯软泥底色（带立体渐变）
    traceBodyPath(g, stageR);
    const coreGr = g.createRadialGradient(-stageR * 0.28, -stageR * 0.32, stageR * 0.1, 0, 0, stageR * 1.1);
    coreGr.addColorStop(0, '#ffffff');
    coreGr.addColorStop(0.22, vis.core);
    coreGr.addColorStop(1, vis.shell2);
    g.fillStyle = coreGr;
    g.fill();

    // 裁剪主体内部细节（流心 / 珠子 / 气泡 / 肥皂球 / 表情）
    g.save();
    traceBodyPath(g, stageR);
    g.clip();

    // 爆浆流心团（带高光点，挤压时真实流动）
    if (jamBlobs.length) {
      for (const jb of jamBlobs) {
        const jx = jb.nx * stageR, jy = jb.ny * stageR, jr = jb.r * stageR;
        g.beginPath(); g.arc(jx, jy, jr, 0, Math.PI * 2);
        g.fillStyle = vis.jam; g.fill();
        g.beginPath(); g.arc(jx - jr * 0.28, jy - jr * 0.28, jr * 0.26, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      }
    }

    // 珠子 / 积木颗粒
    if (vis.mode === 'bead') {
      for (const b of subItems) {
        const bx = b.x * stageR, by = b.y * stageR, br = b.r * stageR;
        g.fillStyle = b.col;
        g.strokeStyle = vis.rim;
        g.lineWidth = 1.6;
        g.beginPath();
        if (b.isBrick) g.roundRect(bx - br, by - br * 0.75, br * 2, br * 1.5, 4);
        else g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill(); g.stroke();
        g.beginPath(); g.arc(bx - br * 0.25, by - br * 0.25, br * 0.24, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
      }
    } else if (vis.mode === 'fizz') {
      for (const b of subItems) {
        g.beginPath(); g.arc(b.x * stageR, b.y * stageR, b.r * stageR, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.4; g.stroke();
      }
    } else if (vis.mode === 'soap') {
      for (const s of subItems) {
        if (s.crushed) continue;
        const sx = s.x * stageR, sy = s.y * stageR, sr = s.r * stageR;
        g.beginPath(); g.roundRect(sx - sr, sy - sr, sr * 2, sr * 2, sr * 0.45);
        g.fillStyle = vis.shell; g.fill();
        g.strokeStyle = vis.rim; g.lineWidth = 2.2; g.stroke();
        g.beginPath(); g.arc(sx - sr * 0.3, sy - sr * 0.3, sr * 0.24, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill();
      }
    }

    // 4. 完好 & 起裂状态的 2.5D 脆蜡壳（带清晰描边与立体裂缝！）
    if (isWaxToy()) {
      for (const s of shards) {
        if (s.state >= 2) continue;
        g.save();
        if (s.state === 1) {
          // 起裂片微微错位翘起，露出底下流心/软泥缝隙！
          g.translate(s.nx * 5, s.ny * 5);
        }
        g.beginPath();
        s.pts.forEach((p, idx) => {
          const px = p[0] * stageR, py = p[1] * stageR;
          if (idx === 0) g.moveTo(px, py); else g.lineTo(px, py);
        });
        g.closePath();

        g.fillStyle = s.state === 1 ? vis.shell2 : vis.shell;
        g.globalAlpha = vis.clear ? Math.max(0.76, 1 - vis.clear * 0.35) : 0.96;
        g.fill();
        g.globalAlpha = 1;

        if (s.state === 1) {
          // 清晰锐利的深色裂缝描边
          g.strokeStyle = vis.rim;
          g.lineWidth = 2.4;
          g.stroke();
        } else {
          // 完好脆壳仅留极淡微光纹理，保持整体浑然一体
          g.strokeStyle = 'rgba(255,255,255,0.18)';
          g.lineWidth = 0.8;
          g.stroke();
        }
        g.restore();
      }

      // 菠萝包特色金黄菱格酥皮纹
      if (vis.lattice) {
        g.strokeStyle = 'rgba(138,76,18,0.34)';
        g.lineWidth = 3;
        for (let k = -3; k <= 3; k++) {
          g.beginPath(); g.moveTo(-stageR, k * stageR * 0.32 - stageR * 0.5); g.lineTo(stageR, k * stageR * 0.32 + stageR * 0.5); g.stroke();
          g.beginPath(); g.moveTo(-stageR, k * stageR * 0.32 + stageR * 0.5); g.lineTo(stageR, k * stageR * 0.32 - stageR * 0.5); g.stroke();
        }
      }

      // 表面撒料
      for (const tp of toppings) {
        g.save();
        g.translate(tp.nx * stageR, tp.ny * stageR);
        g.rotate(tp.rot);
        g.fillStyle = tp.col;
        if (tp.kind === 'sprinkles') {
          roundRectPath(g, -5, -2, 10, 4, 2); g.fill();
        } else {
          g.fillRect(-4, -3, 8, 6);
        }
        g.restore();
      }
    }

    // 甜甜圈中间孔
    if (vis.shape === 'donut') {
      g.beginPath(); g.arc(0, 0, stageR * 0.3, 0, Math.PI * 2);
      g.fillStyle = tray.inner; g.fill();
      g.strokeStyle = vis.rim; g.lineWidth = 3; g.stroke();
    }

    // 软泥可爱表情（按下时变成 > < 眯眼！）
    if (vis.face) {
      g.strokeStyle = vis.rim; g.fillStyle = vis.rim; g.lineWidth = 3.2; g.lineCap = 'round';
      if (pressing) {
        g.beginPath(); g.moveTo(-30, -10); g.lineTo(-18, -4); g.lineTo(-30, 2); g.stroke();
        g.beginPath(); g.moveTo(30, -10); g.lineTo(18, -4); g.lineTo(30, 2); g.stroke();
      } else {
        g.beginPath(); g.arc(-24, -4, 5, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(24, -4, 5, 0, Math.PI * 2); g.fill();
      }
      g.beginPath(); g.arc(0, 6, 8, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }

    // 顶部大号奶油镜面高光月牙（让物品极其通透锐利！）
    g.beginPath();
    g.ellipse(-stageR * 0.32, -stageR * 0.38, stageR * 0.28, stageR * 0.13, -0.55, 0, Math.PI * 2);
    g.fillStyle = PRO.tempMode === 'chilled' ? 'rgba(230,248,255,0.72)' : 'rgba(255,255,255,0.58)';
    g.fill();

    g.beginPath();
    g.arc(-stageR * 0.56, -stageR * 0.16, stageR * 0.055, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.62)';
    g.fill();

    // 冰脆结霜微晶边缘（-4°C 清晰霜边）
    if (PRO.tempMode === 'chilled') {
      traceBodyPath(g, stageR * 0.96);
      g.strokeStyle = 'rgba(180,232,255,0.55)';
      g.lineWidth = 6;
      g.stroke();
    }

    g.restore(); // end clip

    // 主体清晰外描边（插画级锐利轮廓！）
    traceBodyPath(g, stageR);
    g.strokeStyle = vis.rim;
    g.lineWidth = 3.6;
    g.stroke();

    // 桃子顶部嫩绿小叶
    if (vis.shape === 'peach') {
      g.save();
      g.translate(stageR * 0.22, -stageR * 0.92);
      g.rotate(0.45);
      g.beginPath(); g.ellipse(0, 0, stageR * 0.24, stageR * 0.12, 0, 0, Math.PI * 2);
      g.fillStyle = '#6ec282'; g.fill();
      g.strokeStyle = '#336b43'; g.lineWidth = 2.6; g.stroke();
      g.restore();
    }

    // 手指按压时的可视化压痕高光圈
    if (pressing) {
      const lx = (pressX - cx) / (squashX * dipS);
      const ly = (pressY - cy) / (squashY * dipS);
      if (Math.hypot(lx, ly) < stageR * 1.05) {
        g.beginPath(); g.arc(lx, ly, tool === 'palm' ? 46 : 24, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.stroke();
      }
    }

    g.restore();

    // 5. 飞溅细蜡渣
    for (const c of crumbs) {
      g.save();
      g.globalAlpha = Math.max(0, c.life);
      g.translate(c.x, c.y);
      g.rotate(c.rot);
      g.fillStyle = c.col;
      g.strokeStyle = vis.rim;
      g.lineWidth = 1.2;
      roundRectPath(g, -c.r, -c.r * 0.7, c.r * 2, c.r * 1.4, 2);
      g.fill(); g.stroke();
      g.restore();
    }
  }

  return {
    PRO,
    get toyName() { return toyId; },
    get playing() { return playing; },
    get pressing() { return pressing; },
    loadToy,
    enterToyById(id, opts = {}) {
      if (opts.diyRecipe) Object.assign(PRO.diy, opts.diyRecipe);
      if (opts.trayKind) setTray(opts.trayKind);
      if (opts.tempMode) setTempMode(opts.tempMode);
      playing = true;
      PRO.paused = false;
      loadToy(id);
    },
    selectTool(t) { tool = t || 'poke'; },
    setTempMode,
    setTray,
    setPaused(flag) { PRO.paused = !!flag; },
    setDiyRecipe(recipe) {
      Object.assign(PRO.diy, recipe);
      syncDiyVisual();
      if (toyId === 'diy') loadToy('diy');
    },
    triggerDipAnim() {
      PRO.dipAnim = 1.0;
      audio.dip();
    },
    setQuality() {},
    setWorkshopPreview() {},
    setWorkbenchTheme() {},
    onProgress(fn) { progressListeners.add(fn); return () => progressListeners.delete(fn); },
    onTactile(fn) { tactileListeners.add(fn); return () => tactileListeners.delete(fn); },
    onPointerDown(x, y) {
      pressing = true;
      pressX = lastDragX = x;
      pressY = lastDragY = y;
      pressTime = Date.now();
      hitTestAndInteract(x, y, false);
    },
    onPointerMove(x, y) {
      if (!pressing) return;
      pressX = x; pressY = y;
      if (Math.hypot(x - lastDragX, y - lastDragY) > 12) {
        lastDragX = x; lastDragY = y;
        hitTestAndInteract(x, y, true);
      }
    },
    onPointerUp() {
      pressing = false;
    },
    step,
    render,
  };
}
