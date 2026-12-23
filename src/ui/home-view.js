// 《咔嚓捏捏铺》原创手绘治愈小店实景主界面
// 全屏手绘甜品工坊场景（shop-bg.jpg）+ 柜台前手绘小动物顾客对话气泡 + 底部实木工位入口
// 玻璃展柜（8款）、手作配方簿、小店设置以精致居中小店抽屉卡片弹出，彻底告别大白块表单风。
import {
  ARTISAN_THEMES,
  rrect,
  drawText,
  drawArtisanCard,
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

function drawCoverImage(g, img, W, H) {
  const ir = img.width / img.height;
  const cr = W / H;
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (cr > ir) {
    sh = img.width / cr;
    sy = (img.height - sh) * 0.55;
  } else {
    sw = img.height * cr;
    sx = (img.width - sw) * 0.5;
  }
  g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
}

export function drawHomeView(ctx) {
  const {
    g, W, H, topY, topH, safeLeft, safeRight, rightSafe, botPad, theme, state,
    saveStore, art, addHit, pressedId, actions,
  } = ctx;

  // ── 1. 全屏手绘治愈小店背景（优先使用预缩放 1:1 缓存画布，零逐帧缩放开销） ──
  if (art.shopBgCache) {
    g.drawImage(art.shopBgCache, 0, 0, W, H);
    const topShade = g.createLinearGradient(0, 0, 0, topY + topH + 28);
    topShade.addColorStop(0, 'rgba(46,24,14,0.28)');
    topShade.addColorStop(1, 'rgba(46,24,14,0)');
    g.fillStyle = topShade;
    g.fillRect(0, 0, W, topY + topH + 28);
  } else if (art.shopBg && art.shopBg.width > 0) {
    drawCoverImage(g, art.shopBg, W, H);
  } else {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bg[0]);
    bg.addColorStop(1, theme.bg[2]);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
  }

  // ── 2. 顶部悬浮木质小店招牌 + 金币 + 设置 ──
  const lv = getShopLevel(saveStore.data.squeezeRounds || 0);
  drawPill(g, safeLeft, topY, 162, topH, theme.ticket, '#d9bfa5', 'rgba(60,34,18,0.22)');
  drawText(g, state.title, safeLeft + 56, topY + topH / 2 + 0.5, 14, theme.ink, 'center', '900');
  drawPill(g, safeLeft + 102, topY + 6, 52, topH - 12, theme.soft);
  drawText(g, `Lv.${lv.level}`, safeLeft + 128, topY + topH / 2 + 0.5, 10, theme.accent, 'center', '800');

  const setW = topH;
  const setX = W - rightSafe - setW;
  drawPill(g, setX, topY, setW, topH, theme.ticket, '#d9bfa5', 'rgba(60,34,18,0.22)');
  drawIcon(g, 'studio', setX + setW / 2, topY + topH / 2, 16, theme.ink);
  addHit('open_studio', setX, topY, setW, topH, () => actions.switchHomeTab(state.homeTab === 'studio' ? 'counter' : 'studio'));

  const coinW = 82;
  const coinX = setX - coinW - 8;
  drawPill(g, coinX, topY, coinW, topH, theme.ticket, '#d9bfa5', 'rgba(60,34,18,0.22)');
  drawCoinIcon(g, coinX + 16, topY + topH / 2, 9.5);
  drawText(g, String(saveStore.data.coins), coinX + 50, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');

  // ── 3. 主场景柜台中央：手绘小动物顾客 + 漫画点单气泡（绝不拉伸成大白条！） ──
  const isLand = W > H;
  const dockH = 62;
  const dockY = H - botPad - dockH;

  if (state.homeTab === 'counter') {
    const ord = getCurrentOrder(saveStore.data.squeezeRounds || 0);
    const daily = getDailyTaste();
    const st = saveStore.getWeekStampStatus();

    const cardW = Math.min(isLand ? 420 : W - safeLeft - safeRight - 8, 396);
    const cardH = isLand ? 164 : 210;
    const cardX = (W - cardW) / 2;
    const cardY = isLand
      ? Math.max(topY + topH + 16, (dockY + topY + topH - cardH) / 2)
      : Math.max(topY + topH + 34, H * 0.34);

    // 顾客立在卡片上方/左侧，营造「站在木柜台对面点单」的真实游戏感
    if (isLand) {
      drawArtisanCard(g, cardX, cardY, cardW, cardH, 24, theme, 'rgba(255,252,247,0.94)');
      drawCustomerAvatar(g, ord.customer, cardX + 54, cardY + 64, 38, false, art.customerSheet);
      drawPill(g, cardX + 20, cardY + 110, 68, 22, theme.soft);
      drawText(g, ord.customer.name, cardX + 54, cardY + 121, 10, theme.accent, 'center', '800');

      const tx = cardX + 108;
      drawPill(g, tx, cardY + 16, 86, 20, theme.soft);
      drawText(g, `订单 #${String(ord.orderNo).padStart(2, '0')}`, tx + 43, cardY + 26, 10, theme.accent, 'center', '800');
      drawText(g, '+10 金币', cardX + cardW - 18, cardY + 26, 11, theme.secondary, 'right', '800');

      drawText(g, ord.title, tx, cardY + 54, 16, theme.ink, 'left', '900');
      drawText(g, ord.speech.slice(0, 17) + (ord.speech.length > 17 ? '…' : ''), tx, cardY + 78, 11, theme.sub, 'left', '600');

      drawCraftButton(g, tx, cardY + 104, cardW - 126, 40, 20, {
        topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
        text: '接待点单 · 开始捏', fontSize: 13, pressed: pressedId === 'accept_order',
      });
      addHit('accept_order', tx, cardY + 104, cardW - 126, 44, () => actions.startOrder(ord));
    } else {
      // 竖屏：大号手绘小动物立在柜台卡片顶部，超治愈！
      drawArtisanCard(g, cardX, cardY + 28, cardW, cardH - 28, 24, theme, 'rgba(255,252,247,0.95)');
      drawCustomerAvatar(g, ord.customer, W / 2, cardY + 24, 42, false, art.customerSheet);

      drawPill(g, cardX + 16, cardY + 42, 74, 20, theme.soft);
      drawText(g, `订单 #${String(ord.orderNo).padStart(2, '0')}`, cardX + 53, cardY + 52, 10, theme.accent, 'center', '800');
      drawText(g, '+10 金币', cardX + cardW - 16, cardY + 52, 11, theme.secondary, 'right', '800');

      drawText(g, `${ord.customer.name} · ${ord.title}`, W / 2, cardY + 84, 16, theme.ink, 'center', '900');
      drawText(g, `“${ord.speech}”`, W / 2, cardY + 108, 11, theme.sub, 'center', '600');

      drawCraftButton(g, cardX + 20, cardY + 132, cardW - 40, 42, 21, {
        topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
        text: `接待 ${ord.customer.name} · 开始捏`, fontSize: 14, pressed: pressedId === 'accept_order',
      });
      addHit('accept_order', cardX + 20, cardY + 132, cardW - 40, 46, () => actions.startOrder(ord));

      // 今日特供小黑板胶囊（紧贴在点单卡下方）
      const dy = cardY + cardH + 14;
      drawArtisanCard(g, cardX, dy, cardW, 56, 18, theme, 'rgba(68,50,42,0.92)');
      drawText(g, `今日试吃 · ${daily.title}`, cardX + 16, dy + 20, 12, '#fff5e6', 'left', '800');
      drawText(g, `本周印章 ${st.count}/${st.target}（集满3枚换金箔）`, cardX + 16, dy + 40, 10, '#e3cbb5', 'left', '600');
      drawCraftButton(g, cardX + cardW - 84, dy + 11, 70, 32, 16, {
        topColor: st.canClaim ? '#ffd166' : '#76c9a0',
        botColor: st.canClaim ? '#f0a52b' : theme.secondary,
        lipColor: st.canClaim ? '#c97800' : theme.secondaryDark,
        text: st.canClaim ? '领金箔' : '试吃', fontSize: 11, pressed: pressedId === 'daily_play',
      });
      addHit('daily_play', cardX + cardW - 84, dy + 11, 70, 36, () => {
        if (st.canClaim) actions.claimWeekly('gold');
        else actions.playDailyTaste(daily);
      });
    }
  } else {
    // 弹出式精致居中木框抽屉（玻璃展柜 / 手作配方簿 / 小店装潢）
    drawSubDrawerModal(ctx, dockY);
  }

  // ── 4. 底部实木工位快捷坞（4 个紧凑游戏入口，居中不拉伸） ──
  const dockW = Math.min(W - safeLeft - safeRight, 460);
  const dockX = (W - dockW) / 2;
  drawArtisanCard(g, dockX, dockY, dockW, dockH, 24, theme, 'rgba(255,252,247,0.96)');

  const stations = [
    ['counter', 'shop', '柜台'],
    ['shelf', 'studio', `展柜(${ctx.launchToys.length})`],
    ['workshop', 'wand', '淋蜡台'],
    ['recipes', 'recipe', '配方簿'],
  ];
  const sw = (dockW - 16) / stations.length;
  for (let i = 0; i < stations.length; i++) {
    const [id, icon, label] = stations[i];
    const sx = dockX + 8 + i * sw;
    const on = state.homeTab === id;
    if (on) drawPill(g, sx + 4, dockY + 7, sw - 8, dockH - 14, theme.soft);
    const fg = on ? theme.accent : theme.ink;
    drawIcon(g, icon, sx + sw / 2, dockY + 23, 19, fg);
    drawText(g, label, sx + sw / 2, dockY + 46, 11, fg, 'center', on ? '800' : '700');
    addHit(`st_${id}`, sx, dockY, sw, dockH, () => {
      if (id === 'workshop') actions.openWorkshopFromHome();
      else actions.switchHomeTab(id);
    });
  }

  if (state.unlockModalToy) {
    drawUnlockModal(ctx, state.unlockModalToy);
  }
}

// ── 居中木框浮层抽屉：玻璃展柜 / 配方簿 / 小店装潢 ──
function drawSubDrawerModal(ctx, dockY) {
  const { g, W, H, topY, topH, safeLeft, safeRight, theme, state, saveStore, launchToys, thumbs, addHit, pressedId, actions } = ctx;
  g.fillStyle = 'rgba(42,26,18,0.42)';
  g.fillRect(0, 0, W, H);

  const mw = Math.min(W - safeLeft - safeRight, 580);
  const mx = (W - mw) / 2;
  const my = topY + topH + 12;
  const mh = Math.max(180, dockY - my - 10);

  drawArtisanCard(g, mx, my, mw, mh, 24, theme, theme.ticket);

  const titleMap = { shelf: `玻璃甜品展柜 · 全 ${launchToys.length} 款`, recipes: '我的手作配方簿', studio: '小店装潢与设置' };
  drawText(g, titleMap[state.homeTab] || '', mx + 18, my + 24, 15, theme.ink, 'left', '900');
  drawPill(g, mx + mw - 62, my + 11, 48, 26, theme.soft);
  drawText(g, '关闭', mx + mw - 38, my + 24, 11, theme.accent, 'center', '800');
  addHit('close_sub', mx + mw - 62, my + 11, 48, 26, () => actions.switchHomeTab('counter'));

  // 展柜顶部分类筛选胶囊（全部 / 脆皮 / 球皮 / 气泡 / 软泥）
  let clipTop = my + 46;
  if (state.homeTab === 'shelf') {
    const cats = [['all', '全部'], ['crisp', '脆皮'], ['ball', '球皮'], ['fizz', '气泡'], ['other', '趣味']];
    const fw = (mw - 28 - (cats.length - 1) * 6) / cats.length;
    for (let i = 0; i < cats.length; i++) {
      const [cid, clbl] = cats[i];
      const fx = mx + 14 + i * (fw + 6);
      const on = (state.shelfCat || 'all') === cid;
      drawPill(g, fx, my + 44, fw, 26, on ? theme.accent : theme.soft);
      drawText(g, clbl, fx + fw / 2, my + 57, 11, on ? '#fff' : theme.ink, 'center', '800');
      addHit(`cat_${cid}`, fx, my + 44, fw, 26, () => actions.setShelfCategory(cid));
    }
    clipTop = my + 78;
  }
  const clipH = mh - (clipTop - my) - 10;
  g.save();
  g.beginPath();
  g.rect(mx + 8, clipTop, mw - 16, clipH);
  g.clip();
  ctx._clipTop = clipTop;
  ctx._clipBot = clipTop + clipH;

  const pad = mx + 14, cw = mw - 28;
  let y = clipTop + 4 - state.scrollY;

  if (state.homeTab === 'shelf') {
    const activeCat = state.shelfCat || 'all';
    const filtered = activeCat === 'all' ? launchToys : launchToys.filter(t => t.category === activeCat);
    const cols = mw > 480 ? 4 : mw > 340 ? 3 : 2;
    const gap = 10, cardW = (cw - gap * (cols - 1)) / cols, cardH = cardW + 44;
    for (let i = 0; i < filtered.length; i++) {
      const t = filtered[i];
      const col = i % cols, row = (i / cols) | 0;
      const cx = pad + col * (cardW + gap), cy = y + row * (cardH + gap);
      if (cy + cardH < clipTop - 20 || cy > clipTop + clipH + 20) continue;
      const unlocked = saveStore.isToyUnlocked(t.id);

      drawArtisanCard(g, cx, cy, cardW, cardH, 16, theme, '#fff');
      const imgPad = 6, imgS = cardW - imgPad * 2;
      rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 12);
      g.fillStyle = theme.soft; g.fill();
      const im = thumbs[t.id];
      if (im) {
        g.save();
        rrect(g, cx + imgPad, cy + imgPad, imgS, imgS, 12);
        g.clip();
        if (!unlocked) g.globalAlpha = 0.5;
        g.drawImage(im, cx + imgPad, cy + imgPad, imgS, imgS);
        g.restore();
      }
      drawPill(g, cx + 10, cy + 10, 50, 18, 'rgba(255,252,247,0.92)');
      drawText(g, TOY_TAG[t.id] || '脆皮', cx + 35, cy + 19, 9, theme.accent, 'center', '800');
      drawText(g, t.name, cx + cardW / 2, cy + imgS + 18, 12, theme.ink, 'center', '800');
      if (!unlocked) {
        drawPill(g, cx + cardW / 2 - 34, cy + imgS + 28, 68, 20, theme.accent);
        drawText(g, `${t.price}币解锁`, cx + cardW / 2, cy + imgS + 38, 10, '#fff', 'center', '800');
      } else {
        drawText(g, '点击自由捏', cx + cardW / 2, cy + imgS + 36, 10, theme.sub, 'center', '600');
      }
      addHit(`toy_${t.id}`, cx, cy, cardW, cardH, () => actions.onToyCardTap(t));
    }
    y += Math.ceil(filtered.length / cols) * (cardH + gap) + 12;
  } else if (state.homeTab === 'recipes') {
    for (let i = 0; i < MAX_LOCAL_RECIPES; i++) {
      const r = saveStore.data.recipes[i];
      const rh = 72;
      drawArtisanCard(g, pad, y, cw, rh, 16, theme, '#fff');
      if (!r) {
        drawText(g, `+ 配方槽位 ${i + 1}（去淋蜡手作台保存）`, pad + cw / 2, y + rh / 2, 12, theme.sub, 'center', '700');
        addHit(`empty_slot_${i}`, pad, y, cw, rh, actions.openWorkshopFromHome);
      } else {
        g.beginPath(); g.arc(pad + 32, y + rh / 2, 18, 0, Math.PI * 2);
        g.fillStyle = r.waxColor || '#fffaf5'; g.fill();
        g.strokeStyle = theme.cardBorder; g.lineWidth = 1.5; g.stroke();
        g.beginPath(); g.arc(pad + 32, y + rh / 2, 10, 0, Math.PI * 2);
        g.fillStyle = r.coreColor || '#ff96b2'; g.fill();
        drawText(g, formatRecipeLabel(r), pad + 60, y + 26, 13, theme.ink, 'left', '800');
        drawText(g, r.trayKind === 'wood' ? '胡桃木盘' : r.trayKind === 'silicone' ? '硅胶垫' : '釉面瓷盘', pad + 60, y + 46, 10, theme.sub, 'left', '600');
        drawCraftButton(g, pad + cw - 114, y + 19, 52, 32, 16, {
          topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, text: '开捏', fontSize: 11, pressed: pressedId === `play_rec_${i}`,
        });
        addHit(`play_rec_${i}`, pad + cw - 114, y + 19, 52, 36, () => actions.playSavedRecipe(r));
        drawPill(g, pad + cw - 54, y + 20, 42, 32, theme.soft);
        drawIcon(g, 'share', pad + cw - 33, y + 36, 15, theme.accent);
        addHit(`share_rec_${i}`, pad + cw - 54, y + 20, 42, 32, () => actions.shareSavedRecipe(r));
      }
      y += rh + 10;
    }
  } else {
    // 小店装潢与设置
    drawText(g, '3D 工作台装潢风格', pad, y + 10, 12, theme.sub, 'left', '700');
    const thList = Object.values(ARTISAN_THEMES);
    const bw = (cw - 16) / thList.length;
    for (let i = 0; i < thList.length; i++) {
      const th = thList[i], bx = pad + i * (bw + 8), on = saveStore.data.theme === th.id;
      drawPill(g, bx, y + 26, bw, 36, on ? th.accent : th.soft, on ? th.accentDark : th.cardBorder);
      drawText(g, th.name, bx + bw / 2, y + 44, 11, on ? '#fff' : th.ink, 'center', '800');
      addHit(`theme_${th.id}`, bx, y + 26, bw, 36, () => actions.setTheme(th.id));
    }
    y += 78;

    drawText(g, '画质性能分档', pad, y + 10, 12, theme.sub, 'left', '700');
    const qOpts = [['low', '流畅省电'], ['mid', '均衡标准'], ['high', '高清质感']];
    for (let i = 0; i < qOpts.length; i++) {
      const [val, label] = qOpts[i], bx = pad + i * (bw + 8), on = state.qualityTier === val;
      drawPill(g, bx, y + 26, bw, 34, on ? theme.accent : theme.soft);
      drawText(g, label, bx + bw / 2, y + 43, 11, on ? '#fff' : theme.ink, 'center', '700');
      addHit(`qual_${val}`, bx, y + 26, bw, 34, () => actions.setQuality(val));
    }
    y += 76;

    const hw = (cw - 10) / 2;
    drawPill(g, pad, y + 8, hw, 36, saveStore.data.sound ? theme.soft : 'rgba(77,51,38,0.06)');
    drawText(g, saveStore.data.sound ? 'ASMR 音效：开' : 'ASMR 音效：关', pad + hw / 2, y + 26, 12, saveStore.data.sound ? theme.accent : theme.sub, 'center', '800');
    addHit('set_sound', pad, y + 8, hw, 36, actions.toggleSound);

    drawPill(g, pad + hw + 10, y + 8, hw, 36, saveStore.data.vibrate ? theme.soft : 'rgba(77,51,38,0.06)');
    drawText(g, saveStore.data.vibrate ? '破壳轻振：开' : '破壳轻振：关', pad + hw + 10 + hw / 2, y + 26, 12, saveStore.data.vibrate ? theme.accent : theme.sub, 'center', '800');
    addHit('set_vib', pad + hw + 10, y + 8, hw, 36, actions.toggleVibrate);
    y += 58;
  }

  state.maxScroll = Math.max(0, (y + state.scrollY + 12) - (clipTop + clipH));
  g.restore();
}

function drawUnlockModal(ctx, toy) {
  const { g, W, H, theme, saveStore, thumbs, addHit, pressedId, actions } = ctx;
  g.fillStyle = 'rgba(46,30,22,0.52)';
  g.fillRect(0, 0, W, H);

  const mw = Math.min(W - 40, 312), mh = 304;
  const mx = (W - mw) / 2, my = (H - mh) / 2;
  drawArtisanCard(g, mx, my, mw, mh, 24, theme, theme.ticket);

  const imgS = 116, ix = mx + (mw - imgS) / 2, iy = my + 22;
  rrect(g, ix, iy, imgS, imgS, 18);
  g.fillStyle = theme.soft; g.fill();
  const im = thumbs[toy.id];
  if (im) {
    g.save();
    rrect(g, ix, iy, imgS, imgS, 18);
    g.clip();
    g.drawImage(im, ix, iy, imgS, imgS);
    g.restore();
  }

  drawText(g, toy.name, W / 2, iy + imgS + 22, 17, theme.ink, 'center', '900');
  drawText(g, toy.desc || '手作脆皮解压新作', W / 2, iy + imgS + 44, 11, theme.sub, 'center', '600');

  const canBuy = saveStore.data.coins >= toy.price;
  drawText(g, canBuy ? `余额 ${saveStore.data.coins} 金币，可立即上架` : `还差 ${toy.price - saveStore.data.coins} 金币（完成订单 +10）`, W / 2, iy + imgS + 66, 11, canBuy ? theme.secondary : theme.accent, 'center', '700');

  const by = my + mh - 54, bw = (mw - 42) / 2;
  drawCraftButton(g, mx + 16, by, bw, 36, 18, {
    topColor: '#f5ece3', botColor: '#e6d6c6', lipColor: '#ccb7a3', text: '再逛逛', textColor: theme.ink, fontSize: 12, pressed: pressedId === 'modal_cancel',
  });
  addHit('modal_cancel', mx + 16, by, bw, 40, actions.closeUnlockModal);

  drawCraftButton(g, mx + 26 + bw, by, bw, 36, 18, {
    topColor: canBuy ? theme.accentLight : '#d7ccc2',
    botColor: canBuy ? theme.accent : '#bfb2a6',
    lipColor: canBuy ? theme.accentDark : '#a39589',
    text: `${toy.price} 币上架`, textColor: '#fff', fontSize: 12, pressed: pressedId === 'modal_buy', disabled: !canBuy,
  });
  addHit('modal_buy', mx + 26 + bw, by, bw, 40, () => actions.confirmUnlockToy(toy));
}
