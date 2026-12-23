// 《咔嚓捏捏铺》原创「治愈手作小店」柜台首页三标签视图
// 标志性条纹遮阳棚 + 顾客订单纸票 + 今日试吃蜡封印章 + 首发 8 款展柜 + 手作配方簿 + 小店装潢
import {
  ARTISAN_THEMES,
  rrect,
  drawText,
  drawArtisanCard,
  drawAwning,
  drawOrderTicket,
  drawCraftButton,
  drawPill,
  drawCoinIcon,
  drawCustomerAvatar,
  drawIcon,
} from './artisan-kit.js';
import { getDailyTaste, formatRecipeLabel, MAX_LOCAL_RECIPES } from '../game/save.js';
import { getCurrentOrder, getShopLevel } from '../game/orders.js';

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
    g, W, H, topY, topH, safeLeft, safeRight, rightSafe, botPad, theme, state,
    saveStore, launchToys, thumbs, addHit, pressedId, actions,
  } = ctx;

  // 1. 温暖燕麦奶油背景
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bg[0]);
  bg.addColorStop(0.55, theme.bg[1]);
  bg.addColorStop(1, theme.bg[2]);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const headerH = topY + topH + 22;
  const tabBarH = 62;
  const tabBarY = H - botPad - tabBarH;
  const contentTop = headerH;
  const contentBottomLimit = tabBarY - 8;

  // ── 2. 滚动内容区 ──
  g.save();
  g.beginPath();
  g.rect(0, contentTop, W, contentBottomLimit - contentTop);
  g.clip();

  const pad = safeLeft, cw = W - safeLeft - safeRight;
  let y = contentTop + 10 - state.scrollY;
  ctx._clipTop = contentTop;
  ctx._clipBot = contentBottomLimit;

  if (state.homeTab === 'counter') {
    y = drawCounterTab(ctx, pad, cw, y);
  } else if (state.homeTab === 'recipes') {
    y = drawRecipesTab(ctx, pad, cw, y);
  } else {
    y = drawStudioTab(ctx, pad, cw, y);
  }

  state.maxScroll = Math.max(0, (y + state.scrollY + 24) - contentBottomLimit);
  g.restore();

  // ── 3. 顶部小店条纹遮阳棚与招牌栏 ──
  drawAwning(g, 0, 0, W, topY + topH + 8, theme);

  const lv = getShopLevel(saveStore.data.squeezeRounds || 0);
  drawPill(g, safeLeft, topY, 152, topH, theme.ticket, theme.cardBorder, theme.shadow);
  drawText(g, state.title, safeLeft + 54, topY + topH / 2 + 0.5, 14, theme.ink, 'center', '900');
  drawPill(g, safeLeft + 98, topY + 6, 48, topH - 12, theme.soft);
  drawText(g, `Lv.${lv.level}`, safeLeft + 122, topY + topH / 2 + 0.5, 10, theme.accent, 'center', '800');

  const coinW = 82;
  const coinX = W - rightSafe - coinW;
  drawPill(g, coinX, topY, coinW, topH, theme.ticket, theme.cardBorder, theme.shadow);
  drawCoinIcon(g, coinX + 16, topY + topH / 2, 9.5);
  drawText(g, String(saveStore.data.coins), coinX + 50, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');

  // ── 4. 底部三标签导航栏（柜台营业 / 手作配方 / 小店装潢） ──
  const barX = safeLeft, barW = W - safeLeft - safeRight;
  drawArtisanCard(g, barX, tabBarY, barW, tabBarH, 24, theme, theme.ticket);
  const tabs = [
    ['counter', 'shop', '柜台营业'],
    ['recipes', 'recipe', '手作配方'],
    ['studio', 'studio', '小店装潢'],
  ];
  const tw = (barW - 12) / tabs.length;
  for (let i = 0; i < tabs.length; i++) {
    const [id, icon, label] = tabs[i];
    const tx = barX + 6 + i * tw;
    const on = state.homeTab === id;
    if (on) drawPill(g, tx + 6, tabBarY + 7, tw - 12, tabBarH - 14, theme.soft);
    const fg = on ? theme.accent : theme.sub;
    drawIcon(g, icon, tx + tw / 2, tabBarY + 23, 19, fg);
    drawText(g, label, tx + tw / 2, tabBarY + 46, 11, fg, 'center', on ? '800' : '600');
    addHit(`tab_${id}`, tx, tabBarY, tw, tabBarH, () => actions.switchHomeTab(id));
  }

  if (state.unlockModalToy) {
    drawUnlockModal(ctx, state.unlockModalToy);
  }
}

function drawCounterTab(ctx, pad, cw, y) {
  const { g, theme, saveStore, launchToys, thumbs, addHit, pressedId, actions } = ctx;

  // ── 1. 当前顾客点单纸票（原创轻营业核心入口） ──
  const ord = getCurrentOrder(saveStore.data.squeezeRounds || 0);
  const ordH = 148;
  drawOrderTicket(g, pad, y, cw, ordH, theme);

  drawText(g, `订单 #${String(ord.orderNo).padStart(2, '0')} · ${ord.customer.name}来访`, pad + 14, y + 18, 12, theme.accent, 'left', '800');
  drawText(g, '+10 金币', pad + cw - 14, y + 18, 11, theme.secondary, 'right', '800');

  drawCustomerAvatar(g, ord.customer, pad + 38, y + 74, 24, false);
  drawText(g, ord.title, pad + 72, y + 58, 15, theme.ink, 'left', '900');
  drawText(g, ord.speech.slice(0, 18) + (ord.speech.length > 18 ? '…' : ''), pad + 72, y + 79, 11, theme.sub, 'left', '600');

  drawCraftButton(g, pad + 14, y + 104, cw - 28, 34, 17, {
    topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
    text: `接待 ${ord.customer.name} · 开始制作`, fontSize: 13, pressed: pressedId === 'accept_order',
  });
  addHit('accept_order', pad + 14, y + 104, cw - 28, 38, () => actions.startOrder(ord));
  y += ordH + 14;

  // ── 2. 今日免费试吃 + 蜡封周印章 ──
  const daily = getDailyTaste();
  const st = saveStore.getWeekStampStatus();
  const dailyH = st.canClaim ? 124 : 90;
  drawArtisanCard(g, pad, y, cw, dailyH, 20, theme, theme.ticket);

  drawPill(g, pad + 14, y + 12, 82, 20, theme.secondary);
  drawText(g, st.todayDone ? '今日已盖章' : '今日免费试吃', pad + 55, y + 22, 10, '#fff', 'center', '800');
  drawText(g, `${daily.title} · ${daily.subtitle}`, pad + 14, y + 46, 12, theme.ink, 'left', '800');
  drawText(g, `本周印章 ${st.count}/${st.target}（任意3天换金箔券）`, pad + 14, y + 69, 11, theme.sub, 'left', '600');

  drawCraftButton(g, pad + cw - 82, y + 16, 68, 32, 16, {
    topColor: '#76c9a0', botColor: theme.secondary, lipColor: theme.secondaryDark,
    text: st.todayDone ? '再试' : '试吃', fontSize: 12, pressed: pressedId === 'daily_play',
  });
  addHit('daily_play', pad + cw - 82, y + 16, 68, 36, () => actions.playDailyTaste(daily));

  if (st.canClaim) {
    const cy = y + 86;
    drawCraftButton(g, pad + 14, cy, 124, 28, 14, {
      topColor: '#ffd166', botColor: '#f0a52b', lipColor: '#c97800',
      text: '领金箔体验券', fontSize: 11, pressed: pressedId === 'claim_gold',
    });
    addHit('claim_gold', pad + 14, cy, 124, 32, () => actions.claimWeekly('gold'));
  }
  y += dailyH + 16;

  // ── 3. 自由解压展柜（首发 8 款） ──
  const codex = saveStore.getLaunchCodexProgress();
  drawText(g, '自由解压展柜', pad + 2, y + 8, 15, theme.ink, 'left', '900');
  drawText(g, `已收录 ${codex.owned}/${codex.total}`, pad + cw - 2, y + 8, 12, theme.sub, 'right', '700');
  y += 28;

  const cols = ctx.W > 680 ? 4 : ctx.W > 480 ? 3 : 2;
  const gap = 12, cardW = (cw - gap * (cols - 1)) / cols, cardH = cardW + 52;
  for (let i = 0; i < launchToys.length; i++) {
    const t = launchToys[i];
    const col = i % cols, row = (i / cols) | 0;
    const cx = pad + col * (cardW + gap);
    const cy = y + row * (cardH + gap);
    if (cy + cardH < ctx._clipTop - 20 || cy > ctx._clipBot + 20) continue;
    const unlocked = saveStore.isToyUnlocked(t.id);

    drawArtisanCard(g, cx, cy, cardW, cardH, 20, theme, theme.ticket);

    const imgPad = 8, imgS = cardW - imgPad * 2;
    rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 14);
    g.fillStyle = theme.soft;
    g.fill();

    const im = thumbs[t.id];
    if (im) {
      g.save();
      rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 14);
      g.clip();
      if (!unlocked) g.globalAlpha = 0.5;
      g.drawImage(im, cx + imgPad, cy + imgPad, imgS, imgS);
      g.restore();
    }

    const tag = TOY_TAG[t.id] || '手作脆皮';
    drawPill(g, cx + 12, cy + 12, 56, 20, 'rgba(255,252,247,0.92)', theme.cardBorder);
    drawText(g, tag, cx + 40, cy + 22, 10, theme.accent, 'center', '800');

    drawText(g, t.name, cx + cardW / 2, cy + imgS + 22, 14, theme.ink, 'center', '800');
    if (!unlocked) {
      const pw = 84, ph = 24, px = cx + (cardW - pw) / 2, py = cy + imgS + 34;
      drawPill(g, px, py, pw, ph, theme.accent);
      drawCoinIcon(g, px + 14, py + ph / 2, 6.5);
      drawText(g, `${t.price} 解锁`, px + 49, py + ph / 2 + 0.5, 11, '#fff', 'center', '800');
    } else {
      const playedTimes = saveStore.data.played[t.id] || 0;
      drawText(g, playedTimes > 0 ? `自由捏 ${playedTimes} 次` : '点击自由捏', cx + cardW / 2, cy + imgS + 43, 11, theme.sub, 'center', '600');
    }

    addHit(`toy_${t.id}`, cx, cy, cardW, cardH, () => actions.onToyCardTap(t));
  }

  return y + Math.ceil(launchToys.length / cols) * (cardH + gap) + 10;
}

function drawRecipesTab(ctx, pad, cw, y) {
  const { g, theme, saveStore, addHit, pressedId, actions } = ctx;

  drawArtisanCard(g, pad, y, cw, 102, 22, theme, theme.ticket);
  drawText(g, '三步淋蜡手作台', pad + 16, y + 28, 17, theme.ink, 'left', '900');
  drawText(g, `①挑内芯 → ②蘸热蜡 → ③速冻开捏 · 金箔券余 ${saveStore.data.goldFoilTrials} 张`, pad + 16, y + 50, 11, theme.sub, 'left', '600');
  drawCraftButton(g, pad + 16, y + 62, cw - 32, 30, 15, {
    topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
    text: '进入淋蜡手作台', fontSize: 12, pressed: pressedId === 'open_ws_tab',
  });
  addHit('open_ws_tab', pad + 16, y + 62, cw - 32, 34, actions.openWorkshopFromHome);
  y += 118;

  drawText(g, `我的手作配方簿 (${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES})`, pad + 2, y + 8, 15, theme.ink, 'left', '900');
  y += 28;

  for (let i = 0; i < MAX_LOCAL_RECIPES; i++) {
    const r = saveStore.data.recipes[i];
    const rh = 86;
    drawArtisanCard(g, pad, y, cw, rh, 20, theme, theme.ticket);

    if (!r) {
      drawText(g, `+ 手作配方槽位 ${i + 1}${i === 0 ? '（免费）' : ''}`, pad + cw / 2, y + rh / 2, 13, theme.sub, 'center', '700');
      addHit(`empty_slot_${i}`, pad, y, cw, rh, actions.openWorkshopFromHome);
    } else {
      const cx = pad + 38, cy = y + rh / 2;
      g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2);
      g.fillStyle = r.waxColor || '#fffaf5'; g.fill();
      g.strokeStyle = theme.cardBorder; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fillStyle = r.coreColor || '#ff96b2'; g.fill();

      drawText(g, formatRecipeLabel(r), pad + 72, y + 30, 14, theme.ink, 'left', '800');
      const trayTxt = r.trayKind === 'wood' ? '胡桃木盘' : r.trayKind === 'silicone' ? '硅胶垫' : '釉面瓷盘';
      const coreTxt = r.coreStyle === 'burst' ? '爆浆流心' : r.coreStyle === 'marble' ? '大理石纹' : '纯色软泥';
      drawText(g, `${coreTxt} · ${trayTxt}`, pad + 72, y + 52, 11, theme.sub, 'left', '600');

      drawCraftButton(g, pad + cw - 122, y + 24, 56, 34, 17, {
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

function drawStudioTab(ctx, pad, cw, y) {
  const { g, theme, state, saveStore, addHit, actions } = ctx;
  const codex = saveStore.getLaunchCodexProgress();
  const lv = getShopLevel(saveStore.data.squeezeRounds || 0);

  drawArtisanCard(g, pad, y, cw, 96, 22, theme, theme.ticket);
  drawText(g, `Lv.${lv.level} ${lv.title}`, pad + 16, y + 26, 16, theme.ink, 'left', '900');
  drawText(g, `累计接待 ${saveStore.data.squeezeRounds} 单 · 展柜收录 ${codex.owned}/${codex.total}`, pad + 16, y + 48, 11, theme.sub, 'left', '600');
  const pbW = cw - 32, pbY = y + 68;
  drawPill(g, pad + 16, pbY, pbW, 12, theme.soft);
  const ratio = codex.total ? codex.owned / codex.total : 0;
  if (ratio > 0) drawPill(g, pad + 16, pbY, Math.max(12, Math.round(pbW * ratio)), 12, theme.secondary);
  y += 112;

  drawArtisanCard(g, pad, y, cw, 108, 22, theme, theme.ticket);
  drawText(g, '小店装潢风格（实时同步 3D 棚拍）', pad + 16, y + 26, 14, theme.ink, 'left', '900');
  const thList = Object.values(ARTISAN_THEMES);
  const bw = (cw - 32 - 16) / thList.length;
  for (let i = 0; i < thList.length; i++) {
    const th = thList[i];
    const bx = pad + 16 + i * (bw + 8);
    const on = saveStore.data.theme === th.id;
    drawPill(g, bx, y + 48, bw, 42, on ? th.accent : th.soft, on ? th.accentDark : th.cardBorder);
    drawText(g, th.name, bx + bw / 2, y + 69, 12, on ? '#fff' : th.ink, 'center', '800');
    addHit(`theme_${th.id}`, bx, y + 48, bw, 42, () => actions.setTheme(th.id));
  }
  y += 124;

  drawArtisanCard(g, pad, y, cw, 148, 22, theme, theme.ticket);
  drawText(g, '画质与触感设置', pad + 16, y + 26, 14, theme.ink, 'left', '900');

  const qOpts = [['low', '流畅省电'], ['mid', '均衡标准'], ['high', '高清质感']];
  const qw = (cw - 32 - 16) / 3;
  for (let i = 0; i < qOpts.length; i++) {
    const [val, label] = qOpts[i];
    const bx = pad + 16 + i * (qw + 8);
    const on = state.qualityTier === val;
    drawPill(g, bx, y + 48, qw, 34, on ? theme.accent : theme.soft);
    drawText(g, label, bx + qw / 2, y + 65, 12, on ? '#fff' : theme.ink, 'center', '700');
    addHit(`qual_${val}`, bx, y + 48, qw, 34, () => actions.setQuality(val));
  }

  const swW = (cw - 40) / 2;
  drawPill(g, pad + 16, y + 96, swW, 36, saveStore.data.sound ? theme.soft : 'rgba(77,51,38,0.06)');
  drawText(g, saveStore.data.sound ? 'ASMR 音效：开' : 'ASMR 音效：关', pad + 16 + swW / 2, y + 114, 12, saveStore.data.sound ? theme.accent : theme.sub, 'center', '800');
  addHit('set_sound', pad + 16, y + 96, swW, 36, actions.toggleSound);

  drawPill(g, pad + 24 + swW, y + 96, swW, 36, saveStore.data.vibrate ? theme.soft : 'rgba(77,51,38,0.06)');
  drawText(g, saveStore.data.vibrate ? '破壳轻振：开' : '破壳轻振：关', pad + 24 + swW + swW / 2, y + 114, 12, saveStore.data.vibrate ? theme.accent : theme.sub, 'center', '800');
  addHit('set_vib', pad + 24 + swW, y + 96, swW, 36, actions.toggleVibrate);

  return y + 168;
}

function drawUnlockModal(ctx, toy) {
  const { g, W, H, theme, saveStore, thumbs, addHit, pressedId, actions } = ctx;
  g.fillStyle = 'rgba(46,30,22,0.46)';
  g.fillRect(0, 0, W, H);

  const mw = Math.min(W - 40, 316), mh = 312;
  const mx = (W - mw) / 2, my = (H - mh) / 2;
  drawArtisanCard(g, mx, my, mw, mh, 26, theme, theme.ticket);

  const imgS = 122, ix = mx + (mw - imgS) / 2, iy = my + 24;
  rrect(g, ix, iy, imgS, imgS, 18);
  g.fillStyle = theme.soft;
  g.fill();
  const im = thumbs[toy.id];
  if (im) {
    g.save();
    rrect(g, ix, iy, imgS, imgS, 18);
    g.clip();
    g.drawImage(im, ix, iy, imgS, imgS);
    g.restore();
  }

  drawText(g, toy.name, W / 2, iy + imgS + 24, 18, theme.ink, 'center', '900');
  drawText(g, toy.desc || '手作脆皮解压新作', W / 2, iy + imgS + 46, 12, theme.sub, 'center', '600');

  const canBuy = saveStore.data.coins >= toy.price;
  drawText(
    g,
    canBuy ? `当前余额 ${saveStore.data.coins} 金币，可直接上架展柜` : `还差 ${toy.price - saveStore.data.coins} 金币（完成订单每次 +10）`,
    W / 2, iy + imgS + 70, 11, canBuy ? theme.secondary : theme.accent, 'center', '700'
  );

  const by = my + mh - 56, bw = (mw - 44) / 2;
  drawCraftButton(g, mx + 16, by, bw, 38, 19, {
    topColor: '#f5ece3', botColor: '#e6d6c6', lipColor: '#ccb7a3',
    text: '再逛逛', textColor: theme.ink, fontSize: 13, pressed: pressedId === 'modal_cancel',
  });
  addHit('modal_cancel', mx + 16, by, bw, 42, actions.closeUnlockModal);

  drawCraftButton(g, mx + 28 + bw, by, bw, 38, 19, {
    topColor: canBuy ? theme.accentLight : '#d7ccc2',
    botColor: canBuy ? theme.accent : '#bfb2a6',
    lipColor: canBuy ? theme.accentDark : '#a39589',
    text: `${toy.price} 币上架`, textColor: '#fff', fontSize: 13,
    pressed: pressedId === 'modal_buy', disabled: !canBuy,
  });
  addHit('modal_buy', mx + 28 + bw, by, bw, 42, () => actions.confirmUnlockToy(toy));
}
