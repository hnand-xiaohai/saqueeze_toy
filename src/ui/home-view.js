// 商业化《咔嚓捏捏铺》首页三标签页视图：
// Tab 1: 捏捏柜（今日试吃英雄卡 + 蜡封印章 + 首发 8 款商品橱窗 + 解锁弹窗）
// Tab 2: 我的配方（3 槽位色卡可视化预览 + 一键开捏 / 转发好友 / 删除 + 进工坊）
// Tab 3: 图鉴与设置（3 套奶油主题实时切换 + 性能画质分档 + 声音振动开关 + 图鉴进度）
import {
  UI_THEMES,
  rrect,
  drawText,
  drawCard,
  drawJellyButton,
  drawPill,
  drawCoinIcon,
  drawIcon,
} from './canvas-kit.js';
import {
  getDailyTaste,
  formatRecipeLabel,
  MAX_LOCAL_RECIPES,
} from '../game/save.js';

const TOY_TAG = {
  peach: '冰脆爆浆',
  pineapple: '落盘碾碎',
  sweetpotato: '整片揭壳',
  crisp: '经典标准',
  slime: '流体拉丝',
  layer: '多层剥壳',
  burger: '掌压厚实',
  soap: '捏碎皂球',
};

export function drawHomeView(ctx) {
  const {
    g, W, H, topY, topH, safeLeft = 14, safeRight = 14, rightSafe, botPad, theme, state,
    saveStore, launchToys, thumbs, addHit, pressedId, actions,
  } = ctx;

  // 1. 奶油渐变背景 + 顶部柔和装饰圆晕
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bg[0]);
  bg.addColorStop(0.5, theme.bg[1]);
  bg.addColorStop(1, theme.bg[2]);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  g.save();
  const halo = g.createRadialGradient(W * 0.82, topY + 30, 10, W * 0.82, topY + 30, 150);
  halo.addColorStop(0, 'rgba(255,255,255,0.55)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, 240);
  g.restore();

  const headerH = topY + topH + 14;
  const tabBarH = 62;
  const tabBarY = H - botPad - tabBarH;
  const contentTop = headerH;
  const contentBottomLimit = tabBarY - 8;

  // ── 2. 滚动内容区（裁剪在顶栏与底部 Tab 栏之间） ──
  g.save();
  g.beginPath();
  g.rect(0, contentTop, W, contentBottomLimit - contentTop);
  g.clip();

  const pad = safeLeft, cw = W - safeLeft - safeRight;
  let y = contentTop + 8 - state.scrollY;
  ctx._clipTop = contentTop;
  ctx._clipBot = contentBottomLimit;

  if (state.homeTab === 'shop') {
    y = drawShopTab(ctx, pad, cw, y);
  } else if (state.homeTab === 'recipes') {
    y = drawRecipesTab(ctx, pad, cw, y);
  } else {
    y = drawCodexTab(ctx, pad, cw, y);
  }

  state.maxScroll = Math.max(0, (y + state.scrollY + 24) - contentBottomLimit);
  g.restore();

  // ── 3. 固定顶栏（避让微信右上角胶囊） ──
  const topGrad = g.createLinearGradient(0, 0, 0, headerH);
  topGrad.addColorStop(0, theme.bg[0]);
  topGrad.addColorStop(0.85, theme.bg[0]);
  topGrad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = topGrad;
  g.fillRect(0, 0, W, headerH + 6);

  drawText(g, state.title, safeLeft + 2, topY + topH / 2, 20, theme.ink, 'left', '900');

  // 金币胶囊（位于微信胶囊/右侧安全区左侧）
  const coinW = 82;
  const coinX = W - rightSafe - coinW;
  drawPill(g, coinX, topY, coinW, topH, theme.card, theme.cardBorder, theme.shadow);
  drawCoinIcon(g, coinX + 16, topY + topH / 2, 9.5);
  drawText(g, String(saveStore.data.coins), coinX + 50, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');

  // ── 4. 商业化底部三标签导航栏（避让左右安全区与底部 Home 条） ──
  const barX = safeLeft, barW = W - safeLeft - safeRight;
  drawCard(g, barX, tabBarY, barW, tabBarH, 24, theme);
  const tabs = [
    ['shop', 'shop', '捏捏柜'],
    ['recipes', 'recipe', '我的配方'],
    ['codex', 'codex', '图鉴设置'],
  ];
  const tw = (barW - 12) / tabs.length;
  for (let i = 0; i < tabs.length; i++) {
    const [id, icon, label] = tabs[i];
    const tx = barX + 6 + i * tw;
    const on = state.homeTab === id;
    if (on) {
      drawPill(g, tx + 6, tabBarY + 7, tw - 12, tabBarH - 14, theme.soft);
    }
    const fg = on ? theme.accent : theme.sub;
    drawIcon(g, icon, tx + tw / 2, tabBarY + 23, 19, fg);
    drawText(g, label, tx + tw / 2, tabBarY + 46, 11, fg, 'center', on ? '800' : '600');
    addHit(`tab_${id}`, tx, tabBarY, tw, tabBarH, () => actions.switchHomeTab(id));
  }

  // ── 5. 玩具解锁确认弹窗 ──
  if (state.unlockModalToy) {
    drawUnlockModal(ctx, state.unlockModalToy);
  }
}

function drawShopTab(ctx, pad, cw, y) {
  const { g, theme, state, saveStore, launchToys, thumbs, addHit, pressedId, actions } = ctx;

  // ── 英雄卡：今日试吃 + 周蜡封印章 ──
  const daily = getDailyTaste();
  const st = saveStore.getWeekStampStatus();
  const heroH = st.canClaim ? 154 : 122;

  const hGr = g.createLinearGradient(pad, y, pad + cw, y + heroH);
  hGr.addColorStop(0, '#fff7fb');
  hGr.addColorStop(1, theme.soft);
  drawCard(g, pad, y, cw, heroH, 22, theme, hGr);

  drawPill(g, pad + 14, y + 14, 96, 22, theme.accent);
  drawText(g, st.todayDone ? '今日已盖章' : '今日免费试吃', pad + 62, y + 25, 10, '#fff', 'center', '800');

  drawText(g, daily.title, pad + 14, y + 52, 18, theme.ink, 'left', '900');
  drawText(g, daily.subtitle, pad + 14, y + 73, 11, theme.sub, 'left', '600');

  drawJellyButton(g, pad + cw - 98, y + 26, 84, 38, 19, {
    topColor: theme.accentLight,
    botColor: theme.accent,
    lipColor: theme.accentDark,
    text: st.todayDone ? '再试吃' : '立即试吃',
    fontSize: 12,
    pressed: pressedId === 'daily_play',
  });
  addHit('daily_play', pad + cw - 98, y + 26, 84, 42, () => actions.playDailyTaste(daily));

  // 周蜡封印章进度
  const stampY = y + 98;
  drawText(g, `本周印章 ${st.count}/${st.target}（任意3天换金箔）`, pad + 14, stampY, 11, theme.sub, 'left', '700');
  for (let i = 0; i < st.target; i++) {
    const sx = pad + cw - 86 + i * 30;
    const filled = i < st.count;
    g.beginPath(); g.arc(sx, stampY, 11, 0, Math.PI * 2);
    g.fillStyle = filled ? theme.accent : 'rgba(74,49,79,0.1)';
    g.fill();
    if (filled) drawIcon(g, 'check', sx, stampY, 12, '#fff');
    else drawText(g, String(i + 1), sx, stampY + 0.5, 10, theme.sub, 'center', '700');
  }

  if (st.canClaim) {
    const cy = y + 118;
    drawJellyButton(g, pad + 14, cy, 128, 28, 14, {
      topColor: '#ffd166', botColor: '#f59e0b', lipColor: '#c97800',
      text: '领金箔体验券', textColor: '#fff', fontSize: 11, pressed: pressedId === 'claim_gold',
    });
    addHit('claim_gold', pad + 14, cy, 128, 32, () => actions.claimWeekly('gold'));

    drawPill(g, pad + 150, cy + 1, 104, 28, '#fff', theme.accent);
    drawText(g, '领托盘配色', pad + 202, cy + 15, 11, theme.accent, 'center', '800');
    addHit('claim_tray', pad + 150, cy + 1, 104, 28, () => actions.claimWeekly('tray'));
  }
  y += heroH + 16;

  // ── 首发 8 款商品橱窗 ──
  const codex = saveStore.getLaunchCodexProgress();
  drawText(g, '首发精选橱窗', pad + 2, y + 8, 15, theme.ink, 'left', '900');
  drawText(g, `已解锁 ${codex.owned}/${codex.total}`, pad + cw - 2, y + 8, 12, theme.sub, 'right', '700');
  y += 28;

  const cols = ctx.W > 680 ? 4 : ctx.W > 480 ? 3 : 2;
  const gap = 12, cardW = (cw - gap * (cols - 1)) / cols, cardH = cardW + 52;
  for (let i = 0; i < launchToys.length; i++) {
    const t = launchToys[i];
    const col = i % cols, row = (i / cols) | 0;
    const cx = pad + col * (cardW + gap);
    const cy = y + row * (cardH + gap);
    // 视口剔除：屏幕外的卡片直接跳过绘制，确保滚动满帧 60fps
    if (cy + cardH < ctx._clipTop - 20 || cy > ctx._clipBot + 20) continue;
    const unlocked = saveStore.isToyUnlocked(t.id);

    drawCard(g, cx, cy, cardW, cardH, 20, theme);

    const imgPad = 8, imgS = cardW - imgPad * 2;
    rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 15);
    g.fillStyle = theme.soft;
    g.fill();

    const im = thumbs[t.id];
    if (im) {
      g.save();
      rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 15);
      g.clip();
      if (!unlocked) g.globalAlpha = 0.52;
      g.drawImage(im, cx + imgPad, cy + imgPad, imgS, imgS);
      g.restore();
    }

    // 左上角手感标签
    const tag = TOY_TAG[t.id] || '脆皮解压';
    drawPill(g, cx + 14, cy + 14, 58, 20, 'rgba(255,255,255,0.88)');
    drawText(g, tag, cx + 43, cy + 24, 10, theme.accent, 'center', '800');

    // 底部名称与状态
    drawText(g, t.name, cx + cardW / 2, cy + imgS + 22, 14, theme.ink, 'center', '800');

    if (!unlocked) {
      const pw = 86, ph = 24, px = cx + (cardW - pw) / 2, py = cy + imgS + 34;
      drawPill(g, px, py, pw, ph, theme.accent);
      drawCoinIcon(g, px + 14, py + ph / 2, 6.5);
      drawText(g, `${t.price} 解锁`, px + 50, py + ph / 2 + 0.5, 11, '#fff', 'center', '800');
    } else {
      const playedTimes = saveStore.data.played[t.id] || 0;
      drawText(g, playedTimes > 0 ? `已捏 ${playedTimes} 次` : '点击开捏', cx + cardW / 2, cy + imgS + 43, 11, theme.sub, 'center', '600');
    }

    addHit(`toy_${t.id}`, cx, cy, cardW, cardH, () => actions.onToyCardTap(t));
  }

  const totalRows = Math.ceil(launchToys.length / cols);
  return y + totalRows * (cardH + gap) + 10;
}

function drawRecipesTab(ctx, pad, cw, y) {
  const { g, theme, saveStore, addHit, pressedId, actions } = ctx;

  // 顶部 DIY 工坊横幅
  const bannerH = 96;
  const bGr = g.createLinearGradient(pad, y, pad + cw, y + bannerH);
  bGr.addColorStop(0, '#fff5fa');
  bGr.addColorStop(1, '#ede4ff');
  drawCard(g, pad, y, cw, bannerH, 22, theme, bGr);
  drawText(g, 'DIY 淋蜡工坊', pad + 16, y + 28, 17, theme.ink, 'left', '900');
  drawText(g, `自选内芯、1~3层脆蜡与撒料 · 金箔券余 ${saveStore.data.goldFoilTrials} 张`, pad + 16, y + 50, 11, theme.sub, 'left', '600');
  drawJellyButton(g, pad + cw - 102, y + 28, 88, 38, 19, {
    topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
    text: '开始调制', fontSize: 12, pressed: pressedId === 'open_ws_tab',
  });
  addHit('open_ws_tab', pad + cw - 102, y + 28, 88, 42, actions.openWorkshopFromHome);
  y += bannerH + 16;

  drawText(g, `我的本地配方 (${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES})`, pad + 2, y + 8, 15, theme.ink, 'left', '900');
  y += 28;

  for (let i = 0; i < MAX_LOCAL_RECIPES; i++) {
    const r = saveStore.data.recipes[i];
    const rh = 86;
    drawCard(g, pad, y, cw, rh, 20, theme);

    if (!r) {
      drawText(g, `+ 配方槽位 ${i + 1}${i === 0 ? '（首款免费定制）' : ''}`, pad + cw / 2, y + rh / 2, 13, theme.sub, 'center', '700');
      addHit(`empty_slot_${i}`, pad, y, cw, rh, actions.openWorkshopFromHome);
    } else {
      // 双色预览徽章（外圈蜡色 + 内圈芯色）
      const cx = pad + 38, cy = y + rh / 2;
      g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2);
      g.fillStyle = r.waxColor || '#fffaf5'; g.fill();
      g.strokeStyle = 'rgba(74,49,79,0.14)'; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fillStyle = r.coreColor || '#ff96b2'; g.fill();

      drawText(g, formatRecipeLabel(r), pad + 72, y + 30, 14, theme.ink, 'left', '800');
      const trayTxt = r.trayKind === 'wood' ? '胡桃木盘' : r.trayKind === 'silicone' ? '硅胶垫' : '釉面瓷盘';
      const coreTxt = r.coreStyle === 'burst' ? '爆浆流心' : r.coreStyle === 'marble' ? '大理石纹' : '纯色软泥';
      drawText(g, `${coreTxt} · ${trayTxt}`, pad + 72, y + 52, 11, theme.sub, 'left', '600');

      drawJellyButton(g, pad + cw - 122, y + 24, 56, 34, 17, {
        topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
        text: '开捏', fontSize: 12, pressed: pressedId === `play_rec_${i}`,
      });
      addHit(`play_rec_${i}`, pad + cw - 122, y + 24, 56, 38, () => actions.playSavedRecipe(r));

      drawPill(g, pad + cw - 58, y + 25, 46, 34, theme.soft);
      drawIcon(g, 'share', pad + cw - 35, y + 42, 16, theme.accent);
      addHit(`share_rec_${i}`, pad + cw - 58, y + 25, 46, 34, () => actions.shareSavedRecipe(r));
    }
    y += rh + 12;
  }
  return y;
}

function drawCodexTab(ctx, pad, cw, y) {
  const { g, theme, state, saveStore, addHit, actions } = ctx;
  const codex = saveStore.getLaunchCodexProgress();

  // 1. 收集进度总览卡
  drawCard(g, pad, y, cw, 92, 22, theme);
  drawText(g, '捏捏图鉴收集', pad + 16, y + 26, 15, theme.ink, 'left', '900');
  drawText(g, `首发 8 款已收集 ${codex.owned}/${codex.total} · 累计解压 ${saveStore.data.squeezeRounds} 轮`, pad + 16, y + 48, 11, theme.sub, 'left', '600');
  const pbW = cw - 32, pbY = y + 66;
  drawPill(g, pad + 16, pbY, pbW, 12, 'rgba(74,49,79,0.08)');
  const ratio = codex.total ? codex.owned / codex.total : 0;
  if (ratio > 0) drawPill(g, pad + 16, pbY, Math.max(12, Math.round(pbW * ratio)), 12, theme.accent);
  y += 108;

  // 2. 奶油主题切换（实时同步 3D 场景与 UI）
  drawCard(g, pad, y, cw, 106, 22, theme);
  drawText(g, '奶油画风主题', pad + 16, y + 26, 15, theme.ink, 'left', '900');
  const thList = Object.values(UI_THEMES);
  const bw = (cw - 32 - 16) / thList.length;
  for (let i = 0; i < thList.length; i++) {
    const th = thList[i];
    const bx = pad + 16 + i * (bw + 8);
    const on = saveStore.data.theme === th.id;
    drawPill(g, bx, y + 48, bw, 40, on ? th.accent : th.soft, on ? th.accentDark : 'rgba(74,49,79,0.08)');
    drawText(g, th.name, bx + bw / 2, y + 68, 12, on ? '#fff' : th.ink, 'center', '800');
    addHit(`theme_${th.id}`, bx, y + 48, bw, 40, () => actions.setTheme(th.id));
  }
  y += 122;

  // 3. 性能分档与交互设置
  drawCard(g, pad, y, cw, 150, 22, theme);
  drawText(g, '画质与触感设置', pad + 16, y + 26, 15, theme.ink, 'left', '900');

  const qOpts = [['low', '流畅省电'], ['mid', '均衡标准'], ['high', '极致高清']];
  const qw = (cw - 32 - 16) / 3;
  for (let i = 0; i < qOpts.length; i++) {
    const [val, label] = qOpts[i];
    const bx = pad + 16 + i * (qw + 8);
    const on = state.qualityTier === val;
    drawPill(g, bx, y + 48, qw, 34, on ? theme.accent : 'rgba(74,49,79,0.07)');
    drawText(g, label, bx + qw / 2, y + 65, 12, on ? '#fff' : theme.ink, 'center', '700');
    addHit(`qual_${val}`, bx, y + 48, qw, 34, () => actions.setQuality(val));
  }

  const swW = (cw - 40) / 2;
  drawPill(g, pad + 16, y + 96, swW, 36, saveStore.data.sound ? theme.soft : 'rgba(74,49,79,0.07)');
  drawText(g, saveStore.data.sound ? 'ASMR 音效：开' : 'ASMR 音效：关', pad + 16 + swW / 2, y + 114, 12, saveStore.data.sound ? theme.accent : theme.sub, 'center', '800');
  addHit('set_sound', pad + 16, y + 96, swW, 36, actions.toggleSound);

  drawPill(g, pad + 24 + swW, y + 96, swW, 36, saveStore.data.vibrate ? theme.soft : 'rgba(74,49,79,0.07)');
  drawText(g, saveStore.data.vibrate ? '破壳轻振：开' : '破壳轻振：关', pad + 24 + swW + swW / 2, y + 114, 12, saveStore.data.vibrate ? theme.accent : theme.sub, 'center', '800');
  addHit('set_vib', pad + 24 + swW, y + 96, swW, 36, actions.toggleVibrate);

  return y + 170;
}

function drawUnlockModal(ctx, toy) {
  const { g, W, H, theme, saveStore, thumbs, addHit, pressedId, actions } = ctx;
  g.fillStyle = 'rgba(40,22,48,0.45)';
  g.fillRect(0, 0, W, H);

  const mw = Math.min(W - 40, 316), mh = 310;
  const mx = (W - mw) / 2, my = (H - mh) / 2;
  drawCard(g, mx, my, mw, mh, 26, theme, '#fffcff');

  const imgS = 124;
  const ix = mx + (mw - imgS) / 2, iy = my + 24;
  rrect(g, ix, iy, imgS, imgS, 20);
  g.fillStyle = theme.soft;
  g.fill();
  const im = thumbs[toy.id];
  if (im) {
    g.save();
    rrect(g, ix, iy, imgS, imgS, 20);
    g.clip();
    g.drawImage(im, ix, iy, imgS, imgS);
    g.restore();
  }

  drawText(g, toy.name, W / 2, iy + imgS + 24, 18, theme.ink, 'center', '900');
  drawText(g, toy.desc || '独特脆壳与解压手感', W / 2, iy + imgS + 46, 12, theme.sub, 'center', '600');

  const canBuy = saveStore.data.coins >= toy.price;
  drawText(
    g,
    canBuy ? `当前余额 ${saveStore.data.coins} 金币，可直接永久解锁` : `还差 ${toy.price - saveStore.data.coins} 金币（捏满进度每次 +10）`,
    W / 2, iy + imgS + 70, 11, canBuy ? '#27a37a' : theme.accent, 'center', '700'
  );

  const by = my + mh - 56, bw = (mw - 44) / 2;
  drawJellyButton(g, mx + 16, by, bw, 38, 19, {
    topColor: '#f3edf6', botColor: '#e4d8ea', lipColor: '#ccbcd4',
    text: '再逛逛', textColor: theme.ink, fontSize: 13, pressed: pressedId === 'modal_cancel',
  });
  addHit('modal_cancel', mx + 16, by, bw, 42, actions.closeUnlockModal);

  drawJellyButton(g, mx + 28 + bw, by, bw, 38, 19, {
    topColor: canBuy ? theme.accentLight : '#d7cddb',
    botColor: canBuy ? theme.accent : '#bfb3c4',
    lipColor: canBuy ? theme.accentDark : '#a294a8',
    text: `${toy.price} 币解锁`, textColor: '#fff', fontSize: 13,
    pressed: pressedId === 'modal_buy', disabled: !canBuy,
  });
  addHit('modal_buy', mx + 28 + bw, by, bw, 42, () => actions.confirmUnlockToy(toy));
}
