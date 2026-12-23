// 商业级微信小游戏 2D Canvas 视觉组件库：
// 奶油糖果质感主题、立体果冻按钮、定制矢量图标、破壳拟声词弹字、彩带与金币粒子、冷暖氛围滤镜。

export const UI_THEMES = {
  pink: {
    id: 'pink',
    name: '樱花奶昔',
    bg: ['#fff5fa', '#fce4f2', '#eae1ff'],
    ink: '#4a314f',
    sub: 'rgba(74,49,79,0.68)',
    accent: '#ef5382',
    accentDark: '#c93866',
    accentLight: '#ff8fb1',
    soft: '#ffeaf2',
    card: 'rgba(255,255,255,0.92)',
    cardBorder: 'rgba(255,255,255,0.98)',
    shadow: 'rgba(130,78,136,0.14)',
    gold: '#f5a623',
    goldDark: '#d4820a',
    ice: '#2d8be6',
    iceSoft: 'rgba(66,165,245,0.16)',
    warm: '#e67325',
    warmSoft: 'rgba(240,136,54,0.16)',
  },
  mint: {
    id: 'mint',
    name: '薄荷冰沙',
    bg: ['#f1fcf8', '#dff7ee', '#dceeff'],
    ink: '#294c44',
    sub: 'rgba(41,76,68,0.68)',
    accent: '#27a37a',
    accentDark: '#1b7e5d',
    accentLight: '#63cfa9',
    soft: '#dff7ee',
    card: 'rgba(255,255,255,0.92)',
    cardBorder: 'rgba(255,255,255,0.98)',
    shadow: 'rgba(41,110,92,0.13)',
    gold: '#f5a623',
    goldDark: '#d4820a',
    ice: '#2283d4',
    iceSoft: 'rgba(54,158,240,0.16)',
    warm: '#e06e24',
    warmSoft: 'rgba(235,126,52,0.16)',
  },
  caramel: {
    id: 'caramel',
    name: '焦糖布丁',
    bg: ['#fff9f0', '#fcecd7', '#f7dfd0'],
    ink: '#543828',
    sub: 'rgba(84,56,40,0.68)',
    accent: '#e06d3b',
    accentDark: '#ba4f21',
    accentLight: '#f59c73',
    soft: '#ffefe6',
    card: 'rgba(255,253,249,0.92)',
    cardBorder: 'rgba(255,255,255,0.98)',
    shadow: 'rgba(138,84,48,0.14)',
    gold: '#f5a623',
    goldDark: '#d4820a',
    ice: '#2d8be6',
    iceSoft: 'rgba(66,165,245,0.16)',
    warm: '#d95c1e',
    warmSoft: 'rgba(230,115,45,0.18)',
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

// 奶油卡片容器（柔和阴影 + 玻璃高光描边）
export function drawCard(g, x, y, w, h, r, theme, fill = null) {
  g.save();
  g.shadowColor = theme.shadow;
  g.shadowBlur = 16;
  g.shadowOffsetY = 6;
  rrect(g, x, y, w, h, r);
  g.fillStyle = fill || theme.card;
  g.fill();
  g.restore();

  rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, r);
  g.strokeStyle = theme.cardBorder;
  g.lineWidth = 1.2;
  g.stroke();
}

// 立体果冻按键（支持按下形变、渐变高光与底部厚边）
export function drawJellyButton(g, x, y, w, h, r, opts = {}) {
  const {
    topColor = '#ff7ca5',
    botColor = '#e04878',
    lipColor = '#bd2e5c',
    text = '',
    textColor = '#fff',
    fontSize = 13,
    pressed = false,
    disabled = false,
    icon = null,
    iconSize = 15,
  } = opts;

  const dy = pressed ? 2 : 0;
  const lipH = pressed ? 1.5 : 3.5;

  g.save();
  if (disabled) g.globalAlpha = 0.55;

  // 底部立体厚边
  rrect(g, x, y + dy + lipH, w, h, r);
  g.fillStyle = lipColor;
  g.fill();

  // 主体渐变
  const gr = g.createLinearGradient(x, y + dy, x, y + dy + h);
  gr.addColorStop(0, topColor);
  gr.addColorStop(1, botColor);
  rrect(g, x, y + dy, w, h, r);
  g.fillStyle = gr;
  g.fill();

  // 顶部奶油反光条
  rrect(g, x + 4, y + dy + 2, w - 8, Math.max(4, h * 0.28), r);
  g.fillStyle = 'rgba(255,255,255,0.26)';
  g.fill();

  if (icon && text) {
    drawIcon(g, icon, x + w * 0.28, y + dy + h / 2, iconSize, textColor);
    drawText(g, text, x + w * 0.58, y + dy + h / 2 + 0.5, fontSize, textColor, 'center', '700');
  } else if (icon) {
    drawIcon(g, icon, x + w / 2, y + dy + h / 2, iconSize, textColor);
  } else if (text) {
    drawText(g, text, x + w / 2, y + dy + h / 2 + 0.5, fontSize, textColor, 'center', '700');
  }
  g.restore();
}

// 轻量胶囊按钮（用于顶栏与次级切换）
export function drawPill(g, x, y, w, h, fill, stroke = null, shadow = null) {
  g.save();
  if (shadow) {
    g.shadowColor = shadow;
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
  }
  rrect(g, x, y, w, h, h / 2);
  g.fillStyle = fill;
  g.fill();
  g.restore();
  if (stroke) {
    rrect(g, x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }
}

// 金色立体金币图标
export function drawCoinIcon(g, cx, cy, r) {
  g.save();
  const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  gr.addColorStop(0, '#fff2a6');
  gr.addColorStop(0.55, '#ffc43d');
  gr.addColorStop(1, '#d9860b');
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = gr;
  g.fill();
  g.strokeStyle = '#fff7d6';
  g.lineWidth = 1.2;
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(180,96,0,0.42)';
  g.lineWidth = 1;
  g.stroke();
  g.restore();
}

// 定制矢量图标库（统一圆润描边风格，彻底告别生硬系统 Emoji）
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
    // 单指按压 + 底部涟漪
    g.beginPath();
    g.moveTo(0, -9); g.lineTo(0, 3);
    g.moveTo(-4, -1); g.lineTo(0, 3); g.lineTo(4, -1);
    g.stroke();
    g.beginPath();
    g.ellipse(0, 7, 7, 2.8, 0, 0, Math.PI * 2);
    g.stroke();
  } else if (name === 'pinch') {
    // 双指对捏
    g.beginPath();
    g.moveTo(-8, -5); g.lineTo(-3, 0); g.lineTo(-8, 5);
    g.moveTo(8, -5); g.lineTo(3, 0); g.lineTo(8, 5);
    g.stroke();
    g.beginPath(); g.arc(0, 0, 2.2, 0, Math.PI * 2); g.fill();
  } else if (name === 'palm') {
    // 整面下压
    g.beginPath();
    g.moveTo(-8, 4); g.lineTo(8, 4);
    g.moveTo(-6, 8); g.lineTo(6, 8);
    g.moveTo(0, -8); g.lineTo(0, 0);
    g.moveTo(-4, -4); g.lineTo(0, 0); g.lineTo(4, -4);
    g.stroke();
  } else if (name === 'peel') {
    // 沿裂缝掀开脆皮
    g.beginPath();
    g.moveTo(-8, 7); g.quadraticCurveTo(-1, 6, 1, -1); g.quadraticCurveTo(3, -7, 9, -7);
    g.moveTo(1, -1); g.lineTo(5, -2.5); g.lineTo(3.5, 1.5);
    g.moveTo(-7, 9); g.lineTo(7, 9);
    g.stroke();
  } else if (name === 'reset') {
    g.beginPath();
    g.arc(0, 0, 7.5, -Math.PI * 0.75, Math.PI * 0.85);
    g.stroke();
    g.beginPath();
    g.moveTo(-6.5, -6.5); g.lineTo(-6.5, -1.5); g.lineTo(-1.5, -1.5);
    g.stroke();
  } else if (name === 'more') {
    for (const dx of [-6, 0, 6]) {
      g.beginPath(); g.arc(dx, 0, 2.1, 0, Math.PI * 2); g.fill();
    }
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
    g.moveTo(0, -8);
    g.bezierCurveTo(6, -3, 7, 4, 0, 8);
    g.bezierCurveTo(-7, 4, -6, -3, 0, -8);
    g.stroke();
  } else if (name === 'sun') {
    g.beginPath(); g.arc(0, 0, 4.2, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      g.beginPath();
      g.moveTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
      g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
      g.stroke();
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
  } else if (name === 'codex') {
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
  } else if (name === 'lock') {
    g.beginPath();
    g.roundRect(-6, -1, 12, 9, 2.5);
    g.moveTo(-3.5, -1); g.lineTo(-3.5, -4.5); g.arc(0, -4.5, 3.5, Math.PI, 0); g.lineTo(3.5, -1);
    g.stroke();
  } else if (name === 'check') {
    g.beginPath();
    g.moveTo(-6, 0); g.lineTo(-1.5, 4.5); g.lineTo(6.5, -4.5);
    g.stroke();
  }

  g.restore();
}

// 动态粒子与拟声词弹字层（静音时也能获得强爽感视觉反馈）
const WORDS = {
  crack: ['咔嚓!', '脆裂!', '喀哒!', '裂开了!'],
  peel: ['掀开!', '整片揭下!', '滋啦!'],
  crush: ['碾碎!', '沙沙!', '碎渣!'],
};

export function createFxLayer() {
  const ripples = [];
  const pops = [];
  const confetti = [];
  let lastWordAt = 0;

  function spawnTactile(kind, x, y, tempMode) {
    const color = tempMode === 'chilled' ? '#3699f5' : tempMode === 'warm' ? '#eb7c34' : '#ef5382';
    ripples.push({ x, y, r: 8, maxR: kind === 'peel' ? 54 : 42, life: 1, color });

    const now = Date.now();
    if (now - lastWordAt > 240) {
      lastWordAt = now;
      const list = WORDS[kind] || WORDS.crack;
      const text = list[(Math.random() * list.length) | 0];
      pops.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 16,
        vy: -42,
        text,
        color,
        life: 1,
        scale: kind === 'peel' ? 1.15 : 1.0,
      });
    }
  }

  function spawnCoinPop(x, y, amount) {
    pops.push({
      x, y, vy: -52, text: `+${amount} 金币`, color: '#d4820a', life: 1.35, scale: 1.25,
    });
  }

  function spawnCelebration(W, H) {
    const colors = ['#ff7ca5', '#ffd166', '#63cfa9', '#8fb4f5', '#c7b8ff'];
    for (let i = 0; i < 36; i++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const sp = 140 + Math.random() * 220;
      confetti.push({
        x: W * (0.25 + Math.random() * 0.5),
        y: H * 0.36,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 1.4 + Math.random() * 0.5,
      });
    }
  }

  function hasActive() {
    return ripples.length > 0 || pops.length > 0 || confetti.length > 0;
  }

  function updateAndDraw(g, dt, W, H, tempMode) {
    // 冷暖边缘氛围光效（-4°C 结霜冰晕 / 36°C 暖阳柔光）
    if (tempMode === 'chilled') {
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.68);
      gr.addColorStop(0, 'rgba(130,205,255,0)');
      gr.addColorStop(1, 'rgba(135,206,255,0.22)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    } else if (tempMode === 'warm') {
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.68);
      gr.addColorStop(0, 'rgba(255,190,120,0)');
      gr.addColorStop(1, 'rgba(255,175,95,0.18)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }

    // 1. 破壳压力环
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= dt * 2.6;
      if (rp.life <= 0) { ripples.splice(i, 1); continue; }
      const p = 1 - rp.life;
      const r = rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - p, 2));
      g.save();
      g.globalAlpha = Math.max(0, rp.life * 0.72);
      g.strokeStyle = rp.color;
      g.lineWidth = 2.5 * rp.life + 1;
      g.beginPath();
      g.arc(rp.x, rp.y, r, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // 2. 彩带粒子
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.life -= dt;
      if (c.life <= 0) { confetti.splice(i, 1); continue; }
      c.vy += 360 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      g.save();
      g.globalAlpha = Math.min(1, c.life * 1.6);
      g.translate(c.x, c.y);
      g.rotate(c.rot);
      g.fillStyle = c.color;
      g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      g.restore();
    }

    // 3. 拟声词 / 金币飘字
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.life -= dt * 1.25;
      if (p.life <= 0) { pops.splice(i, 1); continue; }
      p.y += p.vy * dt;
      p.vy *= Math.exp(-2.8 * dt);
      const alpha = Math.min(1, p.life * 2.2);
      g.save();
      g.globalAlpha = alpha;
      const fs = Math.round(15 * p.scale);
      g.font = `900 ${fs}px -apple-system,"PingFang SC",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.strokeText(p.text, p.x, p.y);
      g.fillStyle = p.color;
      g.fillText(p.text, p.x, p.y);
      g.restore();
    }
  }

  return { spawnTactile, spawnCoinPop, spawnCelebration, hasActive, updateAndDraw };
}
