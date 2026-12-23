// 统一玩具清单（单一数据源）：Web、微信小游戏、抖音小游戏共用
// 显式标注免费状态、金币价格、缩略图、玩法类型与出场波次，构建期强校验缺图或漏价。

export const GAME_TITLE = '咔嚓捏捏铺';
export const GAME_SUBTITLE = '一按就裂的3D脆皮解压';

export const TOY_CATEGORIES = [
  { id: 'crisp', title: '脆皮捏捏' },
  { id: 'ball', title: '球皮捏捏' },
  { id: 'fizz', title: '气泡捏捏' },
  { id: 'other', title: '其他' },
];

// 初始免费开放 12 款（覆盖脆皮/球皮/气泡/软泥全部核心手感），其余 20 款 20/40/60 金币免费解锁
export const LAUNCH_TOY_IDS = [
  'peach', 'pineapple', 'sweetpotato', 'crisp', 'slime', 'layer', 'burger', 'soap',
  'fries', 'donut', 'carrot', 'hotdog', 'bread', 'ice', 'egg', 'mango', 'choco', 'melon', 'berry', 'apple', 'citrus',
  'malt', 'bead', 'pearl', 'brick', 'butter',
  'fizz', 'fizzO', 'fizzC', 'fizzL',
  'cake', 'cat',
];

export const TOY_CATALOG = [
  // ── 脆皮捏捏（19 款）──
  { id: 'peach',       name: '爆浆白桃',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'chilled', thumb: 'thumbs/peach.png',       isNew: true,  desc: '结霜冰壳，一按脆裂爆浆' },
  { id: 'pineapple',   name: '酥皮菠萝包',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'room',    thumb: 'thumbs/pineapple.png',   isNew: true,  desc: '金黄酥壳，落盘可二次碾碎' },
  { id: 'sweetpotato', name: '流心烤红薯',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'warm',    thumb: 'thumbs/sweetpotato.png', isNew: true,  desc: '整片揭壳，热乎蜜薯流心' },
  { id: 'crisp',       name: '脆皮捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'room',    thumb: 'thumbs/crisp.png',       isNew: false, desc: '经典标准脆皮手感' },
  { id: 'burger',      name: '汉堡捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'room',    thumb: 'thumbs/burger.png',      isNew: false, desc: '厚实多汁，掌压解压' },
  { id: 'donut',       name: '甜甜圈捏捏',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'room',    thumb: 'thumbs/donut.png',       desc: '甜美糖霜脆壳' },
  { id: 'berry',       name: '草莓捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: true,  price: 0,  defaultTemp: 'chilled', thumb: 'thumbs/berry.png',       desc: '冰凉脆皮草莓' },
  { id: 'layer',       name: '多层脆皮捏捏',   category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 20, defaultTemp: 'chilled', thumb: 'thumbs/layer.png',       desc: '层层剥壳，多段清脆反馈' },
  { id: 'fries',       name: '薯条捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 20, defaultTemp: 'room',    thumb: 'thumbs/fries.png',       desc: '香脆金黄薯条壳' },
  { id: 'bread',       name: '面包捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 20, defaultTemp: 'room',    thumb: 'thumbs/bread.png',       desc: '松软内芯裹脆蜡' },
  { id: 'melon',       name: '西瓜捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 20, defaultTemp: 'chilled', thumb: 'thumbs/melon.png',       desc: '冰镇清脆西瓜片' },
  { id: 'carrot',      name: '胡萝卜捏捏',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 40, defaultTemp: 'room',    thumb: 'thumbs/carrot.png',      desc: '长条爽脆折断感' },
  { id: 'hotdog',      name: '热狗捏捏',       category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 40, defaultTemp: 'room',    thumb: 'thumbs/hotdog.png',      desc: '香肠酱汁脆皮包' },
  { id: 'ice',         name: '脆皮冰激凌',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 40, defaultTemp: 'chilled', thumb: 'thumbs/ice.png',         desc: '黑巧脆壳雪糕棒' },
  { id: 'egg',         name: '咸鸭蛋捏捏',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 40, defaultTemp: 'room',    thumb: 'thumbs/egg.png',         desc: '淡青蛋壳爆浆流油' },
  { id: 'apple',       name: '苹果片捏捏',     category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 40, defaultTemp: 'room',    thumb: 'thumbs/apple.png',       desc: '分层切片脆皮果' },
  { id: 'mango',       name: '芒果爆浆捏捏',   category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 60, defaultTemp: 'chilled', thumb: 'thumbs/mango.png',       desc: '厚蜡大块脆裂爆奶油浆' },
  { id: 'choco',       name: '巧克力脆球捏捏', category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 60, defaultTemp: 'chilled', thumb: 'thumbs/choco.png',       desc: '浓郁黑巧脆壳爆浆' },
  { id: 'citrus',      name: '橙子柠檬片捏捏', category: 'crisp', gameplay: 'wax',   launchWave: 1, free: false, price: 60, defaultTemp: 'chilled', thumb: 'thumbs/citrus.png',      desc: '清爽柑橘分层脆皮' },

  // ── 球皮捏捏（5 款）──
  { id: 'malt',   name: '麦芽糖捏捏',       category: 'ball',  gameplay: 'soft', launchWave: 1, free: true,  price: 0,  defaultTemp: 'room', thumb: 'thumbs/malt.png',   desc: '透亮拉丝麦芽糖球' },
  { id: 'bead',   name: '粉珠捏捏',         category: 'ball',  gameplay: 'bead', launchWave: 1, free: true,  price: 0,  defaultTemp: 'room', thumb: 'thumbs/bead.png',   desc: '沙沙粉珠揉捏声' },
  { id: 'brick',  name: '积木捏捏',         category: 'ball',  gameplay: 'bead', launchWave: 1, free: false, price: 20, defaultTemp: 'room', thumb: 'thumbs/brick.png',  desc: '颗粒积木碰撞手感' },
  { id: 'pearl',  name: '蓝珠捏捏',         category: 'ball',  gameplay: 'bead', launchWave: 1, free: false, price: 40, defaultTemp: 'room', thumb: 'thumbs/pearl.png',  desc: '大颗蓝珠清脆摩擦' },
  { id: 'butter', name: '凡士林黄油条捏捏', category: 'ball',  gameplay: 'soft', launchWave: 1, free: false, price: 60, defaultTemp: 'warm', thumb: 'thumbs/butter.png', desc: '丝滑绵密黄油质感' },

  // ── 气泡捏捏（4 款）──
  { id: 'fizz',   name: '碳酸小袋子捏捏',   category: 'fizz',  gameplay: 'fizz', launchWave: 1, free: true,  price: 0,  defaultTemp: 'chilled', thumb: 'thumbs/fizz.png',  desc: '柠檬气泡滋滋作响' },
  { id: 'fizzO',  name: '橘子气泡水捏捏',   category: 'fizz',  gameplay: 'fizz', launchWave: 1, free: true,  price: 0,  defaultTemp: 'chilled', thumb: 'thumbs/fizzO.png', desc: '橘子汽水按压起泡' },
  { id: 'fizzC',  name: '可乐气泡水捏捏',   category: 'fizz',  gameplay: 'fizz', launchWave: 1, free: false, price: 20, defaultTemp: 'chilled', thumb: 'thumbs/fizzC.png', desc: '冰爽可乐气泡袋' },
  { id: 'fizzL',  name: '荔枝气泡水捏捏',   category: 'fizz',  gameplay: 'fizz', launchWave: 1, free: false, price: 40, defaultTemp: 'chilled', thumb: 'thumbs/fizzL.png', desc: '清甜荔枝苏打袋' },

  // ── 软泥与趣味（4 款）──
  { id: 'slime',  name: '史莱姆',           category: 'other', gameplay: 'fluid', launchWave: 1, free: true,  price: 0,  defaultTemp: 'room', thumb: 'thumbs/slime.png', desc: '流体拉丝，无壳揉捏放松' },
  { id: 'cake',   name: '草莓蛋糕',         category: 'other', gameplay: 'soft',  launchWave: 1, free: false, price: 20, defaultTemp: 'room', thumb: 'thumbs/cake.png',  desc: 'Q弹奶油表情蛋糕' },
  { id: 'cat',    name: '奶油小猫',         category: 'other', gameplay: 'soft',  launchWave: 1, free: false, price: 20, defaultTemp: 'room', thumb: 'thumbs/cat.png',   desc: '软糯表情奶油小猫' },
  { id: 'soap',   name: '肥皂球捏捏',       category: 'other', gameplay: 'soap',  launchWave: 1, free: false, price: 60, defaultTemp: 'room', thumb: 'thumbs/soap.png',  desc: '捏碎皂球，细腻碎屑声' },
];

export const TOY_MAP = Object.fromEntries(TOY_CATALOG.map(t => [t.id, t]));

export function getToyMeta(id) {
  return TOY_MAP[id] || null;
}

export function getLaunchToys() {
  return TOY_CATALOG.filter(t => t.launchWave === 1);
}

export function getLaunchFreeToyIds() {
  return TOY_CATALOG.filter(t => t.launchWave === 1 && t.free).map(t => t.id);
}

export function getCatalogByMode(mode = 'launch') {
  return mode === 'all' ? TOY_CATALOG.slice() : getLaunchToys();
}

export function getSectionsByMode(mode = 'launch') {
  const list = getCatalogByMode(mode);
  if (mode === 'launch') {
    return [{ id: 'launch', title: '首发精选 · 8 款', toys: list }];
  }
  return TOY_CATEGORIES.map(cat => ({
    id: cat.id,
    title: cat.title,
    toys: list.filter(t => t.category === cat.id),
  })).filter(sec => sec.toys.length > 0);
}

// 构建期校验：缺缩略图或漏标价格直接抛错，阻断构建
export function validateCatalog(existingThumbFiles) {
  const errors = [];
  const seen = new Set();
  for (const t of TOY_CATALOG) {
    if (!t.id || seen.has(t.id)) errors.push(`重复或空玩具 ID: ${t.id}`);
    seen.add(t.id);
    if (typeof t.free !== 'boolean') errors.push(`玩具 ${t.id} 缺少布尔 free 字段`);
    if (typeof t.price !== 'number' || Number.isNaN(t.price) || t.price < 0) {
      errors.push(`玩具 ${t.id} 缺少显式数字 price`);
    }
    if (t.free && t.price !== 0) errors.push(`免费玩具 ${t.id} 的 price 必须为 0`);
    if (!t.free && t.price <= 0) errors.push(`付费解锁玩具 ${t.id} 的 price 必须 > 0`);
    if (!t.thumb) errors.push(`玩具 ${t.id} 缺少 thumb 路径`);
    if (existingThumbFiles) {
      const file = t.thumb.replace(/^thumbs\//, '');
      if (!existingThumbFiles.has(file)) {
        errors.push(`玩具 ${t.id} 缺少缩略图文件: ${t.thumb}`);
      }
    }
  }
  if (errors.length) {
    throw new Error('玩具清单校验失败:\n- ' + errors.join('\n- '));
  }
  return true;
}
