// 统一存档、经济、今日试吃（周印章）、我的配方（3 槽位 + 白名单分享码）与激励视频频控
import { TOY_MAP, getLaunchFreeToyIds, getLaunchToys } from './catalog.js';

export const SAVE_KEY_V2 = 'kacha-save-v2';
export const SAVE_KEY_V1 = 'nie-save-v1';
export const SAVE_KEY_V1_BACKUP = 'nie-save-v1-backup';

export const REWARD_PER_ROUND = 10;
export const MAX_LOCAL_RECIPES = 3;
export const WEEKLY_STAMP_TARGET = 3;
export const AD_DAILY_CAP = 2;
export const AD_MIN_INTERVAL_MS = 180 * 1000;

// 配方参数白名单（只存枚举和数值，不存自由文本或图片）
export const RECIPE_WHITELIST = {
  shape: ['peach', 'crisp'],
  coreStyle: ['solid', 'marble', 'burst'],
  coreColor: ['#ff96b2', '#ffd166', '#a8e6cf', '#c7b8ff', '#fff3dc', '#8d5b3c'],
  waxColor: ['#fffaf5', '#ffd4e2', '#ffe29a', '#c9f0d8', '#c8e7ff', '#5b3319'],
  waxLayers: [1, 2, 3],
  tempMode: ['chilled', 'room', 'warm'],
  trayKind: ['ceramic', 'wood', 'silicone'],
  topping: ['none', 'sprinkles', 'nuts', 'gold'],
};

export const DEFAULT_RECIPE = {
  v: 1,
  shape: 'peach',
  coreStyle: 'burst',
  coreColor: '#ff96b2',
  waxColor: '#fffaf5',
  waxLayers: 2,
  waxClear: 0.35,
  tempMode: 'chilled',
  trayKind: 'ceramic',
  topping: 'sprinkles',
};

// 首周 7 日「今日试吃」免费轮换配方（未拥有玩具也可直接试玩）
export const DAILY_TASTE_ROTATION = [
  { id: 'mon_ice_peach',   title: '冰桃咔嚓',   subtitle: '-4°C 结霜白桃 · 陶瓷盘',     toy: 'peach',       tempMode: 'chilled', trayKind: 'ceramic',  diy: null },
  { id: 'tue_hot_potato',  title: '热薯揭壳',   subtitle: '36°C 流心烤红薯 · 胡桃木',   toy: 'sweetpotato', tempMode: 'warm',    trayKind: 'wood',     diy: null },
  { id: 'wed_pineapple',   title: '酥皮菠萝包', subtitle: '22°C 酥皮落盘碾碎 · 陶瓷盘', toy: 'pineapple',   tempMode: 'room',    trayKind: 'ceramic',  diy: null },
  { id: 'thu_triple_wax',  title: '三层脆壳',   subtitle: '-4°C 三层厚蜡团子 · 陶瓷盘', toy: 'diy',         tempMode: 'chilled', trayKind: 'ceramic',  diy: { shape: 'crisp', coreStyle: 'marble', coreColor: '#a8e6cf', waxColor: '#c8e7ff', waxLayers: 3, waxClear: 0.45, topping: 'sprinkles' } },
  { id: 'fri_wood_peach',  title: '木盘白桃',   subtitle: '-4°C 冰脆白桃 · 胡桃木盘',   toy: 'peach',       tempMode: 'chilled', trayKind: 'wood',     diy: null },
  { id: 'sat_warm_burger', title: '手温汉堡',   subtitle: '36°C 试玩未解锁款 · 硅胶垫', toy: 'burger',      tempMode: 'warm',    trayKind: 'silicone', diy: null },
  { id: 'sun_free_recipe', title: '周日自由配方', subtitle: '-4°C 定制流心白桃 · 陶瓷盘', toy: 'diy',         tempMode: 'chilled', trayKind: 'ceramic',  diy: { shape: 'peach', coreStyle: 'burst', coreColor: '#ff96b2', waxColor: '#ffd4e2', waxLayers: 2, waxClear: 0.4, topping: 'nuts' } },
];

export function getDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ISO 周键（周一为每周第一天），用于周印章统计
export function getWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getDailyTaste(date = new Date()) {
  const dow = (date.getDay() + 6) % 7; // Mon=0 .. Sun=6
  return {
    ...DAILY_TASTE_ROTATION[dow],
    dateKey: getDateKey(date),
    weekKey: getWeekKey(date),
  };
}

export function sanitizeRecipe(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const pick = (key, def) => (RECIPE_WHITELIST[key].includes(src[key]) ? src[key] : def);
  const layersNum = Number(src.waxLayers);
  const clearNum = Number(src.waxClear);
  return {
    v: 1,
    shape: pick('shape', DEFAULT_RECIPE.shape),
    coreStyle: pick('coreStyle', DEFAULT_RECIPE.coreStyle),
    coreColor: pick('coreColor', DEFAULT_RECIPE.coreColor),
    waxColor: pick('waxColor', DEFAULT_RECIPE.waxColor),
    waxLayers: RECIPE_WHITELIST.waxLayers.includes(layersNum) ? layersNum : DEFAULT_RECIPE.waxLayers,
    waxClear: Number.isFinite(clearNum) ? Math.max(0, Math.min(0.85, Math.round(clearNum * 100) / 100)) : DEFAULT_RECIPE.waxClear,
    tempMode: pick('tempMode', DEFAULT_RECIPE.tempMode),
    trayKind: pick('trayKind', DEFAULT_RECIPE.trayKind),
    topping: pick('topping', DEFAULT_RECIPE.topping),
  };
}

export function formatRecipeLabel(recipe) {
  const r = sanitizeRecipe(recipe);
  const tempTxt = r.tempMode === 'chilled' ? '冰脆' : r.tempMode === 'warm' ? '微暖' : '室温';
  const shapeTxt = r.shape === 'peach' ? '白桃' : '团子';
  const toppingTxt = r.topping === 'gold' ? '·金箔' : r.topping === 'nuts' ? '·坚果' : r.topping === 'sprinkles' ? '·糖珠' : '';
  return `${r.waxLayers}层${tempTxt}${shapeTxt}${toppingTxt}`;
}

// 配方分享：仅传版本和白名单参数，无法解析时回退默认结霜白桃
export function encodeRecipeQuery(recipe) {
  const r = sanitizeRecipe(recipe);
  const p = [
    `v=1`,
    `s=${encodeURIComponent(r.shape)}`,
    `cs=${encodeURIComponent(r.coreStyle)}`,
    `cc=${encodeURIComponent(r.coreColor.replace('#', ''))}`,
    `wc=${encodeURIComponent(r.waxColor.replace('#', ''))}`,
    `l=${r.waxLayers}`,
    `cl=${Math.round(r.waxClear * 100)}`,
    `t=${encodeURIComponent(r.tempMode)}`,
    `tr=${encodeURIComponent(r.trayKind)}`,
    `tp=${encodeURIComponent(r.topping)}`,
  ];
  return p.join('&');
}

export function decodeRecipeQuery(input) {
  try {
    let params = {};
    if (typeof input === 'string') {
      const q = input.replace(/^\?/, '');
      for (const part of q.split('&')) {
        if (!part) continue;
        const [k, v] = part.split('=');
        if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      }
    } else if (input && typeof input === 'object') {
      params = input;
    }
    if (String(params.v) !== '1') return null;
    const raw = {
      shape: params.s,
      coreStyle: params.cs,
      coreColor: params.cc ? '#' + String(params.cc).replace(/^#/, '') : undefined,
      waxColor: params.wc ? '#' + String(params.wc).replace(/^#/, '') : undefined,
      waxLayers: Number(params.l),
      waxClear: params.cl !== undefined ? Number(params.cl) / 100 : undefined,
      tempMode: params.t,
      trayKind: params.tr,
      topping: params.tp,
    };
    return sanitizeRecipe(raw);
  } catch {
    return null;
  }
}

export function createDefaultSave() {
  return {
    version: 2,
    coins: 0,
    totalEarned: 0,
    unlocked: getLaunchFreeToyIds(),
    played: {},
    squeezeRounds: 0,
    firstSessionDone: false,
    lastToy: 'peach',
    lastTempMode: 'chilled',
    lastTrayKind: 'ceramic',
    sound: true,
    vibrate: true,
    hints: true,
    theme: 'pink',
    recipes: [],
    dailyStamps: {},           // { [weekKey]: string[] (dateKeys) }
    weeklyRewardsClaimed: {},  // { [weekKey]: 'gold' | 'tray' }
    goldFoilTrials: 0,
    trayColorsUnlocked: ['default'],
    legacyAchievementsClaimed: [],
    migratedFromV1: false,
    adState: {
      dateKey: getDateKey(),
      shownToday: 0,
      lastShownAt: 0,
      grantedRequestIds: [],
    },
  };
}

// 存档读取与 v1 -> v2 安全迁移（先备份 v1，再迁移权益，旧成就不重复发奖）
export function createSaveStore(storage) {
  const getRaw = key => {
    try { return storage.getItem(key); } catch { return null; }
  };
  const setRaw = (key, val) => {
    try { storage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val)); } catch {}
  };

  function load() {
    const def = createDefaultSave();
    const rawV2 = getRaw(SAVE_KEY_V2);
    if (rawV2) {
      try {
        const parsed = typeof rawV2 === 'string' ? JSON.parse(rawV2) : rawV2;
        if (parsed && typeof parsed === 'object') {
          Object.assign(def, parsed);
        }
      } catch {}
    } else {
      // 检查是否存在老版本存档 nie-save-v1
      const rawV1 = getRaw(SAVE_KEY_V1);
      if (rawV1) {
        // 先完整备份老存档
        setRaw(SAVE_KEY_V1_BACKUP, rawV1);
        try {
          const old = typeof rawV1 === 'string' ? JSON.parse(rawV1) : rawV1;
          if (old && typeof old === 'object') {
            def.coins = Math.max(0, Number(old.coins) || 0);
            def.totalEarned = Math.max(def.coins, Number(old.totalEarned) || 0);
            const oldUnlocked = Array.isArray(old.unlocked) ? old.unlocked : [];
            def.unlocked = Array.from(new Set([...getLaunchFreeToyIds(), ...oldUnlocked]));
            def.played = old.played && typeof old.played === 'object' ? { ...old.played } : {};
            def.squeezeRounds = Math.max(0, Number(old.squeezeRounds) || 0);
            def.sound = old.sound !== undefined ? !!old.sound : true;
            def.vibrate = old.vibrate !== undefined ? !!old.vibrate : true;
            def.hints = old.hints !== undefined ? !!old.hints : true;
            def.theme = old.theme || 'pink';
            def.legacyAchievementsClaimed = Array.isArray(old.claimed) ? old.claimed.slice() : [];
            def.migratedFromV1 = true;
            // 老用户若已有游玩记录，保留其非首次状态（仍可随时体验冰桃）
            if (def.squeezeRounds > 0 || Object.keys(def.played).length > 0) {
              def.firstSessionDone = true;
            }
          }
        } catch {}
        setRaw(SAVE_KEY_V2, def);
      }
    }

    // 兜底字段规范化
    const freeIds = getLaunchFreeToyIds();
    if (!Array.isArray(def.unlocked)) def.unlocked = freeIds.slice();
    for (const id of freeIds) if (!def.unlocked.includes(id)) def.unlocked.push(id);
    if (!Array.isArray(def.recipes)) def.recipes = [];
    def.recipes = def.recipes.slice(0, MAX_LOCAL_RECIPES).map(sanitizeRecipe);
    if (!def.dailyStamps || typeof def.dailyStamps !== 'object') def.dailyStamps = {};
    if (!def.weeklyRewardsClaimed || typeof def.weeklyRewardsClaimed !== 'object') def.weeklyRewardsClaimed = {};
    if (!def.adState || typeof def.adState !== 'object') {
      def.adState = { dateKey: getDateKey(), shownToday: 0, lastShownAt: 0, grantedRequestIds: [] };
    }
    def.coins = Math.max(0, Number(def.coins) || 0);
    def.goldFoilTrials = Math.max(0, Number(def.goldFoilTrials) || 0);
    return def;
  }

  let data = load();

  function persist() {
    setRaw(SAVE_KEY_V2, data);
  }

  function isToyUnlocked(id) {
    const meta = TOY_MAP[id];
    if (!meta) return id === 'diy';
    return meta.free || data.unlocked.includes(id);
  }

  function unlockToy(id) {
    const meta = TOY_MAP[id];
    if (!meta) return { ok: false, reason: 'unknown' };
    if (isToyUnlocked(id)) return { ok: true, already: true };
    if (data.coins < meta.price) return { ok: false, reason: 'insufficient_coins', need: meta.price - data.coins };
    data.coins -= meta.price;
    data.unlocked.push(id);
    persist();
    return { ok: true, coins: data.coins };
  }

  // 每次新开玩具最多结算一次 +10 金币（重置不重复结算）
  let settledSessionId = null;
  function beginToySession(sessionId, toyId) {
    settledSessionId = null;
    if (toyId && toyId !== 'diy') {
      data.played[toyId] = (data.played[toyId] || 0) + 1;
      data.lastToy = toyId;
    }
    persist();
    return sessionId;
  }

  function settleRound(sessionId, isDailyTaste = false, now = new Date()) {
    let coinsAdded = 0;
    if (sessionId && settledSessionId !== sessionId) {
      settledSessionId = sessionId;
      data.coins += REWARD_PER_ROUND;
      data.totalEarned += REWARD_PER_ROUND;
      data.squeezeRounds += 1;
      coinsAdded = REWARD_PER_ROUND;
    }

    let stampAdded = false;
    const wk = getWeekKey(now);
    const dk = getDateKey(now);
    if (isDailyTaste) {
      const list = Array.isArray(data.dailyStamps[wk]) ? data.dailyStamps[wk] : [];
      if (!list.includes(dk)) {
        list.push(dk);
        data.dailyStamps[wk] = list;
        stampAdded = true;
      }
    }

    if (coinsAdded > 0 || stampAdded) persist();
    return { coinsAdded, stampAdded, coins: data.coins, weekStamps: getWeekStampStatus(now) };
  }

  function getWeekStampStatus(now = new Date()) {
    const wk = getWeekKey(now);
    const dk = getDateKey(now);
    const list = Array.isArray(data.dailyStamps[wk]) ? data.dailyStamps[wk] : [];
    const claimed = data.weeklyRewardsClaimed[wk] || null;
    return {
      weekKey: wk,
      todayDone: list.includes(dk),
      count: list.length,
      target: WEEKLY_STAMP_TARGET,
      canClaim: list.length >= WEEKLY_STAMP_TARGET && !claimed,
      claimed,
    };
  }

  function claimWeeklyReward(choice = 'gold', now = new Date()) {
    const st = getWeekStampStatus(now);
    if (!st.canClaim) return { ok: false, reason: 'not_eligible' };
    data.weeklyRewardsClaimed[st.weekKey] = choice;
    if (choice === 'gold') {
      data.goldFoilTrials += 1;
    } else if (choice === 'tray') {
      if (!data.trayColorsUnlocked.includes('peach_blossom')) {
        data.trayColorsUnlocked.push('peach_blossom');
      }
    }
    persist();
    return { ok: true, choice, goldFoilTrials: data.goldFoilTrials };
  }

  function saveRecipe(recipe, slotIndex = -1) {
    const clean = sanitizeRecipe(recipe);
    if (slotIndex >= 0 && slotIndex < data.recipes.length) {
      data.recipes[slotIndex] = clean;
    } else if (data.recipes.length < MAX_LOCAL_RECIPES) {
      data.recipes.push(clean);
    } else {
      // 超过 3 个时覆盖最旧槽位
      data.recipes.shift();
      data.recipes.push(clean);
    }
    persist();
    return data.recipes.slice();
  }

  function deleteRecipe(slotIndex) {
    if (slotIndex >= 0 && slotIndex < data.recipes.length) {
      data.recipes.splice(slotIndex, 1);
      persist();
    }
    return data.recipes.slice();
  }

  function consumeGoldFoilTrial() {
    if (data.goldFoilTrials <= 0) return false;
    data.goldFoilTrials -= 1;
    persist();
    return true;
  }

  // 激励视频频控校验（每天最多 2 次、间隔 >= 180 秒）
  function canShowRewardedAd(nowMs = Date.now(), isRecording = false) {
    if (isRecording) return { allowed: false, reason: 'recording' };
    const today = getDateKey(new Date(nowMs));
    if (data.adState.dateKey !== today) {
      data.adState.dateKey = today;
      data.adState.shownToday = 0;
    }
    if (data.adState.shownToday >= AD_DAILY_CAP) {
      return { allowed: false, reason: 'daily_cap', remainingSec: 0 };
    }
    const elapsed = nowMs - (data.adState.lastShownAt || 0);
    if (data.adState.lastShownAt > 0 && elapsed < AD_MIN_INTERVAL_MS) {
      return { allowed: false, reason: 'cooldown', remainingSec: Math.ceil((AD_MIN_INTERVAL_MS - elapsed) / 1000) };
    }
    return { allowed: true, remainingToday: AD_DAILY_CAP - data.adState.shownToday };
  }

  function recordAdRewardGranted(requestId, nowMs = Date.now()) {
    if (!requestId) return { granted: false, reason: 'missing_request_id' };
    const grantedList = Array.isArray(data.adState.grantedRequestIds) ? data.adState.grantedRequestIds : [];
    if (grantedList.includes(requestId)) {
      return { granted: false, reason: 'duplicate_request' };
    }
    const today = getDateKey(new Date(nowMs));
    if (data.adState.dateKey !== today) {
      data.adState.dateKey = today;
      data.adState.shownToday = 0;
    }
    data.adState.shownToday += 1;
    data.adState.lastShownAt = nowMs;
    grantedList.push(requestId);
    if (grantedList.length > 30) grantedList.splice(0, grantedList.length - 30);
    data.adState.grantedRequestIds = grantedList;
    persist();
    return { granted: true };
  }

  function getLaunchCodexProgress() {
    const launch = getLaunchToys();
    const owned = launch.filter(t => isToyUnlocked(t.id)).length;
    return { owned, total: launch.length };
  }

  return {
    get data() { return data; },
    persist,
    isToyUnlocked,
    unlockToy,
    beginToySession,
    settleRound,
    getWeekStampStatus,
    claimWeeklyReward,
    saveRecipe,
    deleteRecipe,
    consumeGoldFoilTrial,
    canShowRewardedAd,
    recordAdRewardGranted,
    getLaunchCodexProgress,
  };
}
