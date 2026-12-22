// Web 端商业化二开壳层：《咔嚓捏捏铺》
// 负责：首局直出结霜白桃漏斗、首发 8 款与 Web 32 款对照、今日试吃与周印章、我的配方（3 槽位 + 白名单分享）、
// 拇指区底栏 + 可展开抽屉、工坊金箔激励视频占位与频控。

import { TOY_MAP, getLaunchToys, getToyMeta } from './core/catalog.js';
import {
  createSaveStore,
  getDailyTaste,
  sanitizeRecipe,
  formatRecipeLabel,
  encodeRecipeQuery,
  decodeRecipeQuery,
  MAX_LOCAL_RECIPES,
} from './core/save.js';
import { createAnalytics } from './core/analytics.js';
import { createFirstSessionGuide } from './core/first-session.js';

function bootWebApp() {
  const nie = window.__nie;
  if (!nie) return;

  const saveStore = createSaveStore(window.localStorage);
  const analytics = createAnalytics((name, props) => {
    if (window.__kachaDebug) console.log('[analytics]', name, props);
  });
  const guide = createFirstSessionGuide(saveStore, analytics);

  let catalogMode = 'launch'; // 'launch' (首发 8 款) | 'all' (Web 完整 32 款)
  let currentSessionId = 0;
  let currentIsDailyTaste = false;
  let goldFoilGrantedForCurrentDraft = false;
  let drawerOpen = false;

  analytics.track('app_enter', { platform: 'web' });

  // ── DOM 引用 ──
  const coinHudVal = document.getElementById('coinHudVal');
  const homeCoins = document.getElementById('homeCoins');
  const homeCodex = document.getElementById('homeCodex');
  const dailyTasteCard = document.getElementById('dailyTasteCard');
  const myRecipesBar = document.getElementById('myRecipesBar');
  const modeLaunchBtn = document.getElementById('modeLaunchBtn');
  const modeAllBtn = document.getElementById('modeAllBtn');
  const guideBar = document.getElementById('guideBar');
  const guideText = document.getElementById('guideText');
  const guideCta = document.getElementById('guideCta');
  const guideDismiss = document.getElementById('guideDismiss');
  const drawerToggle = document.getElementById('drawerToggle');
  const rightRail = document.getElementById('rightRail');
  const diySaveRecipeBtn = document.getElementById('diySaveRecipe');
  const adModal = document.getElementById('adModal');
  const adWatchBtn = document.getElementById('adWatchBtn');
  const adCancelBtn = document.getElementById('adCancelBtn');
  const adCountdown = document.getElementById('adCountdown');

  // ── 状态刷新 ──
  function syncHudCounters() {
    const coins = saveStore.data.coins;
    const codex = saveStore.getLaunchCodexProgress();
    if (coinHudVal) coinHudVal.textContent = String(coins);
    if (homeCoins) homeCoins.textContent = String(coins);
    if (homeCodex) homeCodex.textContent = `${codex.owned}/${codex.total}`;
  }

  function renderGuide(snap) {
    if (!guideBar || !guideText || !guideCta) return;
    if (!snap || !snap.active || !snap.promptText) {
      guideBar.classList.remove('on');
      return;
    }
    guideText.textContent = snap.promptText;
    if (snap.ctaLabel) {
      guideCta.textContent = snap.ctaLabel;
      guideCta.dataset.action = snap.ctaAction || '';
      guideCta.style.display = '';
    } else {
      guideCta.style.display = 'none';
    }
    guideBar.classList.add('on');
  }

  function setDrawerOpen(open) {
    drawerOpen = !!open;
    if (rightRail) rightRail.classList.toggle('drawer-open', drawerOpen);
    if (drawerToggle) drawerToggle.classList.toggle('on', drawerOpen);
  }

  // ── 统一进入玩具入口（记 session、防重置重复结算金币） ──
  function openToySession(toyId, opts = {}) {
    currentSessionId += 1;
    currentIsDailyTaste = !!opts.isDailyTaste;
    saveStore.beginToySession(currentSessionId, toyId);
    const meta = getToyMeta(toyId);
    nie.enterToyById(toyId, {
      title: opts.title || (meta ? meta.name : '定制脆皮'),
      tempMode: opts.tempMode || (meta ? meta.defaultTemp : 'chilled'),
      trayKind: opts.trayKind || saveStore.data.lastTrayKind || 'ceramic',
      diyRecipe: opts.diyRecipe || null,
    });
    setDrawerOpen(false);
    syncHudCounters();
    analytics.track('playable_ready', { toy: toyId, isDailyTaste: currentIsDailyTaste });
  }

  // ── 渲染「今日试吃」与周印章 ──
  function renderDailyTaste() {
    if (!dailyTasteCard) return;
    const daily = getDailyTaste();
    const st = saveStore.getWeekStampStatus();
    const dots = Array.from({ length: st.target }, (_, i) =>
      `<span class="stamp-dot ${i < st.count ? 'filled' : ''}">${i < st.count ? '✓' : i + 1}</span>`
    ).join('');

    let rewardHtml = '';
    if (st.canClaim) {
      rewardHtml = `
        <div class="weekly-claim">
          <span>本周已集满 3 枚印章：</span>
          <button id="claimGoldBtn" class="mini-btn accent">领金箔体验券</button>
          <button id="claimTrayBtn" class="mini-btn">领托盘配色</button>
        </div>`;
    } else if (st.claimed) {
      rewardHtml = `<div class="weekly-claimed">本周印章奖励已领取（${st.claimed === 'gold' ? '金箔体验券' : '托盘配色'}）</div>`;
    }

    dailyTasteCard.innerHTML = `
      <div class="kacha-panel-row">
        <div>
          <div class="kacha-tag">今日试吃 · 免费体验${st.todayDone ? ' · 已盖章' : ''}</div>
          <h3>${daily.title}</h3>
          <p>${daily.subtitle}</p>
        </div>
        <button id="playDailyBtn" class="diy-btn primary">${st.todayDone ? '再试一次' : '立即试吃'}</button>
      </div>
      <div class="stamp-row">
        <span class="stamp-label">本周印章（任意 3 天得奖励，无需连续）</span>
        <div class="stamp-dots">${dots}</div>
      </div>
      ${rewardHtml}
    `;

    const playBtn = document.getElementById('playDailyBtn');
    if (playBtn) {
      playBtn.onclick = () => {
        guide.complete();
        renderGuide(guide.getSnapshot());
        openToySession(daily.toy, {
          title: `今日试吃 · ${daily.title}`,
          tempMode: daily.tempMode,
          trayKind: daily.trayKind,
          diyRecipe: daily.diy || null,
          isDailyTaste: true,
        });
      };
    }

    const claimGoldBtn = document.getElementById('claimGoldBtn');
    if (claimGoldBtn) {
      claimGoldBtn.onclick = () => {
        const res = saveStore.claimWeeklyReward('gold');
        if (res.ok) {
          nie.showToast(`已领取金箔体验券（余 ${res.goldFoilTrials} 张），可在工坊免费使用`);
          renderDailyTaste();
        }
      };
    }
    const claimTrayBtn = document.getElementById('claimTrayBtn');
    if (claimTrayBtn) {
      claimTrayBtn.onclick = () => {
        const res = saveStore.claimWeeklyReward('tray');
        if (res.ok) {
          nie.showToast('已解锁本周限定托盘配色体验');
          renderDailyTaste();
        }
      };
    }
  }

  // ── 渲染「我的配方」（本地 3 槽位 + 白名单分享） ──
  function renderMyRecipes() {
    if (!myRecipesBar) return;
    const list = saveStore.data.recipes;
    const slotsHtml = Array.from({ length: MAX_LOCAL_RECIPES }, (_, idx) => {
      const r = list[idx];
      if (!r) {
        return `<button class="recipe-slot empty" data-new-recipe="${idx}">+ 配方槽 ${idx + 1}${idx === 0 ? '（免费）' : ''}</button>`;
      }
      return `
        <div class="recipe-slot filled">
          <div class="recipe-meta">
            <b>${formatRecipeLabel(r)}</b>
            <small>${r.trayKind === 'wood' ? '胡桃木' : r.trayKind === 'silicone' ? '硅胶垫' : '陶瓷盘'}</small>
          </div>
          <div class="recipe-actions">
            <button class="mini-btn accent" data-play-recipe="${idx}">开捏</button>
            <button class="mini-btn" data-share-recipe="${idx}">分享</button>
          </div>
        </div>`;
    }).join('');

    myRecipesBar.innerHTML = `
      <div class="kacha-panel-row" style="margin-bottom:8px">
        <div>
          <div class="kacha-tag">我的配方 · ${list.length}/${MAX_LOCAL_RECIPES}</div>
          <p>保存喜欢的冷暖与蜡层组合，一键重玩或分享白名单配方给好友</p>
        </div>
        <span class="kacha-chip">金箔券：${saveStore.data.goldFoilTrials}</span>
      </div>
      <div class="recipe-grid">${slotsHtml}</div>
    `;

    for (const b of myRecipesBar.querySelectorAll('[data-new-recipe]')) {
      b.onclick = () => {
        guide.complete();
        renderGuide(guide.getSnapshot());
        nie.openDiyStudio();
      };
    }
    for (const b of myRecipesBar.querySelectorAll('[data-play-recipe]')) {
      b.onclick = () => {
        const r = saveStore.data.recipes[Number(b.dataset.playRecipe)];
        if (!r) return;
        guide.complete();
        renderGuide(guide.getSnapshot());
        openToySession('diy', {
          title: formatRecipeLabel(r),
          tempMode: r.tempMode,
          trayKind: r.trayKind,
          diyRecipe: r,
        });
      };
    }
    for (const b of myRecipesBar.querySelectorAll('[data-share-recipe]')) {
      b.onclick = async () => {
        const r = saveStore.data.recipes[Number(b.dataset.shareRecipe)];
        if (!r) return;
        const url = `${window.location.origin}${window.location.pathname}?${encodeRecipeQuery(r)}`;
        analytics.track('share_click', { type: 'recipe', shape: r.shape, layers: r.waxLayers });
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(url);
            nie.showToast(`配方链接已复制：「我的${formatRecipeLabel(r)}，你会怎么剥？」`, 2600);
          } else {
            nie.showToast('配方参数：' + encodeRecipeQuery(r), 2600);
          }
        } catch {
          nie.showToast('已生成配方分享参数', 2000);
        }
      };
    }
  }

  // ── 首页玩具卡片：首发 8 款与全部 32 款切换 + 金币解锁 ──
  function syncCatalogCards() {
    const launchIds = new Set(getLaunchToys().map(t => t.id));
    const sections = document.querySelectorAll('#home section');
    for (const sec of sections) {
      let visibleCount = 0;
      for (const card of sec.querySelectorAll('.card[data-toy]')) {
        const id = card.dataset.toy;
        const meta = TOY_MAP[id];
        const show = catalogMode === 'all' || launchIds.has(id);
        card.style.display = show ? '' : 'none';
        if (!show) continue;
        visibleCount += 1;

        const unlocked = saveStore.isToyUnlocked(id);
        card.classList.toggle('locked', !unlocked);

        let badge = card.querySelector('.price-badge');
        if (!unlocked && meta && meta.price > 0) {
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'price-badge';
            card.appendChild(badge);
          }
          badge.textContent = `🔒 ${meta.price} 金币`;
        } else if (badge) {
          badge.remove();
        }

        card.onclick = () => {
          if (!saveStore.isToyUnlocked(id)) {
            const res = saveStore.unlockToy(id);
            if (!res.ok) {
              nie.showToast(`需要 ${meta.price} 金币解锁（还差 ${res.need} 金币，捏满进度每次 +10）`, 2400);
              return;
            }
            nie.showToast(`已用 ${meta.price} 金币解锁「${meta.name}」！`);
            syncHudCounters();
            syncCatalogCards();
          }
          guide.complete();
          renderGuide(guide.getSnapshot());
          openToySession(id, { title: meta ? meta.name : card.dataset.name });
        };
      }
      sec.style.display = visibleCount > 0 ? '' : 'none';
    }

    if (modeLaunchBtn) modeLaunchBtn.classList.toggle('on', catalogMode === 'launch');
    if (modeAllBtn) modeAllBtn.classList.toggle('on', catalogMode === 'all');
  }

  if (modeLaunchBtn) modeLaunchBtn.onclick = () => { catalogMode = 'launch'; syncCatalogCards(); };
  if (modeAllBtn) modeAllBtn.onclick = () => { catalogMode = 'all'; syncCatalogCards(); };

  // ── 工坊金箔激励视频位（首轮唯一测试位）与保存配方 ──
  function requestGoldFoilViaAd(onGranted) {
    const isRec = !!(nie.recorder && nie.recorder.active);
    const gate = saveStore.canShowRewardedAd(Date.now(), isRec);
    if (!gate.allowed) {
      if (gate.reason === 'recording') nie.showToast('录屏期间暂停广告入口');
      else if (gate.reason === 'daily_cap') nie.showToast('今日金箔广告次数已达上限（2次/日），可用周印章兑换');
      else if (gate.reason === 'cooldown') nie.showToast(`请稍候 ${gate.remainingSec} 秒再试`);
      return;
    }

    if (!adModal || !adWatchBtn || !adCancelBtn || !adCountdown) return;
    const reqId = 'web_gold_' + Date.now();
    nie.setPaused(true);
    adModal.classList.add('open');
    adModal.setAttribute('aria-hidden', 'false');
    adCountdown.textContent = '';
    adWatchBtn.disabled = false;
    adWatchBtn.textContent = '观看领取（体验预览 3 秒）';

    let timer = null;
    const cleanup = () => {
      if (timer) clearInterval(timer);
      adModal.classList.remove('open');
      adModal.setAttribute('aria-hidden', 'true');
      nie.setPaused(false);
    };

    adCancelBtn.onclick = () => {
      cleanup();
      nie.showToast('已取消观看，未扣除任何资源');
    };

    adWatchBtn.onclick = () => {
      adWatchBtn.disabled = true;
      analytics.track('ad_show', { placement: 'workshop_gold', requestId: reqId });
      let left = 3;
      adCountdown.textContent = `激励视频播放中… ${left}s`;
      timer = setInterval(() => {
        left -= 1;
        if (left > 0) {
          adCountdown.textContent = `激励视频播放中… ${left}s`;
        } else {
          clearInterval(timer);
          analytics.track('ad_complete', { placement: 'workshop_gold', requestId: reqId });
          const res = saveStore.recordAdRewardGranted(reqId);
          cleanup();
          if (res.granted) {
            analytics.track('ad_reward', { placement: 'workshop_gold', requestId: reqId });
            goldFoilGrantedForCurrentDraft = true;
            onGranted();
            nie.showToast('本次配方已添加金箔！保存配方后重玩将保留效果');
          }
        }
      }, 1000);
    };
  }

  // 拦截工坊里「金箔碎」按钮，走免费体验券或激励视频
  const goldBtn = document.querySelector('#diyDrawer [data-diy="topping"] button[data-val="gold"]');
  if (goldBtn) {
    const origClick = goldBtn.onclick;
    goldBtn.onclick = () => {
      if (goldFoilGrantedForCurrentDraft) {
        if (origClick) origClick();
        return;
      }
      if (saveStore.data.goldFoilTrials > 0) {
        saveStore.consumeGoldFoilTrial();
        goldFoilGrantedForCurrentDraft = true;
        renderMyRecipes();
        if (origClick) origClick();
        nie.showToast(`已使用 1 张周印章金箔券（余 ${saveStore.data.goldFoilTrials} 张）`);
        return;
      }
      requestGoldFoilViaAd(() => {
        if (origClick) origClick();
      });
    };
  }

  // 限制首版工坊造型默认突出白桃与经典团子，并支持保存本地配方
  if (diySaveRecipeBtn) {
    diySaveRecipeBtn.onclick = () => {
      const recipe = sanitizeRecipe({
        shape: nie.PRO.diy.shape === 'peach' ? 'peach' : 'crisp',
        coreStyle: nie.PRO.diy.coreStyle,
        coreColor: nie.PRO.diy.coreColor,
        waxColor: nie.PRO.diy.waxColor,
        waxLayers: nie.PRO.diy.waxLayers,
        waxClear: nie.PRO.diy.waxClear,
        tempMode: nie.PRO.tempMode,
        trayKind: nie.PRO.trayKind,
        topping: nie.PRO.diy.topping,
      });
      saveStore.saveRecipe(recipe);
      analytics.track('save_recipe', { shape: recipe.shape, layers: recipe.waxLayers, topping: recipe.topping });
      renderMyRecipes();
      nie.showToast(`已存入「我的配方」：${formatRecipeLabel(recipe)}`);
    };
  }

  // ── 底部抽屉开关 & 引导条交互 ──
  if (drawerToggle) {
    drawerToggle.onclick = () => setDrawerOpen(!drawerOpen);
  }
  if (guideDismiss) {
    guideDismiss.onclick = () => {
      guide.complete();
      renderGuide(guide.getSnapshot());
    };
  }
  if (guideCta) {
    guideCta.onclick = () => {
      const action = guideCta.dataset.action;
      if (action === 'select_peel') {
        nie.selectTool('peel');
        nie.showToast('已切换「剥壳」手势，沿裂缝滑动即可掀开脆皮');
      } else if (action === 'switch_warm_peach') {
        guide.onSwitchToWarm();
        openToySession('peach', { title: '手温白桃 · 36°C', tempMode: 'warm' });
        renderGuide(guide.getSnapshot());
      } else if (action === 'save_current_recipe') {
        const recipe = sanitizeRecipe({
          shape: 'peach',
          coreStyle: 'burst',
          waxLayers: 2,
          tempMode: nie.PRO.tempMode,
          trayKind: nie.PRO.trayKind,
          topping: 'sprinkles',
        });
        saveStore.saveRecipe(recipe);
        analytics.track('save_recipe', { shape: 'peach', source: 'first_session' });
        guide.complete();
        renderGuide(guide.getSnapshot());
        renderMyRecipes();
        nie.showToast('已将当前白桃配方存入「我的配方」！点左上角「捏捏铺」可逛更多玩具');
      }
    };
  }

  // 返回首页时同步最新金币、今日试吃和配方
  const backBtn = document.getElementById('back');
  if (backBtn) {
    const origBack = backBtn.onclick;
    backBtn.onclick = () => {
      setDrawerOpen(false);
      if (origBack) origBack();
      syncHudCounters();
      renderDailyTaste();
      renderMyRecipes();
      syncCatalogCards();
    };
  }

  // 监听进度：驱动首局漏斗 + 结算金币（每次新开最多一次） + 今日试吃盖章
  nie.onProgress(ev => {
    if (!nie.playing) return;
    if (ev.isWax) {
      const snap = guide.onCrackProgress(ev.toy, ev.pct, ev.tempMode);
      renderGuide(snap);
    }
    if (ev.complete) {
      const res = saveStore.settleRound(currentSessionId, currentIsDailyTaste);
      if (res.coinsAdded > 0 || res.stampAdded) {
        syncHudCounters();
        renderDailyTaste();
        analytics.track('session_complete', { toy: ev.toy, isDailyTaste: currentIsDailyTaste, coinsAdded: res.coinsAdded });
        if (res.stampAdded) {
          analytics.track('daily_stamp', { weekCount: res.weekStamps.count });
          nie.showToast(`今日试吃达成！+${res.coinsAdded} 金币，本周印章 ${res.weekStamps.count}/3`, 2600);
        } else if (res.coinsAdded > 0) {
          nie.showToast(`解压达成！+${res.coinsAdded} 金币（当前 ${res.coins}）`, 2200);
        }
      }
    }
  });

  // ── 初始入口分流：分享配方参数 > 指定玩具参数 > 首局直出结霜白桃 ──
  syncHudCounters();
  renderDailyTaste();
  renderMyRecipes();
  syncCatalogCards();

  const search = window.location.search || '';
  const sharedRecipe = decodeRecipeQuery(search);
  const urlParams = new URLSearchParams(search);
  const targetToyParam = urlParams.get('toy');

  if (sharedRecipe) {
    guide.start(false);
    openToySession('diy', {
      title: `好友配方 · ${formatRecipeLabel(sharedRecipe)}`,
      tempMode: sharedRecipe.tempMode,
      trayKind: sharedRecipe.trayKind,
      diyRecipe: sharedRecipe,
    });
    nie.showToast('已载入好友分享的同款配方！', 2200);
  } else if (targetToyParam && TOY_MAP[targetToyParam]) {
    guide.start(false);
    const meta = TOY_MAP[targetToyParam];
    openToySession(meta.id, { title: meta.name, tempMode: meta.defaultTemp });
  } else {
    // 默认首屏直出结霜白桃（-4°C），省去浏览 32 张卡片的选择成本
    const snap = guide.start(true);
    openToySession('peach', { title: '爆浆白桃', tempMode: 'chilled', trayKind: 'ceramic' });
    renderGuide(snap);
  }
}

if (window.__nie) bootWebApp();
else document.addEventListener('nie-ready', bootWebApp, { once: true });
