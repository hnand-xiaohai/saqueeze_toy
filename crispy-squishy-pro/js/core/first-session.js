// 首局引导状态机：直出结霜白桃 -> 首次按压破壳 -> 沿裂缝剥开/碾碎 -> 70% 碎裂引导换 36°C 热桃 -> 存入配方
// 无倒计时、无失败、不遮挡操作区。

export function createFirstSessionGuide(saveStore, analytics) {
  const state = {
    active: !saveStore.data.firstSessionDone,
    stage: 'await_press', // 'await_press' | 'after_crack' | 'offer_warm' | 'warm_compare' | 'done'
    firstCrackAt: 0,
    warmOffered: false,
    warmTried: false,
    promptText: '',
    ctaLabel: '',
    ctaAction: '',
  };

  function syncPrompt() {
    if (!state.active || state.stage === 'done') {
      state.promptText = '';
      state.ctaLabel = '';
      state.ctaAction = '';
      return;
    }
    if (state.stage === 'await_press') {
      state.promptText = '按住结霜白桃，听它咔嚓裂开';
      state.ctaLabel = '';
      state.ctaAction = '';
    } else if (state.stage === 'after_crack') {
      state.promptText = '试试「剥壳」沿裂缝掀开，划过托盘还能碾碎蜡片';
      state.ctaLabel = '切到剥壳';
      state.ctaAction = 'select_peel';
    } else if (state.stage === 'offer_warm') {
      state.promptText = '冰脆白桃已碎 70%！对比一下手温 36°C 的黏软手感？';
      state.ctaLabel = '换一颗热的 36°C';
      state.ctaAction = 'switch_warm_peach';
    } else if (state.stage === 'warm_compare') {
      state.promptText = '感受 36°C 手温黏软的裂声差异，喜欢可存入「我的配方」';
      state.ctaLabel = '存入我的配方';
      state.ctaAction = 'save_current_recipe';
    }
  }

  function start(isDefaultPeachEntry = true) {
    if (!isDefaultPeachEntry) {
      state.active = false;
      state.stage = 'done';
    } else if (!saveStore.data.firstSessionDone) {
      state.active = true;
      state.stage = 'await_press';
    } else {
      state.active = false;
      state.stage = 'done';
    }
    syncPrompt();
    return getSnapshot();
  }

  function onCrackProgress(toyId, pct, tempMode) {
    if (!state.active || toyId !== 'peach') return getSnapshot();

    if (state.stage === 'await_press' && pct > 0) {
      state.stage = 'after_crack';
      state.firstCrackAt = Date.now();
      analytics?.trackOnce('first_crack', 'first_crack', { toy: toyId, tempMode });
      syncPrompt();
    } else if ((state.stage === 'after_crack' || state.stage === 'await_press') && pct >= 70 && !state.warmOffered && tempMode !== 'warm') {
      state.stage = 'offer_warm';
      state.warmOffered = true;
      syncPrompt();
    }
    return getSnapshot();
  }

  function onSwitchToWarm() {
    state.warmTried = true;
    state.stage = 'warm_compare';
    saveStore.data.firstSessionDone = true;
    saveStore.persist();
    analytics?.track('switch_toy', { toy: 'peach', tempMode: 'warm', reason: 'first_session_warm_compare' });
    syncPrompt();
    return getSnapshot();
  }

  function complete() {
    state.active = false;
    state.stage = 'done';
    if (!saveStore.data.firstSessionDone) {
      saveStore.data.firstSessionDone = true;
      saveStore.persist();
    }
    syncPrompt();
    return getSnapshot();
  }

  function getSnapshot() {
    return {
      active: state.active,
      stage: state.stage,
      promptText: state.promptText,
      ctaLabel: state.ctaLabel,
      ctaAction: state.ctaAction,
    };
  }

  syncPrompt();
  return { start, onCrackProgress, onSwitchToWarm, complete, getSnapshot };
}
