// 原创「治愈手作小店」轻接单营业系统
// 零倒计时、零失败，给玩家提供轻松的解压目标、冷暖对比引导与小店成长反馈。
import { getDailyTaste } from './save.js';

export const CUSTOMERS = [
  { id: 'bunny', name: '蜜桃兔兔', palette: { fur: '#fff6f2', ear: '#f9b7c4', cheek: '#ff96aa', scarf: '#eb6b7f' } },
  { id: 'bear',  name: '奶糖小熊', palette: { fur: '#d8a478', ear: '#b87e52', cheek: '#f29b82', scarf: '#5aa882' } },
  { id: 'shiba', name: '抹茶柴犬', palette: { fur: '#e8b976', ear: '#c98e49', cheek: '#f09585', scarf: '#d97b3e' } },
  { id: 'cat',   name: '布丁橘猫', palette: { fur: '#f4c57a', ear: '#d99848', cheek: '#f29a8c', scarf: '#4b9de8' } },
  { id: 'sheep', name: '云朵绵羊', palette: { fur: '#fffdf8', ear: '#e5d3c5', cheek: '#f5a8b8', scarf: '#9b7fd4' } },
];

export const SHOP_LEVELS = [
  { level: 1, title: '手作学徒', minOrders: 0 },
  { level: 2, title: '脆皮匠人', minOrders: 3 },
  { level: 3, title: '人气店主', minOrders: 7 },
  { level: 4, title: '咔嚓大师', minOrders: 12 },
];

export function getShopLevel(completedOrders = 0) {
  let cur = SHOP_LEVELS[0];
  for (const lv of SHOP_LEVELS) {
    if (completedOrders >= lv.minOrders) cur = lv;
  }
  return cur;
}

// 精选营业订单池：前 2 单自然承接「-4°C 冰桃破壳 → 36°C 热桃对比」首局漏斗
const SCRIPTED_ORDERS = [
  {
    id: 'ord_ice_peach',
    customerId: 'bunny',
    toy: 'peach',
    tempMode: 'chilled',
    trayKind: 'ceramic',
    targetPct: 70,
    title: '冰脆结霜白桃',
    speech: '刚从冰箱拿出的白桃，帮我咔嚓捏碎听听声吧~',
    tip: '按住白桃听它脆裂，达 70% 即可交单',
    diy: null,
  },
  {
    id: 'ord_warm_peach',
    customerId: 'bear',
    toy: 'peach',
    tempMode: 'warm',
    trayKind: 'wood',
    targetPct: 75,
    title: '36°C 捂热白桃',
    speech: '想对比下 36°C 捂热的白桃，黏软慢裂一定超治愈！',
    tip: '感受手温下黏软醇厚的裂声差异',
    diy: null,
  },
  {
    id: 'ord_pineapple',
    customerId: 'shiba',
    toy: 'pineapple',
    tempMode: 'room',
    trayKind: 'ceramic',
    targetPct: 80,
    title: '酥皮菠萝包',
    speech: '金黄酥皮掉在瓷盘上再压碎，听起来一定超解压~',
    tip: '碎壳掉盘后可划过托盘二次碾碎',
    diy: null,
  },
  {
    id: 'ord_sweetpotato',
    customerId: 'cat',
    toy: 'sweetpotato',
    tempMode: 'warm',
    trayKind: 'wood',
    targetPct: 75,
    title: '热乎流心烤红薯',
    speech: '切到「剥」手势，帮我整片揭开烤红薯的脆皮吧！',
    tip: '试试「剥」工具沿裂缝整片掀开',
    diy: null,
  },
  {
    id: 'ord_slime',
    customerId: 'sheep',
    toy: 'slime',
    tempMode: 'room',
    trayKind: 'silicone',
    targetPct: 100,
    title: '云朵流体史莱姆',
    speech: '今天想放松揉一团软乎乎的史莱姆，慢慢拉丝~',
    tip: '揉捏拉丝填满进度条即可完成',
    diy: null,
  },
  {
    id: 'ord_diy_triple',
    customerId: 'bunny',
    toy: 'diy',
    tempMode: 'chilled',
    trayKind: 'ceramic',
    targetPct: 80,
    title: '三层厚蜡定制团',
    speech: '想要一颗 3 层厚壳的冰脆团子，敲起来一定很带感！',
    tip: '厚壳击穿阻尼更明显，试试掌压或戳',
    diy: { shape: 'crisp', coreStyle: 'marble', coreColor: '#a8e6cf', waxColor: '#fffaf5', waxLayers: 3, waxClear: 0.4, topping: 'sprinkles' },
  },
  {
    id: 'ord_fizz',
    customerId: 'cat',
    toy: 'fizz',
    tempMode: 'chilled',
    trayKind: 'ceramic',
    targetPct: 100,
    title: '冰镇柠檬气泡袋',
    speech: '想听碳酸气泡袋滋滋作响的声音，按住里面的小蜡皮哦~',
    tip: '长按袋中气泡与蜡皮，填满解压进度',
    diy: null,
  },
  {
    id: 'ord_bead',
    customerId: 'bear',
    toy: 'bead',
    tempMode: 'room',
    trayKind: 'wood',
    targetPct: 100,
    title: '沙沙粉珠捏捏',
    speech: '听说粉珠球揉起来沙沙作响，帮我捏一捏听听声~',
    tip: '用「捏」或「压」感受颗粒摩擦声',
    diy: null,
  },
  {
    id: 'ord_donut',
    customerId: 'shiba',
    toy: 'donut',
    tempMode: 'chilled',
    trayKind: 'ceramic',
    targetPct: 80,
    title: '冰脆糖霜甜甜圈',
    speech: '下午茶来一颗冰镇脆皮甜甜圈，整圈压碎超满足！',
    tip: '绕圈戳破糖霜脆壳达 80%',
    diy: null,
  },
];

export function getCustomerById(id) {
  return CUSTOMERS.find(c => c.id === id) || CUSTOMERS[0];
}

export function getCurrentOrder(completedOrders = 0) {
  const idx = Math.max(0, Number(completedOrders) || 0);
  if (idx < SCRIPTED_ORDERS.length) {
    const ord = SCRIPTED_ORDERS[idx];
    return { ...ord, customer: getCustomerById(ord.customerId), orderNo: idx + 1 };
  }
  // 后续轮换今日试吃与经典订单
  const daily = getDailyTaste();
  if (idx % 3 === 0) {
    const cust = CUSTOMERS[idx % CUSTOMERS.length];
    return {
      id: `ord_daily_${daily.dateKey}`,
      customerId: cust.id,
      customer: cust,
      toy: daily.toy,
      tempMode: daily.tempMode,
      trayKind: daily.trayKind,
      targetPct: daily.toy === 'slime' ? 100 : 80,
      title: `今日限定 · ${daily.title}`,
      speech: `听说今天的限定款「${daily.title}」特别脆，帮我来一份~`,
      tip: '完成本单同时自动点亮今日试吃印章',
      diy: daily.diy || null,
      isDailyTaste: true,
      orderNo: idx + 1,
    };
  }
  const base = SCRIPTED_ORDERS[idx % SCRIPTED_ORDERS.length];
  const cust = CUSTOMERS[(idx + 1) % CUSTOMERS.length];
  return { ...base, customerId: cust.id, customer: cust, orderNo: idx + 1 };
}
