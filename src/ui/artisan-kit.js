// 《咔嚓捏捏铺》原创「治愈手作小店风」Canvas UI 套件
// 温暖燕麦奶油/原木手作色调、手绘遮阳棚、订单纸票、原创可爱小动物顾客头像、立体饼干按键与轻量 60fps 粒子。

export const ARTISAN_THEMES = {
  wood: {
    id: 'wood',
    name: '原木手作屋',
    bg: ['#fdf7ee', '#f6ead9', '#ecdac3'],
    awningA: '#e58662',
    awningB: '#fff9f2',
    ink: '#4d3326',
    sub: 'rgba(77,51,38,0.68)',
    accent: '#e26d5a',
    accentDark: '#b84b3a',
    accentLight: '#f59887',
    secondary: '#5aa882',
    secondaryDark: '#3f8362',
    soft: '#faece4',
    ticket: '#fffcf7',
    card: 'rgba(255,252,247,0.95)',
    cardBorder: '#ebd9c5',
    shadow: 'rgba(92,58,36,0.12)',
    gold: '#f0a52b',
    ice: '#3c8fe0',
    iceSoft: '#e5f2ff',
    warm: '#d96b27',
    warmSoft: '#ffefe2',
  },
  berry: {
    id: 'berry',
    name: '草莓奶油铺',
    bg: ['#fff6f8', '#fce7ee', '#f5dcf0'],
    awningA: '#ee7592',
    awningB: '#fffafb',
    ink: '#543343',
    sub: 'rgba(84,51,67,0.68)',
    accent: '#e8587d',
    accentDark: '#be385c',
    accentLight: '#ff8fae',
    secondary: '#5aa882',
    secondaryDark: '#3f8362',
    soft: '#ffebf1',
    ticket: '#fffcfd',
    card: 'rgba(255,253,254,0.95)',
    cardBorder: '#f4d7e0',
    shadow: 'rgba(130,68,94,0.12)',
    gold: '#f0a52b',
    ice: '#3c8fe0',
    iceSoft: '#e5f2ff',
    warm: '#d96b27',
    warmSoft: '#ffefe2',
  },
  matcha: {
    id: 'matcha',
    name: '抹茶冰菓室',
    bg: ['#f5fbf6', '#e4f4e8', '#d9eee9'],
    awningA: '#5ba881',
    awningB: '#fafffb',
    ink: '#2d473b',
    sub: 'rgba(45,71,59,0.68)',
    accent: '#469e74',
    accentDark: '#2e7a56',
    accentLight: '#76c9a0',
    secondary: '#e26d5a',
    secondaryDark: '#b84b3a',
    soft: '#e4f5ec',
    ticket: '#fcfffd',
    card: 'rgba(252,255,253,0.95)',
    cardBorder: '#cde5d6',
    shadow: 'rgba(46,96,74,0.11)',
    gold: '#f0a52b',
    ice: '#3588d8',
    iceSoft: '#e4f1ff',
    warm: '#d96b27',
    warmSoft: '#ffefe2',
  },
};

export function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

export function drawText(g, str, x, y, size, color, align = 'center', weight = '700') {
  g.font = `${weight} ${size}px -apple-system,"PingFang SC","HarmonyOS Sans SC",sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(str, x, y);
}

// 治愈手作卡片（无 CPU shadowBlur，双层暖影 + 纸感描边）
export function drawArtisanCard(g, x, y, w, h, r, theme, fill = null) {
  rrect(g, x, y + 3.5, w, h, r);
  g.fillStyle = theme.shadow;
  g.fill();

  rrect(g, x, y, w, h, r);
  g.fillStyle = fill || theme.card;
  g.fill();

  rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, r);
  g.strokeStyle = theme.cardBorder;
  g.lineWidth = 1.3;
  g.stroke();
}

// 手作小店条纹遮阳棚（原创标志性视觉符号）
export function drawAwning(g, x, y, w, h, theme) {
  const stripeW = 24;
  const count = Math.ceil(w / stripeW);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h + 10);
  g.clip();
  for (let i = 0; i < count; i++) {
    const sx = x + i * stripeW;
    const sw = Math.min(stripeW, x + w - sx);
    g.fillStyle = i % 2 === 0 ? theme.awningA : theme.awningB;
    g.fillRect(sx, y, sw, h);
    // 圆润波浪底边
    g.beginPath();
    g.arc(sx + sw / 2, y + h, sw / 2, 0, Math.PI);
    g.fill();
  }
  g.restore();
}

// 手绘订单纸票（带左右缺口与虚线撕口）
export function drawOrderTicket(g, x, y, w, h, theme) {
  drawArtisanCard(g, x, y, w, h, 20, theme, theme.ticket);
  // 虚线分割感
  g.save();
  g.strokeStyle = theme.cardBorder;
  g.lineWidth = 1.2;
  g.setLineDash([4, 4]);
  g.beginPath();
  g.moveTo(x + 14, y + 34);
  g.lineTo(x + w - 14, y + 34);
  g.stroke();
  g.restore();
}

// 立体饼干按压按钮
export function drawCraftButton(g, x, y, w, h, r, opts = {}) {
  const {
    topColor = '#f59887',
    botColor = '#e26d5a',
    lipColor = '#b84b3a',
    text = '',
    textColor = '#fff',
    fontSize = 13,
    pressed = false,
    disabled = false,
  } = opts;

  const dy = pressed ? 2 : 0;
  const lipH = pressed ? 1.5 : 3.5;

  g.save();
  if (disabled) g.globalAlpha = 0.55;

  rrect(g, x, y + dy + lipH, w, h, r);
  g.fillStyle = lipColor;
  g.fill();

  const gr = g.createLinearGradient(x, y + dy, x, y + dy + h);
  gr.addColorStop(0, topColor);
  gr.addColorStop(1, botColor);
  rrect(g, x, y + dy, w, h, r);
  g.fillStyle = gr;
  g.fill();

  // 顶部奶油高光
  rrect(g, x + 5, y + dy + 2, w - 10, Math.max(4, h * 0.25), r);
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fill();

  if (text) {
    drawText(g, text, x + w / 2, y + dy + h / 2 + 0.5, fontSize, textColor, 'center', '800');
  }
  g.restore();
}

export function drawPill(g, x, y, w, h, fill, stroke = null, shadow = null) {
  if (shadow) {
    rrect(g, x, y + 2.5, w, h, h / 2);
    g.fillStyle = shadow;
    g.fill();
  }
  rrect(g, x, y, w, h, h / 2);
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
    g.strokeStyle = stroke;
    g.lineWidth = 1.1;
    g.stroke();
  }
}

export function drawCoinIcon(g, cx, cy, r) {
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = '#ffc547'; g.fill();
  g.strokeStyle = '#d9860b'; g.lineWidth = 1.4; g.stroke();
  g.beginPath(); g.arc(cx - r * 0.25, cy - r * 0.25, r * 0.28, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.65)'; g.fill();
  g.restore();
}

// 原创可爱手绘小动物顾客头像（蜜桃兔兔 / 奶糖小熊 / 抹茶柴犬 / 布丁橘猫 / 云朵绵羊）
export function drawCustomerAvatar(g, customer, cx, cy, r, happy = false) {
  const pal = customer?.palette || { fur: '#fff6f2', ear: '#f9b7c4', cheek: '#ff96aa', scarf: '#eb6b7f' };
  const id = customer?.id || 'bunny';

  g.save();
  // 背景圆盘
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = '#fff3e8'; g.fill();
  g.strokeStyle = '#ebd4be'; g.lineWidth = 1.5; g.stroke();

  g.translate(cx, cy + r * 0.08);
  const k = r / 26;
  g.scale(k, k);

  // 耳朵
  if (id === 'bunny') {
    for (const sx of [-1, 1]) {
      g.beginPath(); g.ellipse(sx * 7, -18, 4.2, 10, sx * 0.12, 0, Math.PI * 2);
      g.fillStyle = pal.fur; g.fill(); g.strokeStyle = '#5c3d31'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.ellipse(sx * 7, -17, 2.2, 6.2, sx * 0.12, 0, Math.PI * 2);
      g.fillStyle = pal.ear; g.fill();
    }
  } else if (id === 'cat' || id === 'shiba') {
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(sx * 12, -6); g.lineTo(sx * 14, -19); g.lineTo(sx * 3, -12); g.closePath();
      g.fillStyle = pal.fur; g.fill(); g.strokeStyle = '#5c3d31'; g.lineWidth = 1.4; g.stroke();
    }
  } else {
    for (const sx of [-1, 1]) {
      g.beginPath(); g.arc(sx * 11, -11, 5.5, 0, Math.PI * 2);
      g.fillStyle = pal.fur; g.fill(); g.strokeStyle = '#5c3d31'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.arc(sx * 11, -11, 2.8, 0, Math.PI * 2);
      g.fillStyle = pal.ear; g.fill();
    }
  }

  // 小圆脸
  g.beginPath(); g.ellipse(0, 0, 14.5, 13, 0, 0, Math.PI * 2);
  g.fillStyle = pal.fur; g.fill();
  g.strokeStyle = '#5c3d31'; g.lineWidth = 1.5; g.stroke();

  // 围巾领结
  g.beginPath(); g.roundRect(-10, 9.5, 20, 6, 3);
  g.fillStyle = pal.scarf; g.fill();

  // 腮红
  g.fillStyle = pal.cheek;
  g.globalAlpha = 0.55;
  g.beginPath(); g.ellipse(-8.5, 2.5, 3, 2, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(8.5, 2.5, 3, 2, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;

  // 眼睛（开心弯眼 vs 期待圆眼）
  g.strokeStyle = '#4d3326'; g.fillStyle = '#4d3326'; g.lineWidth = 1.8; g.lineCap = 'round';
  if (happy) {
    for (const sx of [-1, 1]) {
      g.beginPath(); g.arc(sx * 5.2, -1, 2.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    }
  } else {
    for (const sx of [-1, 1]) {
      g.beginPath(); g.arc(sx * 5.2, -1.5, 2, 0, Math.PI * 2); g.fill();
    }
  }
  // 小嘴
  g.beginPath();
  g.moveTo(-2.5, 2.5); g.quadraticCurveTo(0, 5.2, 2.5, 2.5);
  g.stroke();

  g.restore();
}

// 定制圆润矢量图标库
export function drawIcon(g, name, cx, cy, size, color) {
  g.save();
  g.translate(cx, cy);
  const k = size / 24;
  g.scale(k, k);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 2.2;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  if (name === 'poke') {
    g.beginPath();
    g.moveTo(0, -9); g.lineTo(0, 3);
    g.moveTo(-4, -1); g.lineTo(0, 3); g.lineTo(4, -1);
    g.stroke();
    g.beginPath(); g.ellipse(0, 7, 7, 2.8, 0, 0, Math.PI * 2); g.stroke();
  } else if (name === 'pinch') {
    g.beginPath();
    g.moveTo(-8, -5); g.lineTo(-3, 0); g.lineTo(-8, 5);
    g.moveTo(8, -5); g.lineTo(3, 0); g.lineTo(8, 5);
    g.stroke();
    g.beginPath(); g.arc(0, 0, 2.2, 0, Math.PI * 2); g.fill();
  } else if (name === 'palm') {
    g.beginPath();
    g.moveTo(-8, 4); g.lineTo(8, 4);
    g.moveTo(-6, 8); g.lineTo(6, 8);
    g.moveTo(0, -8); g.lineTo(0, 0);
    g.moveTo(-4, -4); g.lineTo(0, 0); g.lineTo(4, -4);
    g.stroke();
  } else if (name === 'peel') {
    g.beginPath();
    g.moveTo(-8, 7); g.quadraticCurveTo(-1, 6, 1, -1); g.quadraticCurveTo(3, -7, 9, -7);
    g.moveTo(1, -1); g.lineTo(5, -2.5); g.lineTo(3.5, 1.5);
    g.moveTo(-7, 9); g.lineTo(7, 9);
    g.stroke();
  } else if (name === 'reset') {
    g.beginPath(); g.arc(0, 0, 7.5, -Math.PI * 0.75, Math.PI * 0.85); g.stroke();
    g.beginPath(); g.moveTo(-6.5, -6.5); g.lineTo(-6.5, -1.5); g.lineTo(-1.5, -1.5); g.stroke();
  } else if (name === 'soundOn') {
    g.beginPath();
    g.moveTo(-8, -3); g.lineTo(-4, -3); g.lineTo(1, -7); g.lineTo(1, 7); g.lineTo(-4, 3); g.lineTo(-8, 3); g.closePath();
    g.stroke();
    g.beginPath(); g.arc(2, 0, 4.5, -0.7, 0.7); g.stroke();
    g.beginPath(); g.arc(2, 0, 7.8, -0.7, 0.7); g.stroke();
  } else if (name === 'soundOff') {
    g.beginPath();
    g.moveTo(-8, -3); g.lineTo(-4, -3); g.lineTo(1, -7); g.lineTo(1, 7); g.lineTo(-4, 3); g.lineTo(-8, 3); g.closePath();
    g.stroke();
    g.beginPath(); g.moveTo(4, -3.5); g.lineTo(9.5, 3.5); g.moveTo(9.5, -3.5); g.lineTo(4, 3.5); g.stroke();
  } else if (name === 'snow') {
    g.beginPath();
    g.moveTo(0, -8); g.lineTo(0, 8);
    g.moveTo(-7, -4); g.lineTo(7, 4);
    g.moveTo(7, -4); g.lineTo(-7, 4);
    g.stroke();
  } else if (name === 'flame') {
    g.beginPath();
    g.moveTo(0, -8); g.bezierCurveTo(6, -3, 7, 4, 0, 8); g.bezierCurveTo(-7, 4, -6, -3, 0, -8);
    g.stroke();
  } else if (name === 'sun') {
    g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      g.beginPath(); g.moveTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5); g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); g.stroke();
    }
  } else if (name === 'shop') {
    g.beginPath();
    g.moveTo(-8, -2); g.lineTo(-6, -8); g.lineTo(6, -8); g.lineTo(8, -2); g.closePath();
    g.moveTo(-7, -2); g.lineTo(-7, 8); g.lineTo(7, 8); g.lineTo(7, -2);
    g.stroke();
  } else if (name === 'recipe') {
    g.beginPath();
    g.roundRect(-7, -8, 14, 16, 3);
    g.moveTo(-3.5, -3); g.lineTo(3.5, -3);
    g.moveTo(-3.5, 1.5); g.lineTo(3.5, 1.5);
    g.moveTo(-3.5, 5.5); g.lineTo(1, 5.5);
    g.stroke();
  } else if (name === 'studio') {
    g.beginPath();
    g.moveTo(0, -8); g.lineTo(2.4, -2.5); g.lineTo(8.5, -2.5); g.lineTo(3.6, 1.2);
    g.lineTo(5.4, 7.5); g.lineTo(0, 3.8); g.lineTo(-5.4, 7.5); g.lineTo(-3.6, 1.2);
    g.lineTo(-8.5, -2.5); g.lineTo(-2.4, -2.5); g.closePath();
    g.stroke();
  } else if (name === 'wand') {
    g.beginPath();
    g.moveTo(-7, 7); g.lineTo(4, -4);
    g.moveTo(5, -8); g.lineTo(5, -4); g.moveTo(3, -6); g.lineTo(7, -6);
    g.stroke();
  } else if (name === 'share') {
    g.beginPath();
    g.moveTo(0, 4); g.lineTo(0, -7);
    g.moveTo(-4.5, -3); g.lineTo(0, -7.5); g.lineTo(4.5, -3);
    g.moveTo(-7, 2); g.lineTo(-7, 7.5); g.lineTo(7, 7.5); g.lineTo(7, 2);
    g.stroke();
  } else if (name === 'check') {
    g.beginPath(); g.moveTo(-6, 0); g.lineTo(-1.5, 4.5); g.lineTo(6.5, -4.5); g.stroke();
  }
  g.restore();
}

// 轻量 60fps 动效层（破壳压力环、拟声词弹字、交单彩带）
const WORDS = {
  crack: ['咔嚓!', '脆裂!', '喀哒!', '酥脆!'],
  peel: ['整片掀开!', '滋啦!', '剥开啦!'],
  crush: ['沙沙碾碎!', '咔嚓碎!', '好解压!'],
};

export function createFxLayer() {
  const ripples = [];
  const pops = [];
  const confetti = [];
  let lastWordAt = 0;

  function spawnTactile(kind, x, y, tempMode) {
    const color = tempMode === 'chilled' ? '#3c8fe0' : tempMode === 'warm' ? '#d96b27' : '#e26d5a';
    ripples.push({ x, y, r: 8, maxR: kind === 'peel' ? 52 : 40, life: 1, color });
    const now = Date.now();
    if (now - lastWordAt > 260) {
      lastWordAt = now;
      const list = WORDS[kind] || WORDS.crack;
      pops.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - 16,
        vy: -40,
        text: list[(Math.random() * list.length) | 0],
        color,
        life: 1,
        scale: kind === 'peel' ? 1.12 : 1.0,
      });
    }
  }

  function spawnCoinPop(x, y, amount) {
    pops.push({ x, y, vy: -50, text: `+${amount} 金币`, color: '#d4820a', life: 1.3, scale: 1.22 });
  }

  function spawnCelebration(W, H) {
    const colors = ['#e26d5a', '#f0a52b', '#5aa882', '#4b9de8', '#f59887'];
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const sp = 140 + Math.random() * 190;
      confetti.push({
        x: W * (0.25 + Math.random() * 0.5),
        y: H * 0.38,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 50,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 3,
        color: colors[i % colors.length],
        life: 1.0 + Math.random() * 0.35,
      });
    }
  }

  function hasActive() {
    return ripples.length > 0 || pops.length > 0 || confetti.length > 0;
  }

  function updateAndDraw(g, dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= dt * 2.6;
      if (rp.life <= 0) { ripples.splice(i, 1); continue; }
      const p = 1 - rp.life;
      const r = rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - p, 2));
      g.save();
      g.globalAlpha = Math.max(0, rp.life * 0.7);
      g.strokeStyle = rp.color;
      g.lineWidth = 2.4 * rp.life + 1;
      g.beginPath(); g.arc(rp.x, rp.y, r, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.life -= dt;
      if (c.life <= 0) { confetti.splice(i, 1); continue; }
      c.vy += 350 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vrot * dt;
      g.save();
      g.globalAlpha = Math.min(1, c.life * 1.6);
      g.translate(c.x, c.y); g.rotate(c.rot);
      g.fillStyle = c.color;
      g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      g.restore();
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.life -= dt * 1.25;
      if (p.life <= 0) { pops.splice(i, 1); continue; }
      p.y += p.vy * dt; p.vy *= Math.exp(-2.8 * dt);
      g.save();
      g.globalAlpha = Math.min(1, p.life * 2.2);
      g.font = `900 ${Math.round(15 * p.scale)}px -apple-system,"PingFang SC",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = 'rgba(255,252,247,0.95)';
      g.strokeText(p.text, p.x, p.y);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, p.y);
      g.restore();
    }
  }

  return { spawnTactile, spawnCoinPop, spawnCelebration, hasActive, updateAndDraw };
}
