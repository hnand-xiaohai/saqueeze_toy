// 商业化主游玩场景界面 + 实时 3D 半屏淋蜡工坊 + 首局引导与全碎庆祝条
import {
  rrect,
  drawText,
  drawCard,
  drawJellyButton,
  drawPill,
  drawCoinIcon,
  drawIcon,
} from './canvas-kit.js';
import {
  RECIPE_WHITELIST,
  MAX_LOCAL_RECIPES,
  sanitizeRecipe,
  formatRecipeLabel,
} from '../game/save.js';

const TOOLS = [
  ['poke', '戳'],
  ['pinch', '捏'],
  ['palm', '压'],
  ['peel', '剥'],
];

const TEMP_CYCLE = ['chilled', 'room', 'warm'];
const TRAY_CYCLE = ['ceramic', 'wood', 'silicone'];

export function drawPlayStage(ctx) {
  const {
    g, W, H, topY, topH, safeLeft = 14, safeRight = 14, rightSafe, botPad, theme, state, nie,
    saveStore, guide, rewardedAd, analytics, addHit, pressedId,
    actions,
  } = ctx;

  const isLand = W > H;

  // ── 1. 顶栏（精准避让 iPhone 灵动岛与微信右上角胶囊） ──
  const backW = 86;
  drawPill(g, safeLeft, topY, backW, topH, theme.card, theme.cardBorder, theme.shadow);
  drawIcon(g, 'shop', safeLeft + 17, topY + topH / 2, 16, theme.accent);
  drawText(g, '捏捏铺', safeLeft + 50, topY + topH / 2 + 0.5, 13, theme.ink, 'center', '800');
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

  if (!state.workshopOpen) {
    const deg = Math.round(nie.PRO.tempC);
    const mode = nie.PRO.tempMode;
    const tempBg = mode === 'chilled' ? theme.iceSoft : mode === 'warm' ? theme.warmSoft : 'rgba(255,255,255,0.84)';
    const tempCol = mode === 'chilled' ? theme.ice : mode === 'warm' ? theme.warm : theme.ink;
    const tempIcon = mode === 'chilled' ? 'snow' : mode === 'warm' ? 'flame' : 'sun';
    const tempText = mode === 'chilled' ? `冰脆 ${deg}°C` : mode === 'warm' ? `捂热 ${deg}°C` : `室温 ${deg}°C`;

    const pct = Math.max(0, Math.min(100, state.curPct));
    const done = state.curIsWax ? pct >= 96 : pct >= 100;
    const progTxt = state.curIsWax ? (done ? '全碎达成!' : `脆壳 ${pct}%`) : (done ? '揉捏达成!' : `揉捏 ${pct}%`);

    if (isLand) {
      // 横屏顶栏居中：标题 + 温度胶囊 + 进度条一行搞定，中间 3D 区域完全留空
      const cy = topY + topH / 2;
      g.font = '900 16px -apple-system,"PingFang SC",sans-serif';
      const tw = g.measureText(state.curTitle).width;
      const pillW = 84, barW = 128, gap = 10;
      const sx = (W - (tw + pillW + barW + gap * 2)) / 2;

      drawText(g, state.curTitle, sx + tw / 2, cy, 16, theme.ink, 'center', '900');

      const px = sx + tw + gap, py = cy - 13;
      drawPill(g, px, py, pillW, 26, tempBg, 'rgba(255,255,255,0.92)');
      drawIcon(g, tempIcon, px + 14, cy, 13, tempCol);
      drawText(g, tempText, px + 51, cy + 0.5, 11, tempCol, 'center', '800');
      addHit('play_temp_badge', px, py, pillW, 26, actions.cycleTemp);

      const bx = px + pillW + gap, by = cy - 11;
      drawPill(g, bx, by, barW, 22, 'rgba(255,255,255,0.86)', theme.cardBorder);
      if (pct > 0) {
        const fw = Math.max(22, Math.round((barW * pct) / 100));
        drawPill(g, bx + 2, by + 2, Math.max(18, fw - 4), 18, pct >= 96 ? '#f59e0b' : theme.accent);
      }
      drawText(g, progTxt, bx + barW / 2, cy + 0.5, 11, pct > 46 ? '#fff' : theme.ink, 'center', '800');
    } else {
      // 竖屏第二行：标题 + 温度胶囊 + 下方进度条
      const row2Y = topY + topH + 26;
      g.font = '900 18px -apple-system,"PingFang SC","HarmonyOS Sans SC",sans-serif';
      const titleW = g.measureText(state.curTitle).width;
      const pillW = 86, pillH = 26, gapTP = 10;
      const startX = (W - (titleW + gapTP + pillW)) / 2;

      drawText(g, state.curTitle, startX + titleW / 2, row2Y, 18, theme.ink, 'center', '900');

      const pillX = startX + titleW + gapTP, pillY = row2Y - pillH / 2;
      drawPill(g, pillX, pillY, pillW, pillH, tempBg, 'rgba(255,255,255,0.94)', theme.shadow);
      drawIcon(g, tempIcon, pillX + 15, row2Y, 13, tempCol);
      drawText(g, tempText, pillX + 53, row2Y + 0.5, 11, tempCol, 'center', '800');
      addHit('play_temp_badge', pillX, pillY, pillW, pillH, actions.cycleTemp);

      const barW = 192, barH = 22, barX = (W - barW) / 2, barY = row2Y + 20;
      drawPill(g, barX, barY, barW, barH, 'rgba(255,255,255,0.86)', theme.cardBorder, theme.shadow);
      if (pct > 0) {
        const fw = Math.max(barH, Math.round((barW * pct) / 100));
        drawPill(g, barX + 2, barY + 2, Math.max(barH - 4, fw - 4), barH - 4, pct >= 96 ? '#f59e0b' : theme.accent);
      }
      if (state.curIsWax && pct < 70) {
        g.fillStyle = 'rgba(74,49,79,0.22)';
        g.fillRect(barX + Math.round(barW * 0.7), barY + 5, 1.5, barH - 10);
      }
      drawText(g, progTxt, W / 2, barY + barH / 2 + 0.5, 11, pct > 46 ? '#fff' : theme.ink, 'center', '800');
    }
  } else {
    drawLiveWorkshopSheet(ctx);
    return;
  }

  // ── 3. 横屏：左右竖向人体工学手势栏；竖屏：底部拇指区操作坞 ──
  if (isLand) {
    const railW = 62, btnH = 54, railH = btnH * 4 + 16;
    const railY = Math.max(topY + topH + 12, (H - railH) / 2);

    // 左侧：戳 / 捏 / 压 / 剥（完整避让左侧灵动岛 safeLeft）
    drawCard(g, safeLeft, railY, railW, railH, 22, theme);
    for (let i = 0; i < TOOLS.length; i++) {
      const [id, label] = TOOLS[i];
      const by = railY + 8 + i * btnH;
      const on = state.curTool === id;
      const hitId = `tool_${id}`;
      const isPressed = pressedId === hitId;
      if (on) {
        drawJellyButton(g, safeLeft + 6, by + 2, railW - 12, btnH - 6, 15, {
          topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, pressed: isPressed,
        });
      }
      const fg = on ? '#fff' : theme.ink;
      drawIcon(g, id, safeLeft + railW / 2, by + 20, 19, fg);
      drawText(g, label, safeLeft + railW / 2, by + 40, 11, fg, 'center', '800');
      addHit(hitId, safeLeft, by, railW, btnH, () => actions.selectTool(id));
    }

    // 右侧：复原 / 托盘 / 工坊 / 分享（完整避让右侧安全区 safeRight）
    const rx = W - safeRight - railW;
    drawCard(g, rx, railY, railW, railH, 22, theme);
    const rightItems = [
      { id: 'play_reset', icon: 'reset', label: '复原', fn: actions.resetToy },
      { id: 'dr_tray', icon: 'codex', label: nie.PRO.trayKind === 'wood' ? '木盘' : nie.PRO.trayKind === 'silicone' ? '硅胶' : '瓷盘', fn: actions.cycleTray },
      { id: 'dr_diy', icon: 'wand', label: '工坊', fn: actions.openWorkshop, accent: true },
      { id: 'dr_share', icon: 'share', label: '分享', fn: actions.shareCurrent },
    ];
    for (let i = 0; i < rightItems.length; i++) {
      const it = rightItems[i];
      const by = railY + 8 + i * btnH;
      const fg = it.accent ? theme.accent : theme.ink;
      drawIcon(g, it.icon, rx + railW / 2, by + 20, 18, fg);
      drawText(g, it.label, rx + railW / 2, by + 40, 11, fg, 'center', '700');
      addHit(it.id, rx, by, railW, btnH, it.fn);
    }

    // 横屏底部轻引导或全碎条（避让底部 Home 条）
    const footY = H - Math.max(12, botPad) - 44;
    if (state.roundCompleteBanner) {
      const bw = Math.min(W - 180, 340), bh = 44, bx = (W - bw) / 2;
      drawCard(g, bx, footY, bw, bh, 22, theme, 'rgba(255,252,245,0.96)');
      drawCoinIcon(g, bx + 20, footY + bh / 2, 10);
      drawText(g, state.roundBannerText || '全碎达成！', bx + 38, footY + bh / 2, 12, theme.ink, 'left', '800');
      drawJellyButton(g, bx + bw - 78, footY + 6, 70, 30, 15, {
        topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, text: '换新款', fontSize: 11,
      });
      addHit('banner_shop', bx + bw - 78, footY + 6, 70, 32, actions.goHome);
      return;
    }
    const snap = guide.getSnapshot();
    if (snap.active && snap.promptText) {
      const gw = Math.min(W - 180, 360), gh = 40, gx = (W - gw) / 2;
      drawCard(g, gx, footY, gw, gh, 20, theme, 'rgba(255,255,255,0.94)');
      if (snap.ctaLabel) {
        drawText(g, snap.promptText.slice(0, 16) + '…', gx + 14, footY + gh / 2, 12, theme.ink, 'left', '700');
        drawJellyButton(g, gx + gw - 108, footY + 5, 100, 28, 14, {
          topColor: theme.accentLight, botColor: theme.accent, lipColor: theme.accentDark, text: snap.ctaLabel, fontSize: 11,
        });
        addHit('guide_cta', gx + gw - 108, footY + 5, 100, 30, () => actions.onGuideCta(snap.ctaAction));
      } else {
        drawText(g, snap.promptText, W / 2, footY + gh / 2, 12, theme.accent, 'center', '800');
      }
    }
    return;
  }

  // ── 竖屏底部拇指区操作坞（戳/捏/压/剥 + 重置 + 更多） ──
  const dockH = 62;
  const dockY = H - botPad - dockH;
  const dockX = 12, dockW = W - 24;
  drawCard(g, dockX, dockY, dockW, dockH, 24, theme);

  const slotW = (dockW - 16) / 6;
  for (let i = 0; i < TOOLS.length; i++) {
    const [id, label] = TOOLS[i];
    const x = dockX + 8 + i * slotW;
    const on = state.curTool === id;
    const hitId = `tool_${id}`;
    const isPressed = pressedId === hitId;
    const dy = isPressed ? 2 : 0;

    if (on) {
      drawJellyButton(g, x + 2, dockY + 6, slotW - 4, dockH - 15, 16, {
        topColor: theme.accentLight,
        botColor: theme.accent,
        lipColor: theme.accentDark,
        pressed: isPressed,
      });
    }
    const fg = on ? '#fff' : theme.ink;
    drawIcon(g, id, x + slotW / 2, dockY + 22 + dy, 20, fg);
    drawText(g, label, x + slotW / 2, dockY + 45 + dy, 11, fg, 'center', '800');
    addHit(hitId, x, dockY, slotW, dockH, () => actions.selectTool(id));
  }

  // 重置键
  const rx = dockX + 8 + 4 * slotW;
  drawIcon(g, 'reset', rx + slotW / 2, dockY + 22, 19, theme.ink);
  drawText(g, '复原', rx + slotW / 2, dockY + 45, 11, theme.ink, 'center', '700');
  addHit('play_reset', rx, dockY, slotW, dockH, actions.resetToy);

  // 工坊/抽屉键
  const dx = dockX + 8 + 5 * slotW;
  if (state.drawerOpen) {
    rrect(g, dx + 2, dockY + 7, slotW - 4, dockH - 14, 16);
    g.fillStyle = theme.soft;
    g.fill();
  }
  drawIcon(g, 'wand', dx + slotW / 2, dockY + 22, 19, state.drawerOpen ? theme.accent : theme.ink);
  drawText(g, state.drawerOpen ? '收起' : '工坊', dx + slotW / 2, dockY + 45, 11, state.drawerOpen ? theme.accent : theme.ink, 'center', '800');
  addHit('play_drawer', dx, dockY, slotW, dockH, actions.toggleDrawer);

  // ── 4. 可展开快捷抽屉（温度 / 托盘 / DIY 淋蜡工坊 / 转发配方） ──
  if (state.drawerOpen) {
    const drH = 54;
    const drY = dockY - drH - 10;
    drawCard(g, dockX, drY, dockW, drH, 20, theme);
    const items = [
      { id: 'dr_temp', icon: nie.PRO.tempMode === 'chilled' ? 'snow' : nie.PRO.tempMode === 'warm' ? 'flame' : 'sun', label: nie.PRO.tempMode === 'chilled' ? '冰脆-4°C' : nie.PRO.tempMode === 'warm' ? '捂热36°C' : '室温22°C', fn: actions.cycleTemp },
      { id: 'dr_tray', icon: 'codex', label: nie.PRO.trayKind === 'wood' ? '胡桃木盘' : nie.PRO.trayKind === 'silicone' ? '硅胶防滑' : '釉面瓷盘', fn: actions.cycleTray },
      { id: 'dr_diy', icon: 'wand', label: '淋蜡工坊', fn: actions.openWorkshop },
      { id: 'dr_share', icon: 'share', label: '分享好友', fn: actions.shareCurrent },
    ];
    const iw = (dockW - 16) / items.length;
    for (let i = 0; i < items.length; i++) {
      const ix = dockX + 8 + i * iw;
      const it = items[i];
      drawIcon(g, it.icon, ix + iw / 2, drY + 19, 17, it.id === 'dr_diy' ? theme.accent : theme.ink);
      drawText(g, it.label, ix + iw / 2, drY + 40, 11, it.id === 'dr_diy' ? theme.accent : theme.ink, 'center', '700');
      addHit(it.id, ix, drY, iw, drH, it.fn);
    }
    return;
  }

  // ── 5. 全碎达成庆祝横幅（优先于常规提示，非阻塞） ──
  if (state.roundCompleteBanner) {
    const bw = Math.min(W - 24, 348), bh = 52;
    const bx = (W - bw) / 2, by = dockY - bh - 12;
    drawCard(g, bx, by, bw, bh, 18, theme, 'rgba(255,252,245,0.96)');
    drawCoinIcon(g, bx + 22, by + bh / 2, 11);
    drawText(g, state.roundBannerText || '全碎达成！再捏一颗？', bx + 40, by + bh / 2, 12, theme.ink, 'left', '800');
    drawJellyButton(g, bx + bw - 82, by + 10, 72, 30, 15, {
      topColor: theme.accentLight,
      botColor: theme.accent,
      lipColor: theme.accentDark,
      text: '换新款',
      fontSize: 12,
      pressed: pressedId === 'banner_shop',
    });
    addHit('banner_shop', bx + bw - 82, by + 10, 72, 34, actions.goHome);
    return;
  }

  // ── 6. 首局非阻塞轻引导条 ──
  const snap = guide.getSnapshot();
  if (snap.active && snap.promptText) {
    const gw = Math.min(W - 24, 348), gh = 44;
    const gx = (W - gw) / 2, gy = dockY - gh - 12;
    drawCard(g, gx, gy, gw, gh, 22, theme, 'rgba(255,255,255,0.94)');
    if (snap.ctaLabel) {
      drawText(g, snap.promptText.slice(0, 14) + '…', gx + 14, gy + gh / 2, 12, theme.ink, 'left', '700');
      const cw = 104;
      drawJellyButton(g, gx + gw - cw - 6, gy + 6, cw, 30, 15, {
        topColor: theme.accentLight,
        botColor: theme.accent,
        lipColor: theme.accentDark,
        text: snap.ctaLabel,
        fontSize: 11,
        pressed: pressedId === 'guide_cta',
      });
      addHit('guide_cta', gx + gw - cw - 6, gy + 6, cw, 32, () => actions.onGuideCta(snap.ctaAction));
    } else {
      drawText(g, snap.promptText, W / 2, gy + gh / 2, 13, theme.accent, 'center', '800');
    }
  }
}

// ── 实时 3D 半屏淋蜡工坊（下半屏调配方，上半屏实时看 3D 变化） ──
function drawLiveWorkshopSheet(ctx) {
  const { g, W, H, safeRight = 14, botPad, theme, state, saveStore, rewardedAd, addHit, pressedId, actions } = ctx;
  const draft = state.draft;
  const isLand = W > H;
  const panelW = isLand ? Math.min(340, Math.round(W * 0.44)) : W;
  const panelX = isLand ? W - panelW : 0;
  const sheetH = isLand ? H : Math.min(Math.round(H * 0.54), 392);
  const sy = isLand ? 0 : H - sheetH;

  rrect(g, panelX, sy, panelW, sheetH + (isLand ? 0 : 24), isLand ? 0 : 26);
  g.fillStyle = 'rgba(255,252,255,0.97)';
  g.fill();

  const padL = panelX + 16;
  const padR = isLand ? Math.max(16, safeRight) : 16;
  drawText(g, 'DIY 淋蜡工坊', padL, sy + 28, 15, theme.ink, 'left', '900');
  drawPill(g, panelX + panelW - padR - 54, sy + 15, 54, 26, theme.soft);
  drawText(g, '完成', panelX + panelW - padR - 27, sy + 28, 12, theme.accent, 'center', '800');
  addHit('ws_close', panelX + panelW - padR - 54, sy + 15, 54, 26, actions.closeWorkshop);

  const pad = padL, cw = panelW - 16 - padR;
  let y = sy + 50;

  const drawSegment = (label, opts, curVal, onPick) => {
    drawText(g, label, pad, y, 11, theme.sub, 'left', '700');
    const bw = (cw - (opts.length - 1) * 6) / opts.length;
    for (let i = 0; i < opts.length; i++) {
      const [val, txt] = opts[i];
      const bx = pad + i * (bw + 6);
      const on = curVal === val;
      drawPill(g, bx, y + 10, bw, 28, on ? theme.accent : 'rgba(74,49,79,0.07)');
      drawText(g, txt, bx + bw / 2, y + 24, 11, on ? '#fff' : theme.ink, 'center', '700');
      addHit(`ws_${label}_${val}`, bx, y + 10, bw, 28, () => onPick(val));
    }
    y += 48;
  };

  // 1. 造型 + 蜡层（双列紧凑排布）
  drawSegment('造型与内芯', [
    ['peach|burst', '爆浆白桃'],
    ['peach|marble', '混色白桃'],
    ['crisp|marble', '大理石团'],
    ['crisp|solid', '纯色圆团'],
  ], `${draft.shape}|${draft.coreStyle}`, v => {
    const [shape, coreStyle] = v.split('|');
    actions.updateDraft({ shape, coreStyle });
  });

  // 2. 内芯颜色 + 蜡壳颜色（双排色板）
  const drawSwatches = (label, colors, curColor, key) => {
    drawText(g, label, pad, y, 11, theme.sub, 'left', '700');
    const r = 12, gap = 10;
    const startX = pad + 62;
    for (let i = 0; i < colors.length; i++) {
      const cx = startX + i * (r * 2 + gap);
      const cy = y + 1;
      const col = colors[i];
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = col; g.fill();
      g.strokeStyle = curColor === col ? theme.accent : 'rgba(74,49,79,0.18)';
      g.lineWidth = curColor === col ? 2.6 : 1;
      g.stroke();
      addHit(`sw_${key}_${i}`, cx - r - 3, cy - r - 3, (r + 3) * 2, (r + 3) * 2, () => actions.updateDraft({ [key]: col }));
    }
    y += 32;
  };
  drawSwatches('内芯配色', RECIPE_WHITELIST.coreColor, draft.coreColor, 'coreColor');
  drawSwatches('脆蜡配色', RECIPE_WHITELIST.waxColor, draft.waxColor, 'waxColor');

  // 3. 淋蜡层数
  drawSegment('淋蜡厚度', [[1, '1层薄脆'], [2, '2层标准'], [3, '3层厚壳']], draft.waxLayers, v => actions.updateDraft({ waxLayers: v }));

  // 4. 表面撒料（含金箔激励视频位 / 周印章免费券）
  const adGate = saveStore.canShowRewardedAd(Date.now(), false);
  const canShowGold = state.goldGrantedDraft || saveStore.data.goldFoilTrials > 0 || (rewardedAd && rewardedAd.ready && adGate.allowed);
  const topOpts = [['none', '纯素'], ['sprinkles', '彩虹糖珠'], ['nuts', '坚果碎']];
  if (canShowGold) {
    topOpts.push([
      'gold',
      state.goldGrantedDraft
        ? '金箔(已加)'
        : saveStore.data.goldFoilTrials > 0
          ? `金箔券(${saveStore.data.goldFoilTrials})`
          : '看视频加金箔',
    ]);
  }
  drawSegment('表面撒料', topOpts, draft.topping, v => actions.pickWorkshopTopping(v));

  // 5. 底部三操作键：存配方 / 蘸热蜡锅 / 速冻开捏
  const fy = H - botPad - 40;
  const fw = (cw - 16) / 3;
  drawJellyButton(g, pad, fy, fw, 36, 18, {
    topColor: '#f4eef7', botColor: '#e7dce9', lipColor: '#d1c1d6',
    text: `存配方 ${saveStore.data.recipes.length}/${MAX_LOCAL_RECIPES}`,
    textColor: theme.ink, fontSize: 11, pressed: pressedId === 'ws_save',
  });
  addHit('ws_save', pad, fy, fw, 40, actions.saveDraftRecipe);

  drawJellyButton(g, pad + fw + 8, fy, fw, 36, 18, {
    topColor: '#ffad5c', botColor: '#eb7c28', lipColor: '#c45b12',
    text: '蘸热蜡锅', textColor: '#fff', fontSize: 12, pressed: pressedId === 'ws_dip',
  });
  addHit('ws_dip', pad + fw + 8, fy, fw, 40, actions.dipHotWax);

  drawJellyButton(g, pad + (fw + 8) * 2, fy, fw, 36, 18, {
    topColor: '#5cb8ff', botColor: '#2986e3', lipColor: '#1963b0',
    text: '速冻开捏', textColor: '#fff', fontSize: 12, pressed: pressedId === 'ws_chill',
  });
  addHit('ws_chill', pad + (fw + 8) * 2, fy, fw, 40, actions.chillAndPlay);
}
