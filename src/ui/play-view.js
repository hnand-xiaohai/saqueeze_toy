// 《咔嚓捏捏铺》原创游玩操作台 + 顾客订单纸条 + 三步淋蜡手作台
// 竖屏单手优先，同时完整兼容横屏与 iPhone 灵动岛四边安全区。
import {
  rrect,
  drawText,
  drawArtisanCard,
  drawCraftButton,
  drawPill,
  drawCoinIcon,
  drawCustomerAvatar,
  drawIcon,
} from './artisan-kit.js';
import { RECIPE_WHITELIST, MAX_LOCAL_RECIPES } from '../game/save.js';

const TOOLS = [
  ['poke', '戳'],
  ['pinch', '捏'],
  ['palm', '压'],
  ['peel', '剥'],
];

export function drawPlayStage(ctx) {
  const {
    g, W, H, topY, topH, safeLeft, safeRight, rightSafe, botPad, theme, state, nie,
    saveStore, rewardedAd, art, addHit, pressedId, actions,
  } = ctx;

  const isLand = W > H;

  // ── 1. 顶栏（严格避让灵动岛与微信右上角胶囊） ──
  const backW = 86;
  drawPill(g, safeLeft, topY, backW, topH, theme.card, theme.cardBorder, theme.shadow);
  drawIcon(g, 'shop', safeLeft + 17, topY + topH / 2, 16, theme.accent);
  drawText(g, '回柜台', safeLeft + 51, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');
  addHit('play_back', safeLeft, topY, backW, topH, actions.goHome);

  const soundW = topH;
  const soundX = W - rightSafe - soundW;
  drawPill(g, soundX, topY, soundW, topH, theme.card, theme.cardBorder, theme.shadow);
  drawIcon(g, saveStore.data.sound ? 'soundOn' : 'soundOff', soundX + soundW / 2, topY + topH / 2, 16, theme.ink);
  addHit('play_sound', soundX, topY, soundW, topH, actions.toggleSound);

  const coinW = 76;
  const coinX = soundX - coinW - 8;
  drawPill(g, coinX, topY, coinW, topH, theme.card, theme.cardBorder, theme.shadow);
  drawCoinIcon(g, coinX + 16, topY + topH / 2, 9);
  drawText(g, String(saveStore.data.coins), coinX + 47, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');

  // ── 2. 若打开三步淋蜡手作台，直接绘制实时 3D 预览抽屉 ──
  if (state.workshopOpen) {
    drawThreeStepWorkshop(ctx);
    return;
  }

  // ── 3. 顶部核心信息区：顾客订单纸条（营业模式）或自由解压标题条 ──
  const deg = Math.round(nie.PRO.tempC);
  const mode = nie.PRO.tempMode;
  const tempBg = mode === 'chilled' ? theme.iceSoft : mode === 'warm' ? theme.warmSoft : theme.soft;
  const tempCol = mode === 'chilled' ? theme.ice : mode === 'warm' ? theme.warm : theme.ink;
  const tempIcon = mode === 'chilled' ? 'snow' : mode === 'warm' ? 'flame' : 'sun';
  const tempText = mode === 'chilled' ? `冰脆 ${deg}°C` : mode === 'warm' ? `捂热 ${deg}°C` : `室温 ${deg}°C`;

  const pct = Math.max(0, Math.min(100, state.curPct));
  const ord = state.activeOrder;

  if (ord && !isLand) {
    // 竖屏原创顾客订单纸条（可爱头像 + 点单气泡 + 目标进度条）
    const cardX = safeLeft, cardW = W - safeLeft - safeRight, cardY = topY + topH + 12, cardH = 74;
    drawArtisanCard(g, cardX, cardY, cardW, cardH, 20, theme, theme.ticket);

    drawCustomerAvatar(g, ord.customer, cardX + 32, cardY + cardH / 2, 22, state.orderJustCompleted, art.customerSheet);

    const tx = cardX + 62;
    drawText(g, `${ord.customer.name} · ${ord.title}`, tx, cardY + 20, 13, theme.ink, 'left', '900');

    // 右上角可点击温度徽章
    const pw = 76, ph = 22, px = cardX + cardW - pw - 10, py = cardY + 9;
    drawPill(g, px, py, pw, ph, tempBg, theme.cardBorder);
    drawIcon(g, tempIcon, px + 12, py + ph / 2, 12, tempCol);
    drawText(g, tempText, px + 46, py + ph / 2 + 0.5, 10, tempCol, 'center', '800');
    addHit('play_temp_badge', px, py, pw, ph, actions.cycleTemp);

    drawText(g, ord.tip, tx, cardY + 39, 11, theme.sub, 'left', '600');

    // 订单目标进度条
    const bw = cardW - 76, bh = 14, by = cardY + 52;
    drawPill(g, tx, by, bw, bh, theme.soft);
    const ratio = Math.min(1, pct / (ord.targetPct || 80));
    if (ratio > 0) {
      drawPill(g, tx + 1, by + 1, Math.max(14, Math.round((bw - 2) * ratio)), bh - 2, ratio >= 1 ? theme.secondary : theme.accent);
    }
    drawText(g, ratio >= 1 ? '目标已达成!' : `${pct}% / ${ord.targetPct}%`, tx + bw / 2, by + bh / 2 + 0.5, 10, ratio >= 0.65 ? '#fff' : theme.ink, 'center', '800');
  } else {
    // 自由解压模式或横屏单行模式
    const rowY = isLand ? topY + topH / 2 : topY + topH + 26;
    const titleStr = ord ? `${ord.customer.name}：${ord.title}` : state.curTitle;
    g.font = `900 ${isLand ? 14 : 17}px -apple-system,"PingFang SC",sans-serif`;
    const tw = g.measureText(titleStr).width;
    const pw = 80, gap = 8;
    const progW = isLand ? 68 : 0;
    const totalW = tw + pw + gap + (progW ? progW + gap : 0);
    const sx = (W - totalW) / 2;

    drawText(g, titleStr, sx + tw / 2, rowY, isLand ? 14 : 17, theme.ink, 'center', '900');

    const px = sx + tw + gap, py = rowY - 12;
    drawPill(g, px, py, pw, 24, tempBg, theme.cardBorder);
    drawIcon(g, tempIcon, px + 13, rowY, 12, tempCol);
    drawText(g, tempText, px + 48, rowY + 0.5, 10, tempCol, 'center', '800');
    addHit('play_temp_badge', px, py, pw, 24, actions.cycleTemp);

    if (isLand) {
      const lx = px + pw + gap;
      const target = ord ? (ord.targetPct || 80) : 100;
      const ratio = Math.min(1, pct / target);
      drawPill(g, lx, py, progW, 24, theme.card, theme.cardBorder);
      if (ratio > 0) {
        drawPill(g, lx + 2, py + 2, Math.max(12, Math.round((progW - 4) * ratio)), 20, ratio >= 1 ? theme.secondary : theme.accent);
      }
      drawText(g, ord ? `${pct}/${target}%` : `${pct}%`, lx + progW / 2, rowY + 0.5, 10, ratio >= 0.65 ? '#fff' : theme.ink, 'center', '800');
    } else {
      const barW = 186, barH = 20, barX = (W - barW) / 2, barY = rowY + 20;
      drawPill(g, barX, barY, barW, barH, theme.card, theme.cardBorder, theme.shadow);
      if (pct > 0) {
        drawPill(g, barX + 2, barY + 2, Math.max(16, Math.round(((barW - 4) * pct) / 100)), barH - 4, pct >= 96 ? theme.secondary : theme.accent);
      }
      const progTxt = state.curIsWax ? (pct >= 96 ? '全碎达成!' : `脆壳碎裂 ${pct}%`) : (pct >= 100 ? '揉捏达成!' : `揉捏进度 ${pct}%`);
      drawText(g, progTxt, W / 2, barY + barH / 2 + 0.5, 11, pct >= 65 ? '#fff' : theme.ink, 'center', '800');
    }
  }

    // 连击酥脆值徽章（原创爽感连击反馈）
    if (state.crispCombo >= 2 && Date.now() < state.comboUntil) {
      const cy = isLand ? topY + topH + 26 : (ord ? topY + topH + 106 : topY + topH + 88);
      drawPill(g, (W - 118) / 2, cy - 13, 118, 26, '#fff3d6', '#f0a52b', theme.shadow);
      drawText(g, `酥脆连击 ×${state.crispCombo}!`, W / 2, cy + 0.5, 12, '#c96a00', 'center', '900');
    }

  // ── 4. 横屏左右侧栏 / 竖屏底部单手操作坞 ──
  if (isLand) {
    const railW = 60, btnH = 52, railH = btnH * 4 + 14;
    const railY = Math.max(topY + topH + 10, (H - railH) / 2);

    drawArtisanCard(g, safeLeft, railY, railW, railH, 20, theme);
    for (let i = 0; i < TOOLS.length; i++) {
      const [id, label] = TOOLS[i];
      const by = railY + 7 + i * btnH;
      const on = state.curTool === id;
      if (on) {
        drawCraftButton(g, safeLeft + 5, by + 2, railW - 10, btnH - 6, 14, {
          topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, pressed: pressedId === `tool_${id}`,
        });
      }
      const fg = on ? '#fff' : theme.ink;
      drawIcon(g, id, safeLeft + railW / 2, by + 19, 18, fg);
      drawText(g, label, safeLeft + railW / 2, by + 39, 11, fg, 'center', '800');
      addHit(`tool_${id}`, safeLeft, by, railW, btnH, () => actions.selectTool(id));
    }

    const rx = W - safeRight - railW;
    drawArtisanCard(g, rx, railY, railW, railH, 20, theme);
    const rightItems = [
      { id: 'play_reset', icon: 'reset', label: '复原', fn: actions.resetToy },
      { id: 'dr_tray', icon: 'studio', label: nie.PRO.trayKind === 'wood' ? '木盘' : nie.PRO.trayKind === 'silicone' ? '硅胶' : '瓷盘', fn: actions.cycleTray },
      { id: 'dr_diy', icon: 'wand', label: '手作', fn: actions.openWorkshop, accent: true },
      { id: 'dr_share', icon: 'share', label: '分享', fn: actions.shareCurrent },
    ];
    for (let i = 0; i < rightItems.length; i++) {
      const it = rightItems[i];
      const by = railY + 7 + i * btnH;
      const fg = it.accent ? theme.accent : theme.ink;
      drawIcon(g, it.icon, rx + railW / 2, by + 19, 17, fg);
      drawText(g, it.label, rx + railW / 2, by + 39, 11, fg, 'center', '700');
      addHit(it.id, rx, by, railW, btnH, it.fn);
    }

    if (state.orderJustCompleted) drawOrderCompleteStrip(ctx, H - Math.max(12, botPad) - 52, Math.min(W - safeLeft - safeRight - 150, 360));
    return;
  }

  // 竖屏底部单手手作坞
  const dockH = 64;
  const dockY = H - botPad - dockH;
  const dockX = safeLeft, dockW = W - safeLeft - safeRight;
  drawArtisanCard(g, dockX, dockY, dockW, dockH, 24, theme);

  const slotW = (dockW - 14) / 6;
  for (let i = 0; i < TOOLS.length; i++) {
    const [id, label] = TOOLS[i];
    const x = dockX + 7 + i * slotW;
    const on = state.curTool === id;
    const hitId = `tool_${id}`;
    const isPressed = pressedId === hitId;
    const dy = isPressed ? 2 : 0;

    if (on) {
      drawCraftButton(g, x + 2, dockY + 6, slotW - 4, dockH - 15, 16, {
        topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, pressed: isPressed,
      });
    }
    const fg = on ? '#fff' : theme.ink;
    drawIcon(g, id, x + slotW / 2, dockY + 23 + dy, 20, fg);
    drawText(g, label, x + slotW / 2, dockY + 46 + dy, 11, fg, 'center', '800');
    addHit(hitId, x, dockY, slotW, dockH, () => actions.selectTool(id));
  }

  const rx = dockX + 7 + 4 * slotW;
  drawIcon(g, 'reset', rx + slotW / 2, dockY + 23, 19, theme.ink);
  drawText(g, '复原', rx + slotW / 2, dockY + 46, 11, theme.ink, 'center', '700');
  addHit('play_reset', rx, dockY, slotW, dockH, actions.resetToy);

  const dx = dockX + 7 + 5 * slotW;
  if (state.drawerOpen) {
    rrect(g, dx + 2, dockY + 7, slotW - 4, dockH - 14, 16);
    g.fillStyle = theme.soft;
    g.fill();
  }
  drawIcon(g, 'wand', dx + slotW / 2, dockY + 23, 19, state.drawerOpen ? theme.accent : theme.ink);
  drawText(g, state.drawerOpen ? '收起' : '手作', dx + slotW / 2, dockY + 46, 11, state.drawerOpen ? theme.accent : theme.ink, 'center', '800');
  addHit('play_drawer', dx, dockY, slotW, dockH, actions.toggleDrawer);

  // 快捷抽屉（温度 / 托盘 / 淋蜡手作台 / 转发好友）
  if (state.drawerOpen) {
    const drH = 54, drY = dockY - drH - 10;
    drawArtisanCard(g, dockX, drY, dockW, drH, 20, theme);
    const items = [
      { id: 'dr_temp', icon: tempIcon, label: tempText, fn: actions.cycleTemp },
      { id: 'dr_tray', icon: 'studio', label: nie.PRO.trayKind === 'wood' ? '胡桃木盘' : nie.PRO.trayKind === 'silicone' ? '硅胶垫' : '釉面瓷盘', fn: actions.cycleTray },
      { id: 'dr_diy', icon: 'wand', label: '淋蜡手作台', fn: actions.openWorkshop, accent: true },
      { id: 'dr_share', icon: 'share', label: '分享好友', fn: actions.shareCurrent },
    ];
    const iw = (dockW - 14) / items.length;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const ix = dockX + 7 + i * iw;
      const fg = it.accent ? theme.accent : theme.ink;
      drawIcon(g, it.icon, ix + iw / 2, drY + 19, 17, fg);
      drawText(g, it.label, ix + iw / 2, drY + 40, 11, fg, 'center', '700');
      addHit(it.id, ix, drY, iw, drH, it.fn);
    }
    return;
  }

  // 交单成功欢呼条（非阻塞，随时可点「下一单」或继续捏）
  if (state.orderJustCompleted) {
    drawOrderCompleteStrip(ctx, dockY - 62, dockW);
  }
}

function drawOrderCompleteStrip(ctx, by, bw) {
  const { g, W, theme, state, addHit, pressedId, actions } = ctx;
  const bh = 52, bx = (W - bw) / 2;
  drawArtisanCard(g, bx, by, bw, bh, 20, theme, theme.ticket);
  drawCoinIcon(g, bx + 22, by + bh / 2, 11);
  drawText(g, state.orderCompleteText || '交单完成！+10 金币', bx + 40, by + bh / 2, 12, theme.ink, 'left', '800');
  drawCraftButton(g, bx + bw - 96, by + 9, 86, 32, 16, {
    topColor: '#76c9a0', botColor: theme.secondary, lipColor: theme.secondaryDark,
    text: state.activeOrder ? '下一位顾客' : '换一款捏', fontSize: 11, pressed: pressedId === 'next_order',
  });
  addHit('next_order', bx + bw - 96, by + 9, 86, 36, state.activeOrder ? actions.startNextOrder : actions.goHome);
}

// ── 原创三步淋蜡手作台（① 挑内芯 → ② 蘸热蜡 → ③ 撒料速冻） ──
function drawThreeStepWorkshop(ctx) {
  const { g, W, H, safeLeft, safeRight, botPad, theme, state, saveStore, rewardedAd, addHit, pressedId, actions } = ctx;
  const draft = state.draft;
  const step = state.workshopStep || 1;
  const isLand = W > H;

  const panelW = isLand ? Math.min(340, Math.round(W * 0.45)) : W;
  const panelX = isLand ? W - panelW : 0;
  const sheetH = isLand ? H : Math.min(Math.round(H * 0.48), 336);
  const sy = isLand ? 0 : H - sheetH;

  rrect(g, panelX, sy, panelW, sheetH + (isLand ? 0 : 24), isLand ? 0 : 26);
  g.fillStyle = theme.ticket;
  g.fill();
  g.strokeStyle = theme.cardBorder;
  g.lineWidth = 1.4;
  g.stroke();

  const padL = panelX + (isLand ? 16 : safeLeft);
  const padR = isLand ? Math.max(16, safeRight) : safeRight;
  const cw = panelW - (padL - panelX) - padR;

  drawText(g, '淋蜡手作台', padL, sy + 26, 16, theme.ink, 'left', '900');
  drawPill(g, panelX + panelW - padR - 54, sy + 13, 54, 26, theme.soft);
  drawText(g, '收起', panelX + panelW - padR - 27, sy + 26, 12, theme.accent, 'center', '800');
  addHit('ws_close', panelX + panelW - padR - 54, sy + 13, 54, 26, actions.closeWorkshop);

  // 三步进度切换条
  const stY = sy + 48, stW = (cw - 12) / 3;
  const steps = [[1, '① 挑内芯'], [2, '② 蘸热蜡'], [3, '③ 速冻开捏']];
  for (let i = 0; i < steps.length; i++) {
    const [n, lbl] = steps[i];
    const sx = padL + i * (stW + 6);
    const on = step === n;
    drawPill(g, sx, stY, stW, 28, on ? theme.accent : theme.soft);
    drawText(g, lbl, sx + stW / 2, stY + 14, 11, on ? '#fff' : theme.ink, 'center', '800');
    addHit(`ws_step_${n}`, sx, stY, stW, 28, () => actions.setWorkshopStep(n));
  }

  let y = stY + 46;
  const drawRow = (label, opts, curVal, onPick) => {
    drawText(g, label, padL, y, 11, theme.sub, 'left', '700');
    const bw = (cw - (opts.length - 1) * 6) / opts.length;
    for (let i = 0; i < opts.length; i++) {
      const [val, txt] = opts[i];
      const bx = padL + i * (bw + 6);
      const on = curVal === val;
      drawPill(g, bx, y + 12, bw, 32, on ? theme.accent : theme.soft);
      drawText(g, txt, bx + bw / 2, y + 28, 12, on ? '#fff' : theme.ink, 'center', '800');
      addHit(`ws_${label}_${val}`, bx, y + 12, bw, 32, () => onPick(val));
    }
    y += 58;
  };

  const drawSwatches = (label, colors, curColor, key) => {
    drawText(g, label, padL, y, 11, theme.sub, 'left', '700');
    const r = 14, gap = 12, startX = padL + 16;
    for (let i = 0; i < colors.length; i++) {
      const cx = startX + i * (r * 2 + gap), cy = y + 26;
      const col = colors[i];
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = col; g.fill();
      g.strokeStyle = curColor === col ? theme.accent : theme.cardBorder;
      g.lineWidth = curColor === col ? 2.8 : 1.2;
      g.stroke();
      addHit(`sw_${key}_${i}`, cx - r - 3, cy - r - 3, (r + 3) * 2, (r + 3) * 2, () => actions.updateDraft({ [key]: col }));
    }
    y += 54;
  };

  if (step === 1) {
    drawRow('造型与流心', [
      ['peach|burst', '爆浆白桃'],
      ['peach|marble', '混色白桃'],
      ['crisp|marble', '大理石团'],
      ['crisp|solid', '纯色圆团'],
    ], `${draft.shape}|${draft.coreStyle}`, v => {
      const [shape, coreStyle] = v.split('|');
      actions.updateDraft({ shape, coreStyle });
    });
    drawSwatches('内芯配色', RECIPE_WHITELIST.coreColor, draft.coreColor, 'coreColor');
  } else if (step === 2) {
    drawRow('蘸蜡层数（影响脆度与裂声）', [[1, '1层薄脆'], [2, '2层标准'], [3, '3层厚壳']], draft.waxLayers, v => actions.updateDraft({ waxLayers: v }));
    drawSwatches('脆皮蜡色', RECIPE_WHITELIST.waxColor, draft.waxColor, 'waxColor');
  } else {
    const adGate = saveStore.canShowRewardedAd(Date.now(), false);
    const canShowGold = state.goldGrantedDraft || saveStore.data.goldFoilTrials > 0 || (rewardedAd && rewardedAd.ready && adGate.allowed);
    const topOpts = [['none', '纯素'], ['sprinkles', '彩虹糖珠'], ['nuts', '坚果碎']];
    if (canShowGold) {
      topOpts.push(['gold', state.goldGrantedDraft ? '金箔(已享)' : saveStore.data.goldFoilTrials > 0 ? `金箔券(${saveStore.data.goldFoilTrials})` : '看视频加金箔']);
    }
    drawRow('表面撒料（碎壳一起飞溅）', topOpts, draft.topping, v => actions.pickWorkshopTopping(v));
    drawRow('搭配托盘', [['ceramic', '釉面瓷盘'], ['wood', '胡桃木盘'], ['silicone', '硅胶垫']], draft.trayKind, v => actions.updateDraft({ trayKind: v }));
  }

  // 底部行动按钮
  const fy = H - botPad - 42;
  if (step === 1) {
    drawCraftButton(g, padL, fy, cw, 38, 19, {
      topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
      text: '下一步：去蘸热蜡锅 ›', fontSize: 13, pressed: pressedId === 'ws_next1',
    });
    addHit('ws_next1', padL, fy, cw, 42, () => actions.setWorkshopStep(2));
  } else if (step === 2) {
    const hw = (cw - 10) / 2;
    drawCraftButton(g, padL, fy, hw, 38, 19, {
      topColor: '#ffb366', botColor: '#e67b2e', lipColor: '#bf5b14',
      text: '蘸一下热蜡锅', fontSize: 12, pressed: pressedId === 'ws_dip',
    });
    addHit('ws_dip', padL, fy, hw, 42, actions.dipHotWax);

    drawCraftButton(g, padL + hw + 10, fy, hw, 38, 19, {
      topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark,
      text: '下一步：撒料速冻 ›', fontSize: 12, pressed: pressedId === 'ws_next2',
    });
    addHit('ws_next2', padL + hw + 10, fy, hw, 42, () => actions.setWorkshopStep(3));
  } else {
    const hw = (cw - 10) / 2;
    drawCraftButton(g, padL, fy, hw, 38, 19, {
      topColor: '#f6ede4', botColor: '#e8d7c6', lipColor: '#ccb7a3',
      text: `存配方 (${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES})`, textColor: theme.ink, fontSize: 12, pressed: pressedId === 'ws_save',
    });
    addHit('ws_save', padL, fy, hw, 42, actions.saveDraftRecipe);

    drawCraftButton(g, padL + hw + 10, fy, hw, 38, 19, {
      topColor: '#66b8ff', botColor: '#3588d8', lipColor: '#2165a8',
      text: '速冻 -4°C 开捏!', fontSize: 13, pressed: pressedId === 'ws_chill',
    });
    addHit('ws_chill', padL + hw + 10, fy, hw, 42, actions.chillAndPlay);
  }
}
