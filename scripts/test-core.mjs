import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TOY_CATALOG, getLaunchToys, validateCatalog } from '../src/game/catalog.js';
import {
  createSaveStore,
  encodeRecipeQuery,
  decodeRecipeQuery,
  SAVE_KEY_V1,
  SAVE_KEY_V1_BACKUP,
} from '../src/game/save.js';
import { createFirstSessionGuide } from '../src/game/first-session.js';
import { getCurrentOrder, getShopLevel } from '../src/game/orders.js';

// 1. 统一玩具清单与缩略图校验
const thumbs = new Set(fs.readdirSync('./assets/thumbs').filter(f => f.endsWith('.png')));
assert.equal(TOY_CATALOG.length, 32);
assert.equal(getLaunchToys().length, 32);
assert.equal(validateCatalog(thumbs), true);

// 2. 老存档 v1 -> v2 自动备份与权益无损迁移
const mem = new Map();
const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
mem.set(SAVE_KEY_V1, JSON.stringify({ coins: 50, totalEarned: 90, unlocked: ['crisp', 'mango'], claimed: ['first_play'], squeezeRounds: 4, sound: false }));
const migrated = createSaveStore(storage);
assert.ok(mem.get(SAVE_KEY_V1_BACKUP), 'v1 backup must exist');
assert.equal(migrated.data.coins, 50);
assert.ok(migrated.isToyUnlocked('mango'));
assert.ok(migrated.isToyUnlocked('peach'));
assert.equal(migrated.data.migratedFromV1, true);

// 3. 新用户 0 金币 + 重置不重复结算
const mem2 = new Map();
const st2 = { getItem: k => mem2.get(k) ?? null, setItem: (k, v) => mem2.set(k, v), removeItem: k => mem2.delete(k) };
const fresh = createSaveStore(st2);
assert.equal(fresh.data.coins, 0);
fresh.beginToySession(1, 'peach');
assert.equal(fresh.settleRound(1, true, new Date('2026-12-21')).coinsAdded, 10);
assert.equal(fresh.settleRound(1, true, new Date('2026-12-21')).coinsAdded, 0);

// 4. 周印章（任意 3 天）与金箔体验券兑换
fresh.beginToySession(2, 'sweetpotato');
fresh.settleRound(2, true, new Date('2026-12-23'));
fresh.beginToySession(3, 'pineapple');
fresh.settleRound(3, true, new Date('2026-12-26'));
const wk = fresh.getWeekStampStatus(new Date('2026-12-26'));
assert.equal(wk.count, 3);
assert.equal(wk.canClaim, true);
assert.equal(fresh.claimWeeklyReward('gold', new Date('2026-12-26')).ok, true);
assert.equal(fresh.data.goldFoilTrials, 1);

// 5. 配方白名单编解码
const q = encodeRecipeQuery({ shape: 'peach', coreStyle: 'burst', waxLayers: 3, tempMode: 'chilled', trayKind: 'wood', topping: 'gold' });
const dec = decodeRecipeQuery(q);
assert.equal(dec.shape, 'peach');
assert.equal(dec.waxLayers, 3);
assert.equal(dec.topping, 'gold');
assert.equal(decodeRecipeQuery('v=99&s=bad'), null);

// 6. 激励视频频控（2次/日，180s间隔，幂等 requestId）
const now = 1700000000000;
assert.equal(fresh.canShowRewardedAd(now, false).allowed, true);
assert.equal(fresh.recordAdRewardGranted('req1', now).granted, true);
assert.equal(fresh.recordAdRewardGranted('req1', now).granted, false);
assert.equal(fresh.canShowRewardedAd(now + 60000, false).allowed, false);
assert.equal(fresh.canShowRewardedAd(now + 181000, false).allowed, true);
assert.equal(fresh.recordAdRewardGranted('req2', now + 181000).granted, true);
assert.equal(fresh.canShowRewardedAd(now + 400000, false).allowed, false);

// 7. 首局漏斗
const guide = createFirstSessionGuide(fresh, null);
assert.equal(guide.start(true).stage, 'await_press');
assert.equal(guide.onCrackProgress('peach', 12, 'chilled').stage, 'after_crack');
assert.equal(guide.onCrackProgress('peach', 72, 'chilled').stage, 'offer_warm');
assert.equal(guide.onSwitchToWarm().stage, 'warm_compare');

// 8. 顾客订单循环与小店等级
const ord1 = getCurrentOrder(0);
assert.equal(ord1.toy, 'peach');
assert.equal(ord1.tempMode, 'chilled');
assert.equal(ord1.customer.id, 'bunny');
const ord2 = getCurrentOrder(1);
assert.equal(ord2.toy, 'peach');
assert.equal(ord2.tempMode, 'warm');
assert.equal(getShopLevel(0).level, 1);
assert.equal(getShopLevel(3).level, 2);

console.log('[test-core] all assertions passed!');
