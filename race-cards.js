// Ninja-Must-Die-3-inspired 3v3 Economy & Tactical Card System (16 core cards, 3 presets,
// 6-card deck building, 3-slot live shop, 3-slot hand, clone, anti-curse shield & fallen-ally boost).
// Pure logic module (zero DOM / Three.js) ready for future authoritative server sharing.

export const CARD_CATEGORIES = {
  burst: { label: '红 · 爆发', color: '#f05a3c', bg: '#451d18' },
  curse: { label: '紫 · 黑卡', color: '#b46cff', bg: '#2f1a46' },
  defense: { label: '蓝 · 盾奶', color: '#3ec6ff', bg: '#133144' },
  passive: { label: '绿 · 成长', color: '#47e0a0', bg: '#14382c' },
};

export const RACE_CARDS = [
  // --- 4 Red / Burst Cards (对标忍3 破釜沉舟 / 大忍术瓶 / 通灵号角 / 刷新武器) ---
  {
    id: 'desperate_fury',
    name: '破釜沉舟',
    category: 'burst',
    cost: 65,
    target: 'self',
    icon: '🔥',
    short: '扣40%体温 · 12秒伤害+55%',
    desc: '立刻消耗当前 40% 体温，换取 12 秒内对 Boss 全伤害 +55%，虚弱期秒血核心！',
    duration: 12,
  },
  {
    id: 'krill_flask',
    name: '高能鱼油瓶',
    category: 'burst',
    cost: 55,
    target: 'self',
    icon: '⚡',
    short: '大招充能 +65%',
    desc: '立刻为自己回复 65% 大招能量，抢先手打出双大招爆发！',
  },
  {
    id: 'ocean_horn',
    name: '海洋号角',
    category: 'burst',
    cost: 80,
    target: 'team_boss',
    icon: '🐋',
    short: '召唤虎鲸信天翁齐轰 1350 伤',
    desc: '吹响极地号角，召唤黑白虎鲸与信天翁群齐轰己方 Boss 造成 1350 穿甲团伤！',
  },
  {
    id: 'rapid_reload',
    name: '极速整备',
    category: 'burst',
    cost: 45,
    target: 'self',
    icon: '⚙️',
    short: '重置装备冷却 + 8秒攻速+25%',
    desc: '立刻刷新极地装备技能冷却，并使 8 秒内冰晶射速提升 25%。',
    duration: 8,
  },
  {
    id: 'orbital_ice_cannon',
    name: '极地轨道冰炮',
    category: 'burst',
    cost: 95,
    target: 'team_boss',
    icon: '☄️',
    short: '王牌：三道轨道炮轰 2400 伤+碎盾',
    desc: '【高价值王牌】定位卫星锁定 Boss，天降三道极地轨道冰晶激光柱轰出 2400 巨额伤害并瞬间粉碎 2200 护盾！',
  },
  {
    id: 'emperor_stampede',
    name: '帝企鹅军团冲锋',
    category: 'burst',
    cost: 105,
    target: 'team_boss',
    icon: '🐧',
    short: '王牌：5幻影帝企鹅撞击 2100伤+全队狂速',
    desc: '【高价值王牌】召唤 5 只极光幻影帝企鹅结阵破冰猛撞 Boss 造成 2100 伤，并使全队 10 秒攻速 +35% 且跑图可撞碎沿途障碍！',
    duration: 10,
  },

  // --- 6 Purple / Interference "Black" Cards (对标忍3 群封 / 群虚 / Boss强化 / 赛道障碍 / 能量涣散) ---
  {
    id: 'group_seal',
    name: '群体封印',
    category: 'curse',
    cost: 75,
    target: 'enemy_team',
    icon: '🔒',
    short: '敌方全队禁大招与装备 6 秒',
    desc: '最致命黑卡！使敌方全队 6 秒内无法释放大招与装备技能，专废敌方虚弱爆发！',
    duration: 6,
  },
  {
    id: 'polar_chill',
    name: '群体寒流',
    category: 'curse',
    cost: 60,
    target: 'enemy_team',
    icon: '❄️',
    short: '敌方全队伤害-35%且急剧失温 8秒',
    desc: '对敌方赛道降下刺骨暴风雪，8 秒内敌方输出降低 35% 并持续流失大量体温。',
    duration: 8,
  },
  {
    id: 'boss_surge',
    name: '生态恶化',
    category: 'curse',
    cost: 70,
    target: 'enemy_boss',
    icon: '☣️',
    short: '给敌方Boss套 1800 护盾并狂暴',
    desc: '强化敌方赛道上的 Boss，立刻为其附加 1800 点污染护盾并加速弹幕频率！',
  },
  {
    id: 'tourist_block',
    name: '游客抢拍团',
    category: 'curse',
    cost: 45,
    target: 'enemy_team',
    icon: '📷',
    short: '强制关闭敌方道闸或致盲减速 5秒',
    desc: '跑图期强行关闭敌方所有道闸并施加减速；Boss 期干扰敌方视野并减慢 25% 移速！',
    duration: 5,
  },
  {
    id: 'dark_slick',
    name: '暗流浮油',
    category: 'curse',
    cost: 50,
    target: 'enemy_team',
    icon: '🛢️',
    short: '给敌方领跑者泼油减速 6秒',
    desc: '在敌方领跑者脚下涌出浓重原油，立刻叠加 45% 沾油并降低移速与射速！',
    duration: 6,
  },
  {
    id: 'energy_siphon',
    name: '能量虹吸',
    category: 'curse',
    cost: 55,
    target: 'enemy_team',
    icon: '🌀',
    short: '抽离敌方全队 35% 大招能量',
    desc: '强行抽走敌方全体 35% 大招能量，同时给自己回复 20% 能量！',
  },
  {
    id: 'absolute_zero',
    name: '绝对零度时停',
    category: 'curse',
    cost: 95,
    target: 'enemy_team',
    icon: '🧊',
    short: '王牌黑卡：冻住敌方移速-70%并封技 4.5秒',
    desc: '【高价值王牌黑卡】召唤极寒冰晶冻结敌方全队 4.5 秒（移速暴跌 70% 且禁大招/装备），同时催动敌方 Boss 提前狂暴！',
    duration: 4.5,
  },
  {
    id: 'blacktide_meteor',
    name: '黑潮陨石天灾',
    category: 'curse',
    cost: 100,
    target: 'enemy_team',
    icon: '☄️',
    short: '王牌黑卡：8秒暗油陨石雨+掠夺敌方磷虾币',
    desc: '【高价值王牌黑卡】向敌方赛道降下 8 秒暗紫陨石天灾持续扣血迫使走位，同时每秒掠夺敌方 4 磷虾币转入我方！',
    duration: 8,
  },

  // --- 3 Blue / Counter-Shield & Sustain Cards (对标忍3 卡牌免疫 / 群体恢复 / 容错保命) ---
  {
    id: 'aurora_ward',
    name: '极光净解盾',
    category: 'defense',
    cost: 55,
    target: 'ally_team',
    icon: '🛡️',
    short: '全队 8 秒弹反敌方下一张黑卡',
    desc: '为己方全队展开金色极光护盾，清除已有负面并直接弹反敌方下一张黑卡！',
    duration: 8,
  },
  {
    id: 'warm_beacon',
    name: '应急暖风站',
    category: 'defense',
    cost: 50,
    target: 'ally_team',
    icon: '🧣',
    short: '全队回体温 42 + 清油污',
    desc: '瞬间为己方全体恢复 42 点体温并清除 50% 沾油，专克寒流与浮油！',
  },
  {
    id: 'rescue_kit',
    name: '科考急救包',
    category: 'defense',
    cost: 60,
    target: 'self',
    icon: '➕',
    short: '被动护身：濒死免死回 50 体温',
    desc: '随身装备 1 次免死急救保护：当体温跌至 0 时自动复活并恢复 50 体温与 2 秒无敌。',
    passiveEquip: true,
  },
  {
    id: 'aurora_sanctuary',
    name: '圣域极光方舟',
    category: 'defense',
    cost: 90,
    target: 'ally_team',
    icon: '🏰',
    short: '王牌护盾：全队回75%血+4秒无敌+弹反2黑卡',
    desc: '【高价值王牌】展开金色极光圣域方舟：全队瞬间恢复 75% 体温、清零油污、获 4 秒绝对无敌，并可连续弹反敌方 2 张黑卡！',
    duration: 12,
  },

  // --- 3 Green / Scaling Passive & Magic Cards (对标忍3 聚灵 / 雷语 / 克隆) ---
  {
    id: 'krill_spirit',
    name: '聚灵冰核',
    category: 'passive',
    cost: 50,
    target: 'self',
    icon: '💎',
    short: '永久被动：每抓1鱼/破1靶永久+3%伤',
    desc: '整局持续生效的成长神卡！每次捕鱼、射爆靶标或救助同伴永久提升 3% 伤害（上限 +45%）。',
    passiveEquip: true,
  },
  {
    id: 'aurora_thunder',
    name: '极光雷语',
    category: 'passive',
    cost: 65,
    target: 'self',
    icon: '🌩️',
    short: '永久被动：每4秒自动落极光雷劈Boss',
    desc: '整局持续生效！Boss 战期间每 4 秒自动降下一道 210 伤追踪极光雷劈向 Boss。',
    passiveEquip: true,
  },
  {
    id: 'card_clone',
    name: '卡牌克隆',
    category: 'passive',
    cost: 40,
    target: 'self',
    icon: '🃏',
    short: '复制最后使用或手牌最强高阶卡',
    desc: '策略神卡！立刻复制手中费用最高的一张卡牌（或上一张用出的高阶卡），打出双破釜/双轨道炮！',
  },
  {
    id: 'golden_krill_storm',
    name: '黄金磷虾风暴',
    category: 'passive',
    cost: 85,
    target: 'ally_team',
    icon: '👑',
    short: '王牌经济：全队12秒经济翻倍+送随机王牌卡',
    desc: '【高价值王牌】引发极地黄金磷虾雨！立刻返还 60 币并赠 1 张高阶卡，全队接下来 12 秒全部磷虾币收益 ×2.0！',
    duration: 12,
  },
];

export const CARD_BY_ID = Object.fromEntries(RACE_CARDS.map(c => [c.id, c]));

export const DECK_SIZE = 6;

// 4 curated one-click preset decks for quick start (including new High-Value Epic Aces!)
export const RACE_DECK_PRESETS = [
  {
    id: 'epic_aces',
    name: '终极王牌流',
    desc: '聚灵滚雪球 + 黄金磷虾风暴爆经济，砸出轨道冰炮/帝企鹅军团/圣域方舟碾压全场',
    cards: ['orbital_ice_cannon', 'emperor_stampede', 'absolute_zero', 'aurora_sanctuary', 'golden_krill_storm', 'card_clone'],
  },
  {
    id: 'burst',
    name: '极速核爆流',
    desc: '堆满成长、充能与轨道冰炮/破釜沉舟，Boss 虚弱期瞬间融化血条',
    cards: ['desperate_fury', 'orbital_ice_cannon', 'krill_flask', 'krill_spirit', 'aurora_thunder', 'card_clone'],
  },
  {
    id: 'curse',
    name: '黑卡心理战',
    desc: '绝对零度时停 + 陨石天灾 + 群体封印连环折磨敌方，配圣域方舟完美反制',
    cards: ['absolute_zero', 'blacktide_meteor', 'group_seal', 'polar_chill', 'energy_siphon', 'aurora_sanctuary'],
  },
  {
    id: 'balanced',
    name: '稳健全能流',
    desc: '攻防经济均衡，自带圣域方舟与帝企鹅军团冲锋，新手高手通吃',
    cards: ['emperor_stampede', 'ocean_horn', 'group_seal', 'aurora_sanctuary', 'warm_beacon', 'rescue_kit'],
  },
];

export function validateDeck(ids) {
  const unique = [];
  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (typeof id === 'string' && Object.hasOwn(CARD_BY_ID, id) && !unique.includes(id)) unique.push(id);
      if (unique.length >= DECK_SIZE) break;
    }
  }
  for (const fallback of RACE_DECK_PRESETS[2].cards) {
    if (unique.length >= DECK_SIZE) break;
    if (!unique.includes(fallback)) unique.push(fallback);
  }
  return unique;
}

export function cardCostFor(cardId, player) {
  const card = CARD_BY_ID[cardId];
  if (!card) return 999;
  const discount = player?.hero?.stats?.shopDiscount ?? 1;
  return Math.max(20, Math.round(card.cost * discount));
}

// Refresh 3 shop slots from player's 6-card deck (avoiding already-maxed passives where possible)
export function rollShopSlots(deck, player, rng) {
  const pool = deck.filter(id => {
    const c = CARD_BY_ID[id];
    if (!c) return false;
    if (id === 'krill_spirit' && player.passives.krillSpirit) return false;
    if (id === 'aurora_thunder' && player.passives.auroraThunder) return false;
    if (id === 'rescue_kit' && player.passives.rescueKit) return false;
    return true;
  });
  const src = pool.length >= 3 ? pool : deck;
  const picked = [];
  let guard = 0;
  while (picked.length < 3 && guard++ < 24) {
    const id = src[Math.floor(rng() * src.length)];
    if (!picked.includes(id) || src.length < 3) picked.push(id);
  }
  return picked;
}
