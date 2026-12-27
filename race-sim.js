// 3v3 Polar Boss Race Simulation Engine + Tactical AI (Blue Ally Team vs Red Rival Team).
// Pure headless JavaScript (zero DOM / zero Three.js), deterministic & server-ready for future WebSocket sync.
// Upgraded for exhilarating 7-10 min match pacing:
//   - Rich 0-1800m 4-segment front-half: Auto High-Speed Jump Ramps + Aerial Krill Arcs, Forking Islands,
//     Blue-Ice Cave Falling Icicles, Pulling Plastic Vortices (Gold Center Crates), Moving Stepping Floes,
//     Fleeing King Krill Snipe Targets, Chain-Explosive Red Oil Barrels (clears oil!), Sweeping Steam Jets,
//     Rolling Avalanche Snowballs, 4 Global Contested Team Airdrop Beacons, Graze Rewards (+15 coins +8% Ult),
//     and 1650-1800m Early Boss Remote Telegraphing!
//   - Full 22-card tactical deck (including 6 High-Value Epic Ace Cards: Orbital Ice Cannon, Emperor Stampede,
//     Absolute Zero, Blacktide Meteor, Aurora Sanctuary, Golden Krill Storm) with multi-charge counter wards!

import { RACE_PENGUINS, PENGUIN_BY_ID, RACE_GEARS, GEAR_BY_ID, RACE_BOSSES, BOSS_BY_ID, pickBossForMap } from './race-roster.js?v=4.0.0-release';
import { CARD_BY_ID, RACE_DECK_PRESETS, validateDeck, cardCostFor, rollShopSlots } from './race-cards.js?v=4.0.0-release2';
import { createRaceMap, createTutorialMap, RACE_MAPS, BOSS_ARENA_START } from './race-map.js?v=4.0.0-release';
import { createTutorialSession } from './race-tutorial.js?v=4.0.0-release';

function makeRng(seed) {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const AI_NAMES_BLUE = ['冰湾领航·阿蓝', '寒潮猎手·雪刃'];
const AI_NAMES_RED = ['红潮先锋·炽羽', '极夜破盾·霜牙', '深海策士·暗流'];
const HIGH_TIER_CARDS = ['orbital_ice_cannon', 'emperor_stampede', 'absolute_zero', 'blacktide_meteor', 'aurora_sanctuary', 'golden_krill_storm', 'ocean_horn', 'group_seal'];

// 5-Tier Transparent Skill-Based AI Levels (pure intelligence & execution pacing, zero stat cheating!)
export const raceMaxWarmth = hero => Math.round(hero.stats.maxHp * 1.65);

export const AI_TIERS = [
  { id: 'lv1', name: 'Lv.1 萌新', en: 'Lv.1 Novice',  badge: '轻松逛街', paceZ: .66, fireMin: .28, fireSpan: .18, shopCd: 5.5, cardCd: 6.2, fishSeek: false, smartDodge: false, smartTiming: false, slideRate: .35, steerGain: .48, grazeSeek: false },
  { id: 'lv2', name: 'Lv.2 常规', en: 'Lv.2 Regular', badge: '标准配合', paceZ: .88, fireMin: .11, fireSpan: .10, shopCd: 3.3, cardCd: 3.8, fishSeek: true,  smartDodge: false, smartTiming: false, slideRate: .78, steerGain: .66, grazeSeek: false },
  { id: 'lv3', name: 'Lv.3 进阶', en: 'Lv.3 Adept',   badge: '默契可靠', paceZ: .96, fireMin: .04, fireSpan: .06, shopCd: 2.3, cardCd: 2.6, fishSeek: true,  smartDodge: true,  smartTiming: true,  slideRate: .94, steerGain: .82, grazeSeek: false },
  { id: 'lv4', name: 'Lv.4 精英', en: 'Lv.4 Elite',   badge: '强力大腿', paceZ: 1.0, fireMin: .01, fireSpan: .02, shopCd: 1.6, cardCd: 1.9, fishSeek: true,  smartDodge: true,  smartTiming: true,  slideRate: 1.0, steerGain: .96, grazeSeek: false },
  { id: 'lv5', name: 'Lv.5 战神', en: 'Lv.5 Ace',     badge: '极地巅峰', paceZ: 1.0, fireMin: 0,   fireSpan: 0,   shopCd: 1.1, cardCd: 1.3, fishSeek: true,  smartDodge: true,  smartTiming: true,  slideRate: 1.0, steerGain: 1.12, grazeSeek: true },
];
export const AI_TIER_BY_ID = Object.fromEntries(AI_TIERS.map(t => [t.id, t]));

function pickUniqueHeroes(excludeId, count, rng) {
  const pool = RACE_PENGUINS.map(p => p.id).filter(id => id !== excludeId);
  const picked = [];
  while (picked.length < count && pool.length) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

function createMember({ id, teamId, slot, name, isHuman, speciesId, gearId, deck, startX, aiLevel = 'lv3', rng }) {
  const hero = PENGUIN_BY_ID[speciesId] || RACE_PENGUINS[0];
  const gear = GEAR_BY_ID[gearId] || RACE_GEARS[0];
  const validDeck = validateDeck(deck);
  const tier = AI_TIER_BY_ID[aiLevel] || AI_TIER_BY_ID.lv3;
  const m = {
    id, teamId, slot, name, isHuman, aiLevel: tier.id, aiTier: tier,
    species: hero.id, hero,
    gearId: gear.id, gear,
    deck: validDeck,
    x: startX, y: 0, z: 4, vx: 0, vy: 0, vz: 0, heading: 0, speed: 0,
    airborne: false, lastRampAt: -10,
    terrain: 'ice', sliding: false, slideLocked: false, moving: false,
    hp: raceMaxWarmth(hero), maxHp: raceMaxWarmth(hero),
    energy: 100,
    oil: 0,
    ultCharge: 22,
    ultActive: 0, ultTick: 0,
    gearCd: 3.5, gearActive: 0, gearTick: 0,
    fireCd: 0,
    comboStreak: 0,
    boostUntil: 0, boostSpeed: 0,
    invulnUntil: 0,
    snagUntil: 0,
    oilBuffUntil: 0,
    furyUntil: 0,
    rapidUntil: 0,
    stampedeUntil: 0, // Emperor Stampede epic buff (+35% fire rate, speed boost & smash obstacles!)
    freezeUntil: 0,   // Enemy Absolute Zero epic black card (-70% speed)
    grazeCd: 0,
    dead: false,
    coins: 55,
    totalCoins: 55,
    hand: [],
    shop: [],
    lastCastCard: null,
    passives: { krillSpirit: false, krillStacks: 0, auroraThunder: false, thunderCd: 4, rescueKit: false },
    stats: { bossDamage: 0, targetsBroken: 0, fishesCaught: 0, rescues: 0, cardsUsed: 0, cursesLanded: 0, counters: 0, grazes: 0, airdrops: 0 },
    aiRole: slot === 0 ? 'runner' : (slot === 1 ? 'support' : 'dps'),
    aiLaneBias: (slot - 1) * 3.4,
    aiShopCd: 2.5 + slot * 1.1,
    aiCardCd: 4.5 + slot * 1.4,
    aiFireJitter: 0,
    inBossArena: false,
    bossCatchup: false,
    nearRescueId: null,
    damageFlash: 0,
    lastHitAt: -10,
  };
  m.shop = rollShopSlots(m.deck, m, rng);
  return m;
}

function createTeam(teamId, label, bossDef, members, bossStart = BOSS_ARENA_START) {
  return {
    id: teamId,
    label,
    members,
    collapseZ: -18,
    leadZ: 4,
    inBoss: false,
    bossEnteredAt: null,
    boss: {
      def: bossDef,
      id: bossDef.id,
      hp: bossDef.maxHp,
      maxHp: bossDef.maxHp,
      shield: 0,
      maxShield: 0,
      phase: 1,
      transitioning: false,
      transitionTimer: 0,
      weakTimer: 0,
      z: bossStart + 22,
      x: 0,
      targetX: 0,
      attackCd: 2.8,
      patternIndex: 0,
      hitFlash: 0,
      vulnStacks: 0,
      resonanceUntil: 0,
      enragedUntil: 0,
      purified: false,
      purifyAnim: 0,
    },
    // Team-wide active statuses (Ninja3 + Epic Ace card combat!)
    sealUntil: 0,
    chillUntil: 0,
    touristCurseUntil: 0,
    wardUntil: 0,
    wardCharges: 0,        // Aurora Ward grants 1 charge; Aurora Sanctuary grants 2 charges!
    goldStormUntil: 0,     // Golden Krill Storm (x2.0 all krill coin income for 12s!)
    meteorCurseUntil: 0,   // Enemy Blacktide Meteor shower (8s periodic meteors + coin theft!)
    meteorTick: 0,
    meteorCasterId: null,
    loneBonus: 0,
    earlyBossCd: 2.2,      // 1650-1800m early Boss remote strike telegraph timer
    // Per-team world states (isolated parallel tracks!)
    brokenTargets: new Set(),
    caughtFishes: new Set(),
    rescuedIds: new Set(),
    passedCheckpoints: new Set(),
    airPickedIds: new Set(),
    brokenMovingIds: new Set(),
    movingTargetHp: new Map(),
    explodedBarrelIds: new Set(),
    clearedOilIds: new Set(),
    hazardCyclesHit: new Map(),
    projectiles: [],
    hazards: [],
    vfx: [],
    nextProjId: 1,
    nextHazardId: 1,
  };
}

export function createRaceMatch({
  species = 'gentoo',
  gear = 'homing_shards',
  deck = RACE_DECK_PRESETS[0].cards,
  bossId = null,
  mapId = 'blacktide_rift',
  allyAiLevel = 'lv3',
  enemyAiLevel = 'lv2',
  seed = null,
  playerName = '你',
  tutorial = false,
  players = null,
} = {}) {
  if (!Object.hasOwn(PENGUIN_BY_ID, species)) species = 'gentoo';
  if (!Object.hasOwn(GEAR_BY_ID, gear)) gear = 'homing_shards';
  if (!RACE_MAPS.some(m => m.id === mapId) && mapId !== 'random') mapId = 'blacktide_rift';
  if (bossId && !Object.hasOwn(BOSS_BY_ID, bossId)) bossId = null;
  const finalSeed = seed ?? ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
  const rng = makeRng(finalSeed);
  const chosenMapId = mapId === 'random' ? RACE_MAPS[Math.floor(rng() * RACE_MAPS.length)].id : mapId;
  const baseBoss = (bossId && BOSS_BY_ID[bossId]) ? BOSS_BY_ID[bossId] : (tutorial ? BOSS_BY_ID.oil_leopard : pickBossForMap(chosenMapId, rng));
  const bossDef = tutorial
    ? { ...baseBoss, name: `${baseBoss.name} · 特训投影`, maxHp: 2800, phaseThresholds: [.58, -1], transitionShield: 460, transitionDuration: 11, weakDuration: 8, weakMultiplier: 2.35 }
    : baseBoss;
  const map = tutorial ? createTutorialMap(finalSeed) : createRaceMap(finalSeed, chosenMapId);
  const bossStart = map.bossStart || BOSS_ARENA_START;

  const allySpecs = pickUniqueHeroes(species, 2, rng);
  const enemySpecs = pickUniqueHeroes(null, 3, rng);
  const pickGear = () => RACE_GEARS[Math.floor(rng() * RACE_GEARS.length)].id;
  const pickPreset = idx => RACE_DECK_PRESETS[idx % RACE_DECK_PRESETS.length].cards;

  // Fair balanced decks for BOTH teams: Blue AI allies now bring Epic Aces + Curse Warfare to truly back up the human player!
  const blueMembers = [
    createMember({ id: 'blue-0', teamId: 'blue', slot: 0, name: playerName, isHuman: true, speciesId: species, gearId: gear, deck, startX: 0, aiLevel: allyAiLevel, rng }),
    createMember({ id: 'blue-1', teamId: 'blue', slot: 1, name: AI_NAMES_BLUE[0], isHuman: false, speciesId: allySpecs[0], gearId: pickGear(), deck: pickPreset(0), startX: -3.6, aiLevel: tutorial ? 'lv4' : allyAiLevel, rng }),
    createMember({ id: 'blue-2', teamId: 'blue', slot: 2, name: AI_NAMES_BLUE[1], isHuman: false, speciesId: allySpecs[1], gearId: pickGear(), deck: pickPreset(2), startX: 3.6, aiLevel: tutorial ? 'lv4' : allyAiLevel, rng }),
  ];
  if (tutorial) {
    // Clean solo track for Stages 1-3; both AI allies warp in dramatically upon crossing the 240m Boss Gate in Stage 4!
    blueMembers[0].coins = 110;
    blueMembers[0].totalCoins = 110;
    blueMembers[1].tutStandby = true;
    blueMembers[2].tutStandby = true;
  }
  const redMembers = [
    createMember({ id: 'red-0', teamId: 'red', slot: 0, name: AI_NAMES_RED[0], isHuman: false, speciesId: enemySpecs[0], gearId: pickGear(), deck: pickPreset(0), startX: 0, aiLevel: enemyAiLevel, rng }),
    createMember({ id: 'red-1', teamId: 'red', slot: 1, name: AI_NAMES_RED[1], isHuman: false, speciesId: enemySpecs[1], gearId: pickGear(), deck: pickPreset(1), startX: -3.6, aiLevel: enemyAiLevel, rng }),
    createMember({ id: 'red-2', teamId: 'red', slot: 2, name: AI_NAMES_RED[2], isHuman: false, speciesId: enemySpecs[2], gearId: pickGear(), deck: pickPreset(2), startX: 3.6, aiLevel: enemyAiLevel, rng }),
  ];

  // In a shared room, build every occupied slot with its own stats, gear,
  // deck and shop. A lost connection hands only that slot over to the AI.
  if (Array.isArray(players) && !tutorial) {
    blueMembers[0].isHuman = false;
    for (const p of players.slice(0, 6)) {
      if (!p || !['blue', 'red'].includes(p.teamId) || ![0, 1, 2].includes(p.slotIndex)) continue;
      const side = p.teamId === 'blue' ? blueMembers : redMembers;
      const bot = side[p.slotIndex];
      side[p.slotIndex] = createMember({
        id: bot.id, teamId: p.teamId, slot: p.slotIndex, name: String(p.name || 'Player').slice(0,18),
        isHuman: true, speciesId: Object.hasOwn(PENGUIN_BY_ID,p.species) ? p.species : 'gentoo',
        gearId: Object.hasOwn(GEAR_BY_ID,p.gear) ? p.gear : 'homing_shards',
        deck: p.deck, startX: bot.x, aiLevel: bot.aiLevel, rng,
      });
    }
  }
  const teams = {
    blue: createTeam('blue', '蓝队 · 守护者', bossDef, blueMembers, bossStart),
    red: createTeam('red', '红队 · 破浪者', bossDef, redMembers, bossStart),
  };
  if (tutorial) teams.blue.collapseZ = -80;

  return {
    seed: finalSeed,
    rng,
    map,
    bossDef,
    isTutorial: !!tutorial,
    tutorial: tutorial ? createTutorialSession() : null,
    allyAiLevel: (AI_TIER_BY_ID[allyAiLevel] || AI_TIER_BY_ID.lv3).id,
    enemyAiLevel: (AI_TIER_BY_ID[enemyAiLevel] || AI_TIER_BY_ID.lv2).id,
    teams,
    claimedAirdrops: new Set(), // Shared 4 contested race supply beacons (first team wins!)
    time: 0,
    countdown: tutorial ? 1.1 : 3.0,
    status: 'countdown',
    winner: null,
    finishReason: '',
    tacticSignal: { kind: null, until: 0 },
    feed: [],
    events: [],
    floats: [],
    maxDuration: tutorial ? 240 : 660,
  };
}

export function createRaceTutorialMatch(opts = {}) {
  return createRaceMatch({ ...opts, tutorial: true });
}

function pushFeed(sim, text, tone='info', event='', teamId=null, actor=null, value=null) {
  sim.feed.unshift({time:sim.time,text,tone,event,teamId,actor,value});
  if (sim.feed.length > 8) sim.feed.pop();
}

function pushEvent(sim, type, payload = {}) {
  sim.events.push({ type, time: sim.time, ...payload });
}

function pushFloat(sim, teamId, x, y, z, text, color = '#fff6c4', big = false) {
  sim.floats.push({ teamId, x, y, z, text, color, big, age: 0, life: big ? 1.2 : .88 });
  if (sim.floats.length > 48) sim.floats.shift();
}

function enemyOf(sim, teamId) {
  return teamId === 'blue' ? sim.teams.red : sim.teams.blue;
}

function addCoins(m, amount, sim = null) {
  const team = sim ? sim.teams[m.teamId] : null;
  const stormMult = (team && sim && sim.time < team.goldStormUntil) ? 2.0 : 1.0;
  const mult = (m.hero.stats.coinBonus || 1) * stormMult;
  const gain = Math.round(amount * mult);
  m.coins += gain;
  m.totalCoins += gain;
  return gain;
}

function grantRandomCard(sim, m, preferHigh = false) {
  if (m.hand.length >= 3) {
    addCoins(m, preferHigh ? 50 : 35, sim);
    return null;
  }
  let pool = m.deck;
  if (preferHigh) {
    const highInDeck = m.deck.filter(id => (CARD_BY_ID[id]?.cost || 0) >= 75);
    pool = highInDeck.length ? highInDeck : HIGH_TIER_CARDS;
  }
  const id = pool[Math.floor(sim.rng() * pool.length)];
  m.hand.push(id);
  return id;
}

function awardGraze(sim, team, m, tag = '极限擦弹') {
  if (m.dead || m.grazeCd > 0) return false;
  m.grazeCd = 1.45;
  m.stats.grazes++;
  const baseCoins = m.species === 'chinstrap' ? 24 : 15;
  const gain = addCoins(m, baseCoins, sim);
  m.ultCharge = Math.min(100, m.ultCharge + (m.species === 'chinstrap' ? 12 : 8));
  m.energy = Math.min(100, m.energy + (m.species === 'chinstrap' ? 24 : 12));
  pushFloat(sim, team.id, m.x, m.y + 2.1, m.z, `⚡ ${tag} +${gain}币 +8%大招`, '#7dffe4', m.isHuman);
  if (m.isHuman) pushEvent(sim, 'graze', { memberId: m.id, coins: gain });
  return true;
}

function claimAirdrop(sim, team, member, ap) {
  if (sim.claimedAirdrops.has(ap.id)) return false;
  sim.claimedAirdrops.add(ap.id);
  member.stats.airdrops++;
  for (const a of team.members) {
    if (a.dead) continue;
    addCoins(a, ap.teamCoins, sim);
    a.ultCharge = Math.min(100, a.ultCharge + 14);
  }
  const gotCard = grantRandomCard(sim, member, true);
  team.vfx.push({ kind: 'airdrop_claim', x: ap.x, z: ap.z, age: 0, life: 1.5, color: team.id === 'blue' ? '#5ef6ff' : '#ff6678' });
  pushFloat(sim, team.id, ap.x, 3.0, ap.z, `抢占空投！全队+${ap.teamCoins}币${gotCard ? '+王牌卡' : ''}`, '#ffe866', true);
  pushFeed(sim, `📦 ${team.label}（${member.name}）率先夺下【${ap.name}】！全队获 +${ap.teamCoins} 磷虾币与高阶卡！`, team.id === 'blue' ? 'ally' : 'enemy', 'drop',team.id,member.name,ap.teamCoins);
  pushEvent(sim, 'airdrop', { teamId: team.id, memberId: member.id, id: ap.id });
  return true;
}

function explodeBarrel(sim, team, member, eb, shotByPlayer = true) {
  if (team.explodedBarrelIds.has(eb.id)) return false;
  team.explodedBarrelIds.add(eb.id);
  const pos = sim.map.barrelPos(eb, sim.time);
  let clearedOil = 0;
  for (const o of sim.map.oilPools) {
    if (team.clearedOilIds.has(o.id)) continue;
    if (Math.hypot(o.x - pos.x, o.z - pos.z) <= eb.blastRadius + Math.max(o.rx, o.rz) * .65) {
      team.clearedOilIds.add(o.id);
      clearedOil++;
    }
  }
  team.vfx.push({ kind: 'barrel_blast', x: pos.x, z: pos.z, age: 0, life: 1.15, color: '#ff6e2c' });
  if (shotByPlayer) {
    const gain = addCoins(member, eb.coins + clearedOil * 12, sim);
    member.stats.targetsBroken++;
    member.ultCharge = Math.min(100, member.ultCharge + 6);
    if (eb.givesCard) grantRandomCard(sim, member, false);
    if (member.passives.krillSpirit) member.passives.krillStacks = Math.min(15, member.passives.krillStacks + 1);
    pushFloat(sim, team.id, pos.x, 2.2, pos.z, clearedOil > 0 ? `💥 连锁清油 +${gain}币！` : `💥 引爆油桶 +${gain}币`, '#ffb048', true);
    if (clearedOil > 0) pushFeed(sim, `💥 ${member.name} 远射引爆红油桶，连锁清除了 ${clearedOil} 片海面油污！`, 'ally', 'clean',team.id,member.name,clearedOil);
  }
  if (team.id === 'blue') pushEvent(sim, 'barrel_blast', { x: pos.x, z: pos.z, clearedOil });
  return true;
}

function hitMovingTarget(sim, team, member, mt, dmg) {
  if (team.brokenMovingIds.has(mt.id)) return false;
  const rem = (team.movingTargetHp.has(mt.id) ? team.movingTargetHp.get(mt.id) : mt.hp) - dmg;
  const pos = sim.map.movingTargetPos(mt, sim.time);
  if (rem > 0) {
    team.movingTargetHp.set(mt.id, rem);
    team.vfx.push({ kind: 'hit', x: pos.x, z: pos.z, age: 0, life: .32, color: '#ffe468' });
    return false;
  }
  team.brokenMovingIds.add(mt.id);
  member.stats.targetsBroken++;
  const gain = addCoins(member, mt.coins, sim);
  member.ultCharge = Math.min(100, member.ultCharge + 10);
  if (member.passives.krillSpirit) member.passives.krillStacks = Math.min(15, member.passives.krillStacks + 2);
  if (mt.givesCard) grantRandomCard(sim, member, true);
  team.vfx.push({ kind: 'pop', x: pos.x, z: pos.z, age: 0, life: .75, color: '#ffe458' });
  pushFloat(sim, team.id, pos.x, 2.3, pos.z, `🦐 狙杀磷虾王 +${gain}币${mt.givesCard ? '+卡！' : '！'}`, '#ffe864', true);
  pushFeed(sim, `🎯 ${member.name} 精准狙杀【逃逸黄金磷虾王】斩获 +${gain} 磷虾币！`, 'ally', 'krill',team.id,member.name,gain);
  return true;
}

// --- Public Player Actions (also called identically by AI & future WebSocket commands) ---

export function sendTacticSignal(sim, kind, teamId = 'blue') {
  if (sim.status !== 'playing' || !['burst','curse','safe'].includes(kind)) return;
  sim[teamId === 'red' ? 'redSignal' : 'tacticSignal'] = { kind, until: sim.time + 12 };
  const labels = {
    burst: '📢 指令【集火爆发】：AI 队友将配合倾泻大招与王牌爆发卡！',
    curse: '📢 指令【黑卡压制】：AI 队友将优先购买并轰炸敌方干扰黑卡！',
    safe: '📢 指令【稳健保命】：AI 队友将优先回暖、开方舟盾并保守走位！',
  };
  pushFeed(sim, labels[kind] || '📢 战术指令已发送', 'ally', 'tactic',teamId,null,kind);
  pushEvent(sim, 'signal', { kind, teamId });
}

export function buyShopCard(sim, member, slotIndex) {
  if (sim.status !== 'playing' || member.dead) return false;
  const cardId = member.shop[slotIndex];
  if (!cardId) return false;
  const card = CARD_BY_ID[cardId];
  const cost = cardCostFor(cardId, member);
  if (member.coins < cost) return false;
  if (!card.passiveEquip && member.hand.length >= 3) return false;

  member.coins -= cost;
  if (card.passiveEquip) {
    if (cardId === 'krill_spirit') member.passives.krillSpirit = true;
    else if (cardId === 'aurora_thunder') { member.passives.auroraThunder = true; member.passives.thunderCd = 2.0; }
    else if (cardId === 'rescue_kit') member.passives.rescueKit = true;
    member.stats.cardsUsed++;
    {
      pushFeed(sim, `💎 ${member.name} 激活被动【${card.name}】！`, 'ally', 'passive',member.teamId,member.name,cardId);
      pushEvent(sim, 'card_buy', { memberId: member.id, cardId, passive: true });
    }
  } else {
    member.hand.push(cardId);
    if (member.isHuman) pushEvent(sim, 'card_buy', { memberId: member.id, cardId });
  }
  const nextSlots = rollShopSlots(member.deck, member, sim.rng);
  member.shop[slotIndex] = nextSlots[slotIndex % nextSlots.length];
  if (sim.isTutorial && member.isHuman) sim.tutorial?.noteAction('buy');
  return true;
}

export function castHandCard(sim, member, handIndex) {
  if (sim.status !== 'playing' || member.dead) return false;
  const cardId = member.hand[handIndex];
  if (!cardId) return false;
  const card = CARD_BY_ID[cardId];
  const team = sim.teams[member.teamId];
  const enemy = enemyOf(sim, member.teamId);

  member.hand.splice(handIndex, 1);
  member.stats.cardsUsed++;
  if (sim.isTutorial && member.isHuman) sim.tutorial?.noteAction('cast');
  if (cardId !== 'card_clone') member.lastCastCard = cardId;

  // Handle enemy black cards with multi-charge Aurora Ward / Sanctuary counter check!
  if (card.category === 'curse') {
    if (sim.time < enemy.wardUntil && enemy.wardCharges > 0) {
      enemy.wardCharges = Math.max(0, enemy.wardCharges - 1);
      if (enemy.wardCharges <= 0) enemy.wardUntil = 0;
      const warder = enemy.members.find(m => !m.dead);
      if (warder) warder.stats.counters++;
      pushFeed(sim, `🛡️ ${enemy.label}【极光护盾】弹反了 ${member.name} 的【${card.name}】！（余 ${enemy.wardCharges} 层）`, member.teamId === 'blue' ? 'enemy' : 'ally', 'counter',enemy.id,member.name,cardId);
      pushEvent(sim, 'card_counter', { by: enemy.id, blocked: cardId });
      return true;
    }
    member.stats.cursesLanded++;
    let cometCol = '#c46bff';
    if (cardId === 'group_seal') {
      enemy.sealUntil = Math.max(enemy.sealUntil, sim.time + card.duration);
    } else if (cardId === 'polar_chill') {
      enemy.chillUntil = Math.max(enemy.chillUntil, sim.time + card.duration);
    } else if (cardId === 'boss_surge') {
      enemy.boss.shield += 1800;
      enemy.boss.maxShield = Math.max(enemy.boss.maxShield, enemy.boss.shield);
      enemy.boss.enragedUntil = Math.max(enemy.boss.enragedUntil, sim.time + 10);
    } else if (cardId === 'tourist_block') {
      enemy.touristCurseUntil = Math.max(enemy.touristCurseUntil, sim.time + card.duration);
    } else if (cardId === 'dark_slick') {
      const alive = enemy.members.filter(m => !m.dead).sort((a, b) => b.z - a.z);
      if (alive[0]) {
        const target = alive[0];
        if (target.hero.stats.oilResist > 0) target.oil = clamp(target.oil + 45, 0, 100);
        else target.oilBuffUntil = sim.time + 3.0;
      }
    } else if (cardId === 'energy_siphon') {
      for (const em of enemy.members) if (!em.dead) em.ultCharge = Math.max(0, em.ultCharge - 35);
      member.ultCharge = Math.min(100, member.ultCharge + 20);
    } else if (cardId === 'absolute_zero') {
      cometCol = '#66f2ff';
      enemy.sealUntil = Math.max(enemy.sealUntil, sim.time + card.duration);
      for (const em of enemy.members) if (!em.dead) em.freezeUntil = Math.max(em.freezeUntil, sim.time + card.duration);
      enemy.boss.enragedUntil = Math.max(enemy.boss.enragedUntil, sim.time + 8.5);
    } else if (cardId === 'blacktide_meteor') {
      cometCol = '#a63cff';
      enemy.meteorCurseUntil = Math.max(enemy.meteorCurseUntil, sim.time + card.duration);
      enemy.meteorTick = 0.25;
      enemy.meteorCasterId = member.id;
    }
    pushFeed(sim, `${card.icon} ${member.name} 释放${card.cost >= 85 ? '王牌黑卡' : '黑卡'}【${card.name}】砸向${enemy.label}！`, member.teamId === 'blue' ? 'ally' : 'enemy', 'curse',member.teamId,member.name,cardId);
    team.vfx.push({ kind: 'curse_cast', cardId, memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.25, color: cometCol });
    pushEvent(sim, 'card_cast', { teamId: member.teamId, memberId: member.id, cardId, category: 'curse' });
    return true;
  }

  // Ally / Self / Boss Cards (including 4 new Epic Aces!)
  if (cardId === 'desperate_fury') {
    member.hp = Math.max(12, member.hp * .60);
    member.furyUntil = Math.max(member.furyUntil, sim.time + card.duration);
    team.vfx.push({ kind: 'fury', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.3, color: '#ff5c38' });
  } else if (cardId === 'krill_flask') {
    member.ultCharge = Math.min(100, member.ultCharge + 65);
    team.vfx.push({ kind: 'energy_surge', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.0, color: '#ffe048' });
  } else if (cardId === 'ocean_horn') {
    if (member.inBossArena && !team.boss.purified) {
      applyBossDamage(sim, team, member, 1350, 1.8, '海洋号角', '#56f0d8');
      team.vfx.push({ kind: 'orca_horn', memberId: member.id, x: team.boss.x, z: team.boss.z, age: 0, life: 1.8, color: '#64f4dc' });
    } else {
      for (const a of team.members) if (!a.dead) { a.boostUntil = Math.max(a.boostUntil, sim.time + 4.5); a.boostSpeed = 4.2; addCoins(a, 25, sim); }
      team.vfx.push({ kind: 'orca_horn', memberId: member.id, x: member.x, z: member.z + 12, age: 0, life: 1.5, color: '#64f4dc' });
    }
  } else if (cardId === 'rapid_reload') {
    member.gearCd = 0;
    member.rapidUntil = Math.max(member.rapidUntil, sim.time + card.duration);
    team.vfx.push({ kind: 'rapid_gear', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.0, color: '#ff9640' });
  } else if (cardId === 'orbital_ice_cannon') {
    if (member.inBossArena && !team.boss.purified) {
      // First smash up to 2200 shield directly, then drop 2400 orbital laser damage!
      if (team.boss.shield > 0) {
        team.boss.shield = Math.max(0, team.boss.shield - 2200);
        if (team.boss.shield <= 0) {
          team.boss.transitioning = false;
          team.boss.transitionTimer = 0;
          team.boss.weakTimer = Math.max(team.boss.weakTimer, team.boss.def.weakDuration);
          pushFeed(sim, `💥 ${member.name} 的【极地轨道冰炮】直接粉碎 Boss 护盾！进入虚弱爆发期！`, team.id === 'blue' ? 'ally' : 'enemy', 'break',team.id,member.name);
          pushEvent(sim, 'boss_weak', { teamId: team.id });
        }
      }
      applyBossDamage(sim, team, member, 2400, 1.6, '轨道冰炮', '#62f6ff');
      team.vfx.push({ kind: 'orbital_cannon', memberId: member.id, x: team.boss.x, z: team.boss.z, age: 0, life: 2.1, color: '#64f6ff' });
    } else {
      // In front-half race: vaporize all targets, king krill & barrels 45m ahead + huge team surge!
      damageNearbyTargets(sim, team, member, member.x, member.z + 22, 26, 999);
      for (const mt of sim.map.movingTargets) {
        if (!team.brokenMovingIds.has(mt.id) && mt.z > member.z - 2 && mt.z < member.z + 48) hitMovingTarget(sim, team, member, mt, 999);
      }
      for (const eb of sim.map.explosiveBarrels) {
        if (!team.explodedBarrelIds.has(eb.id) && eb.z > member.z - 2 && eb.z < member.z + 48) explodeBarrel(sim, team, member, eb, true);
      }
      for (const a of team.members) if (!a.dead) { a.boostUntil = Math.max(a.boostUntil, sim.time + 3.8); a.boostSpeed = Math.max(a.boostSpeed, 4.8); }
      team.vfx.push({ kind: 'orbital_cannon', memberId: member.id, x: member.x, z: member.z + 18, age: 0, life: 1.9, color: '#64f6ff' });
    }
    pushEvent(sim, 'epic_ace', { teamId: member.teamId, cardId });
  } else if (cardId === 'emperor_stampede') {
    for (const a of team.members) {
      if (a.dead) continue;
      a.stampedeUntil = Math.max(a.stampedeUntil, sim.time + card.duration);
      a.boostUntil = Math.max(a.boostUntil, sim.time + 4.2);
      a.boostSpeed = Math.max(a.boostSpeed, 3.6);
      a.snagUntil = 0;
    }
    if (member.inBossArena && !team.boss.purified) {
      applyBossDamage(sim, team, member, 2100, 1.5, '帝企鹅军团', '#ffe668');
      team.vfx.push({ kind: 'emperor_stampede', memberId: member.id, x: team.boss.x, z: team.boss.z, age: 0, life: 2.2, color: '#ffe668' });
    } else {
      team.vfx.push({ kind: 'emperor_stampede', memberId: member.id, x: member.x, z: member.z + 16, age: 0, life: 2.0, color: '#ffe668' });
    }
    pushEvent(sim, 'epic_ace', { teamId: member.teamId, cardId });
  } else if (cardId === 'aurora_ward') {
    team.wardUntil = Math.max(team.wardUntil, sim.time + card.duration);
    team.wardCharges = Math.max(team.wardCharges, 1);
    team.sealUntil = 0; team.chillUntil = 0; team.touristCurseUntil = 0;
    for (const a of team.members) a.freezeUntil = 0;
    team.vfx.push({ kind: 'ward', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.5, color: '#ffe574' });
  } else if (cardId === 'aurora_sanctuary') {
    team.wardUntil = Math.max(team.wardUntil, sim.time + card.duration);
    team.wardCharges = Math.max(team.wardCharges, 2);
    team.sealUntil = 0; team.chillUntil = 0; team.touristCurseUntil = 0; team.meteorCurseUntil = 0;
    for (const a of team.members) {
      if (a.dead) continue;
      a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * .75));
      a.energy = 100;
      a.oil = 0;
      a.freezeUntil = 0;
      a.snagUntil = 0;
      a.invulnUntil = Math.max(a.invulnUntil, sim.time + 4.0);
    }
    team.vfx.push({ kind: 'sanctuary_dome', memberId: member.id, x: member.x, z: member.z, age: 0, life: 2.4, color: '#ffe676' });
    pushEvent(sim, 'epic_ace', { teamId: member.teamId, cardId });
  } else if (cardId === 'warm_beacon') {
    for (const a of team.members) {
      if (a.dead) continue;
      a.hp = Math.min(a.maxHp, a.hp + 42);
      a.energy = Math.min(100, a.energy + 45);
      a.oil = Math.max(0, a.oil - 50);
    }
    team.vfx.push({ kind: 'warm', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.4, color: '#ffbe62' });
  } else if (cardId === 'golden_krill_storm') {
    team.goldStormUntil = Math.max(team.goldStormUntil, sim.time + card.duration);
    addCoins(member, 30, sim); // x2 during active storm = 60 instant rebate!
    grantRandomCard(sim, member, true);
    team.vfx.push({ kind: 'gold_storm', memberId: member.id, x: member.x, z: member.z, age: 0, life: 2.2, color: '#ffe048' });
    pushEvent(sim, 'epic_ace', { teamId: member.teamId, cardId });
  } else if (cardId === 'card_clone') {
    let cloneTarget = member.hand.slice().sort((a, b) => (CARD_BY_ID[b]?.cost || 0) - (CARD_BY_ID[a]?.cost || 0))[0] || member.lastCastCard || 'orbital_ice_cannon';
    if (member.hand.length < 3) member.hand.push(cloneTarget);
    team.vfx.push({ kind: 'clone_mirror', memberId: member.id, x: member.x, z: member.z, age: 0, life: 1.05, color: '#6effcf' });
    pushFeed(sim, `🃏 ${member.name} 克隆了【${CARD_BY_ID[cloneTarget]?.name}】！`, 'ally', 'clone',member.teamId,member.name,cloneTarget);
    pushEvent(sim, 'card_cast', { teamId: member.teamId, memberId: member.id, cardId, cloned: cloneTarget });
    return true;
  }

  if (member.isHuman || card.cost >= 80 || cardId === 'aurora_ward') {
    pushFeed(sim, `${card.icon} ${member.name} 释放${card.cost >= 85 ? '王牌卡' : ''}【${card.name}】！`, member.teamId === 'blue' ? 'ally' : 'enemy', 'cast',member.teamId,member.name,cardId);
  }
  pushEvent(sim, 'card_cast', { teamId: member.teamId, memberId: member.id, cardId, category: card.category });
  return true;
}

export function triggerUlt(sim, member) {
  if (sim.status !== 'playing' || member.dead) return false;
  const team = sim.teams[member.teamId];
  if (sim.time < team.sealUntil) {
    if (member.isHuman) pushEvent(sim, 'sealed', {});
    return false;
  }
  if (member.ultCharge < 100 || member.ultActive > 0) return false;

  const ult = member.hero.ult;
  member.ultCharge = 0;
  member.ultActive = ult.duration;
  member.ultTick = 0;
  if (sim.isTutorial && member.isHuman) sim.tutorial?.noteAction('ult');

  if (ult.id === 'torpedo' || ult.id === 'frost_aegis') {
    member.invulnUntil = Math.max(member.invulnUntil, sim.time + ult.duration);
    member.boostUntil = Math.max(member.boostUntil, sim.time + ult.duration);
    member.boostSpeed = ult.id === 'torpedo' ? 6.2 : 2.2;
  } else if (ult.id === 'treasure_vortex') {
    addCoins(member, 45, sim);
    grantRandomCard(sim, member, false);
  } else if (ult.id === 'resonance_field') {
    team.boss.resonanceUntil = Math.max(team.boss.resonanceUntil, sim.time + ult.duration);
  } else if (ult.id === 'hydro_cleanse') {
    let cleared = 0;
    for (const a of team.members) {
      if (a.oil > 5) { cleared++; a.oil = 0; }
    }
    const beforeH = team.hazards.length;
    team.hazards = team.hazards.filter(h => h.kind === 'lane');
    cleared += (beforeH - team.hazards.length);
    if (member.inBossArena) applyBossDamage(sim, team, member, 260 + cleared * 90, 1.6, '净海旋流', ult.color);
  }

  team.vfx.push({ kind: `ult_${ult.id}`, memberId: member.id, x: member.x, z: member.z, age: 0, life: ult.duration, color: ult.color });
  pushFeed(sim, `🌟 ${member.name} 释放大招【${ult.name}】！`, 'ally', 'ult',member.teamId,member.name,member.species);
  pushEvent(sim, 'ult', { teamId: member.teamId, memberId: member.id, ultId: ult.id });
  return true;
}

export function triggerGear(sim, member) {
  if (sim.status !== 'playing' || member.dead) return false;
  const team = sim.teams[member.teamId];
  if (sim.time < team.sealUntil) {
    if (member.isHuman) pushEvent(sim, 'sealed', {});
    return false;
  }
  if (member.gearCd > 0) return false;

  const gear = member.gear;
  member.gearCd = gear.cooldown;
  member.gearActive = gear.duration;
  member.gearTick = 0;
  if (sim.isTutorial && member.isHuman) sim.tutorial?.noteAction('gear');

  if (gear.invuln) member.invulnUntil = Math.max(member.invulnUntil, sim.time + gear.invuln);

  if (gear.id === 'homing_shards') {
    team.vfx.push({ kind: 'homing_burst', memberId: member.id, x: member.x, z: member.z, age: 0, life: .65, color: gear.color });
    for (let i = 0; i < 6; i++) {
      spawnProjectile(sim, team, member, {
        x: member.x + (i - 2.5) * .45, z: member.z + 1.0,
        vx: (i - 2.5) * 2.4, vz: 44,
        damage: gear.damage / 6, shieldBreak: gear.shieldBreak,
        homing: true, color: gear.color, radius: .42, kind: 'homing',
      });
    }
  } else if (gear.id === 'ice_hammer') {
    team.vfx.push({ kind: 'hammer', memberId: member.id, x: member.inBossArena ? team.boss.x : member.x, z: member.inBossArena ? team.boss.z : member.z + 12, age: 0, life: 1.05, color: gear.color });
    if (member.inBossArena) applyBossDamage(sim, team, member, gear.damage, gear.shieldBreak, '破冰重锤', gear.color);
    else damageNearbyTargets(sim, team, member, member.x, member.z + 10, 9, gear.damage);
  } else if (gear.id === 'hydro_beam') {
    team.vfx.push({ kind: 'hydro_beam', memberId: member.id, x: member.x, z: member.z, age: 0, life: gear.duration, color: gear.color });
  } else if (gear.id === 'orca_whistle') {
    team.vfx.push({ kind: 'orca_slam', memberId: member.id, x: member.inBossArena ? team.boss.x : member.x, z: member.inBossArena ? team.boss.z : member.z + 14, age: 0, life: 1.5, color: gear.color });
    if (member.inBossArena) applyBossDamage(sim, team, member, gear.damage, gear.shieldBreak, '虎鲸重砸', gear.color);
    else damageNearbyTargets(sim, team, member, member.x, member.z + 12, 11, gear.damage);
  }
  pushEvent(sim, 'gear', { teamId: member.teamId, memberId: member.id, gearId: gear.id });
  return true;
}

export function triggerRescue(sim, member) {
  if (sim.status !== 'playing' || member.dead) return false;
  const team = sim.teams[member.teamId];
  for (const r of sim.map.rescues) {
    if (team.rescuedIds.has(r.id)) continue;
    if (Math.hypot(member.x - r.x, member.z - r.z) <= 5.4) {
      team.rescuedIds.add(r.id);
      member.stats.rescues++;
      if (member.passives.krillSpirit) member.passives.krillStacks = Math.min(15, member.passives.krillStacks + 2);
      for (const a of team.members) {
        if (a.dead) continue;
        addCoins(a, r.teamCoins, sim);
        a.ultCharge = Math.min(100, a.ultCharge + 18);
      }
      if (r.givesCard) grantRandomCard(sim, member, true);
      pushFloat(sim, member.teamId, r.x, 2.2, r.z, `全队 +${r.teamCoins} 币 & 卡包！`, '#8effd2', true);
      pushFeed(sim, `🐧 ${member.name} 成功救助受困同伴！全队获 +${r.teamCoins} 磷虾币！`, 'ally', 'rescue',member.teamId,member.name,r.teamCoins);
      pushEvent(sim, 'rescue', { teamId: member.teamId, memberId: member.id });
      return true;
    }
  }
  return false;
}

// Active left-click / J ice-shard attack with soft forward lock-on (targets Boss, Fleeing King Krill, Red Oil Barrels, Crates & Airdrops!)
export function fireIceShard(sim, member, aimYaw = 0) {
  if (sim.status !== 'playing' || member.dead || member.fireCd > 0) return false;
  const team = sim.teams[member.teamId];
  const streakMult = member.species === 'macaroni' ? (1 + Math.min(.50, member.comboStreak * .05)) : 1;
  const rapidMult = (sim.time < member.rapidUntil ? 1.25 : 1) * (sim.time < member.stampedeUntil ? 1.35 : 1);
  const oilPenalty = (member.oil > 20 && member.hero.stats.oilResist > 0) ? .84 : 1;
  const rate = member.hero.stats.fireRate * streakMult * rapidMult * oilPenalty;
  member.fireCd = .31 / rate;

  let dirX = Math.sin(aimYaw), dirZ = Math.cos(aimYaw);
  let homing = false;
  if (member.inBossArena && !team.boss.purified) {
    const dx = team.boss.x - member.x, dz = team.boss.z - member.z;
    if (dz > 0 && dz < 42 && Math.abs(dx) < 19) {
      const m = Math.hypot(dx, dz) || 1;
      dirX = dx / m; dirZ = dz / m; homing = true;
    }
  } else {
    let bestD = 34, bestPos = null;
    // Priority 1: Fleeing King Krill & Explosive Red Oil Barrels!
    for (const mt of sim.map.movingTargets) {
      if (team.brokenMovingIds.has(mt.id)) continue;
      const pos = sim.map.movingTargetPos(mt, sim.time);
      const dz = pos.z - member.z, dx = pos.x - member.x;
      if (dz > 1 && dz < bestD && Math.abs(dx) < 6.4) { bestD = dz; bestPos = pos; }
    }
    for (const eb of sim.map.explosiveBarrels) {
      if (team.explodedBarrelIds.has(eb.id)) continue;
      const pos = sim.map.barrelPos(eb, sim.time);
      const dz = pos.z - member.z, dx = pos.x - member.x;
      if (dz > 1 && dz < bestD && Math.abs(dx) < 5.6) { bestD = dz; bestPos = pos; }
    }
    for (const t of sim.map.targets) {
      if (team.brokenTargets.has(t.id)) continue;
      const dx = t.x - member.x, dz = t.z - member.z;
      if (dz > 1 && dz < bestD && Math.abs(dx) < 4.8) { bestD = dz; bestPos = t; }
    }
    if (bestPos) {
      const m = Math.hypot(bestPos.x - member.x, bestPos.z - member.z) || 1;
      dirX = (bestPos.x - member.x) / m; dirZ = (bestPos.z - member.z) / m;
    }
  }

  const speed = 48;
  const baseDmg = 19.2 * member.hero.stats.atk;
  spawnProjectile(sim, team, member, {
    x: member.x + dirX * 1.45, y: 1.32 + member.y, z: member.z + dirZ * 1.45,
    vx: dirX * speed, vz: dirZ * speed,
    damage: baseDmg, shieldBreak: 1.0, homing,
    color: sim.time < member.stampedeUntil ? '#ffe866' : (member.species === 'macaroni' ? '#ffcf54' : '#96f2ff'),
    radius: .36,
  });
  if (member.isHuman) pushEvent(sim, 'shoot', { memberId: member.id });
  return true;
}

function spawnProjectile(sim, team, owner, spec) {
  team.projectiles.push({
    id: team.nextProjId++,
    ownerId: owner.id,
    kind: spec.kind || 'shard',
    x: spec.x, y: spec.y ?? 1.32, z: spec.z,
    vx: spec.vx, vz: spec.vz,
    damage: spec.damage,
    shieldBreak: spec.shieldBreak ?? 1,
    homing: !!spec.homing,
    color: spec.color || '#96f2ff',
    radius: spec.radius || .34,
    life: .95,
  });
}

function memberDamageMultiplier(sim, team, member) {
  let mult = 1.0;
  if (member.species === 'adelie') mult += (1 - member.hp / member.maxHp) * .25;
  if (sim.time < member.oilBuffUntil) mult += .15;
  if (sim.time < member.furyUntil) mult += .55;
  if (member.passives.krillSpirit) mult += member.passives.krillStacks * .03;
  mult += team.loneBonus;
  if (sim.time < team.chillUntil) mult *= .65;
  return mult;
}

function applyBossDamage(sim, team, member, rawDamage, shieldBreak = 1.0, tag = '', floatColor = '#fff2a6') {
  const boss = team.boss;
  if (!team.inBoss || boss.purified) return 0;

  let mult = memberDamageMultiplier(sim, team, member);
  mult *= (1 + boss.vulnStacks * .01);
  if (sim.time < boss.resonanceUntil) mult *= 1.30;

  if (boss.weakTimer > 0) mult *= boss.def.weakMultiplier;
  else if (boss.transitioning) mult *= .32;

  let dmg = Math.max(1, Math.round(rawDamage * mult));
  let brokeShield = false;
  if (boss.shield > 0) {
    const shieldHit = Math.round(dmg * shieldBreak);
    boss.shield -= shieldHit;
    if (boss.shield <= 0) {
      boss.shield = 0;
      brokeShield = true;
      boss.transitioning = false;
      boss.transitionTimer = 0;
      boss.weakTimer = boss.def.weakDuration;
      pushFeed(sim, `💥 ${team.label} 击碎【${boss.def.name}】护盾！进入 ${boss.def.weakDuration.toFixed(0)} 秒过载虚弱期！`, team.id === 'blue' ? 'ally' : 'enemy', 'weak',team.id);
      pushEvent(sim, 'boss_weak', { teamId: team.id });
    }
    dmg = Math.round(dmg * .45);
  }

  if (sim.isTutorial && !member.isHuman && sim.tutorial && !sim.tutorial.state.usedGear && !sim.tutorial.state.usedUlt) {
    // Let AI allies cheer & shred Boss down to 16% HP while reserving the triumphant kill shot until player tries E or Q!
    const hpFloor = Math.round(boss.maxHp * 0.16);
    boss.hp = Math.max(hpFloor, boss.hp - dmg);
  } else {
    boss.hp = Math.max(0, boss.hp - dmg);
  }
  boss.hitFlash = .14;
  member.stats.bossDamage += dmg;
  const chargeBoost = sim.time < boss.resonanceUntil ? 1.45 : 1.0;
  member.ultCharge = Math.min(100, member.ultCharge + Math.min(4.5, dmg * .0095) * chargeBoost);

  if (member.species === 'yelloweyed') boss.vulnStacks = Math.min(15, boss.vulnStacks + .6);
  if (member.species === 'macaroni') member.comboStreak = Math.min(10, member.comboStreak + 1);

  if ((member.isHuman || dmg >= 140 || brokeShield)) {
    const label = brokeShield ? '破防！' : (tag ? `${tag} -${dmg}` : `-${dmg}`);
    pushFloat(sim, team.id, boss.x + (sim.rng() - .5) * 4.2, 3.2 + sim.rng() * 2.2, boss.z, label, boss.weakTimer > 0 ? '#ffd84d' : floatColor, dmg >= 200 || brokeShield);
  }

  const frac = boss.hp / boss.maxHp;
  const [t1, t2] = boss.def.phaseThresholds;
  if (boss.phase === 1 && frac <= t1) {
    enterBossTransition(sim, team, 2);
  } else if (boss.phase === 2 && frac <= t2) {
    enterBossTransition(sim, team, 3);
  }

  if (boss.hp <= 0 && !boss.purified) {
    boss.purified = true;
    boss.purifyAnim = 0.01;
    sim.status = team.id === 'blue' ? 'won' : 'lost';
    sim.winner = team.id;
    sim.finishReason = team.id === 'blue' ? boss.def.purifyMsg : `敌队率先击溃了【${boss.def.name}】！`;
    pushFeed(sim, `🏆 ${team.label} 率先净化【${boss.def.name}】赢得胜利！`, team.id === 'blue' ? 'ally' : 'enemy', 'purify',team.id);
    pushEvent(sim, 'match_end', { winner: team.id });
  }
  return dmg;
}

function enterBossTransition(sim, team, nextPhase) {
  const boss = team.boss;
  boss.phase = nextPhase;
  boss.transitioning = true;
  boss.transitionTimer = boss.def.transitionDuration;
  boss.weakTimer = 0;
  boss.shield = Math.round(boss.def.transitionShield * (nextPhase === 3 ? 1.18 : 1.0));
  boss.maxShield = boss.shield;
  for (const a of team.members) if (!a.dead) a.hp = Math.min(a.maxHp, a.hp + 26);
  const phaseLabel = nextPhase === 2 ? '第二阶段 · 污染护盾展开' : '最终阶段 · 终焉狂暴';
  pushFeed(sim, `⚠️ ${team.label}【${boss.def.name}】进入${phaseLabel}！`, team.id === 'blue' ? 'warn' : 'info', 'phase',team.id,null,nextPhase);
  pushEvent(sim, 'boss_phase', { teamId: team.id, phase: nextPhase });
}

function damageNearbyTargets(sim, team, member, cx, cz, radius, dmg) {
  for (const t of sim.map.targets) {
    if (team.brokenTargets.has(t.id)) continue;
    if (Math.hypot(t.x - cx, t.z - cz) <= radius + t.r) {
      breakTarget(sim, team, member, t);
    }
  }
  for (const mt of sim.map.movingTargets) {
    if (team.brokenMovingIds.has(mt.id)) continue;
    const pos = sim.map.movingTargetPos(mt, sim.time);
    if (Math.hypot(pos.x - cx, pos.z - cz) <= radius + mt.r) hitMovingTarget(sim, team, member, mt, dmg);
  }
  for (const eb of sim.map.explosiveBarrels) {
    if (team.explodedBarrelIds.has(eb.id)) continue;
    const pos = sim.map.barrelPos(eb, sim.time);
    if (Math.hypot(pos.x - cx, pos.z - cz) <= radius + eb.r) explodeBarrel(sim, team, member, eb, true);
  }
}

function breakTarget(sim, team, member, t) {
  if (team.brokenTargets.has(t.id)) return;
  team.brokenTargets.add(t.id);
  member.stats.targetsBroken++;
  const gain = addCoins(member, t.coins, sim);
  member.ultCharge = Math.min(100, member.ultCharge + 5);
  if (member.passives.krillSpirit) member.passives.krillStacks = Math.min(15, member.passives.krillStacks + 1);
  if (t.givesCard) grantRandomCard(sim, member, !!t.isVortexGold);
  team.vfx.push({ kind: 'pop', x: t.x, z: t.z, age: 0, life: .55, color: t.givesCard ? '#ffd966' : '#8ef2ff' });
  pushFloat(sim, team.id, t.x, 1.8, t.z, t.givesCard ? `+${gain}币 +卡！` : `+${gain}币`, '#ffe98a', t.givesCard);
}

function hurtMember(sim, team, member, amount, reason = '') {
  if (member.dead || sim.time < member.invulnUntil) return;
  const minHp = sim.isTutorial ? Math.round(member.maxHp * 0.38) : 0;
  member.hp = Math.max(minHp, member.hp - amount);
  member.damageFlash = .30;
  member.lastHitAt = sim.time;
  if (member.species === 'macaroni') member.comboStreak = Math.floor(member.comboStreak / 2);
  if (member.isHuman && amount >= 6) pushEvent(sim, 'hurt', { amount, reason });

  if (member.hp <= 0) {
    if (member.passives.rescueKit) {
      member.passives.rescueKit = false;
      member.hp = Math.min(member.maxHp, 55);
      member.invulnUntil = sim.time + 2.4;
      pushFloat(sim, team.id, member.x, 2.5, member.z, '急救包复活！', '#7affc2', true);
      pushFeed(sim, `➕ ${member.name} 的【科考急救包】生效，绝处逢生！`, 'ally', 'revive',team.id,member.name);
      return;
    }
    member.dead = true;
    member.speed = member.vx = member.vz = 0;
    const alive = team.members.filter(m => !m.dead);
    const fallenCount = 3 - alive.length;
    team.loneBonus = fallenCount === 1 ? .22 : (fallenCount === 2 ? .48 : 0);
    if (alive.length > 0) {
      const share = Math.round(member.coins / alive.length) + 45;
      for (const a of alive) {
        addCoins(a, share, sim);
        grantRandomCard(sim, a, false);
        a.ultCharge = Math.min(100, a.ultCharge + 35);
      }
      pushFeed(sim, `❄️ ${member.name} 失温退场！存活队友获得孤勇补偿（+${Math.round(team.loneBonus * 100)}% 伤害 + 补给卡）！`, team.id === 'blue' ? 'warn' : 'ally', 'out',team.id,member.name);
    } else {
      const winner = enemyOf(sim, team.id).id;
      sim.status = winner === 'blue' ? 'won' : 'lost';
      sim.winner = winner;
      sim.finishReason = winner === 'blue' ? '敌方全员失温退场，蓝队获胜！' : '己方全员失温退场，挑战失败！';
      pushEvent(sim, 'match_end', { winner });
    }
  }
}

// --- Boss Pattern Generator (3 distinct Bosses, 3 escalating phases) ---
function spawnBossAttack(sim, team) {
  const boss = team.boss;
  const def = boss.def;
  const list = boss.phase === 1 ? def.patterns.p1 : (boss.phase === 2 ? def.patterns.p2 : def.patterns.p3);
  const pat = list[boss.patternIndex++ % list.length];
  const alive = team.members.filter(m => !m.dead && m.inBossArena);
  if (!alive.length) return;
  const target = alive[Math.floor(sim.rng() * alive.length)];

  const addH = h => team.hazards.push({ id: team.nextHazardId++, age: 0, bossOnly: true, ...h });

  if (pat === 'oil_fan' || pat === 'double_fan') {
    const count = pat === 'double_fan' ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const x = -8.5 + (i / (count - 1)) * 17 + (sim.rng() - .5) * 1.8;
      addH({ kind: 'orb', subtype: 'oil', x, z: boss.z - 2, vx: (sim.rng() - .5) * 2.2, vz: -12.5, r: 1.8, dmg: 10, oil: 20, warn: .45, life: 3.0 });
    }
  } else if (pat === 'oil_mines' || pat === 'bomb_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({
        kind: 'ring', subtype: pat === 'bomb_rings' ? 'bomb' : 'oil_mine',
        x: clamp(m.x + (sim.rng() - .5) * 4.5, -10, 10),
        z: m.z + 9 + i * 3.5,
        r: 2.6, dmg: 12, oil: pat === 'oil_mines' ? 22 : 8, warn: 1.4, active: .45, life: 1.85,
      });
    }
  } else if (pat === 'dash_swipe' || pat === 'tentacle_lanes' || pat === 'steam_laser' || pat === 'ice_lanes') {
    const laneCount = boss.phase >= 3 ? 2 : 1;
    for (let i = 0; i < laneCount; i++) {
      const lx = i === 0 ? clamp(target.x, -8.5, 8.5) : clamp(-target.x * .8, -8.5, 8.5);
      addH({
        kind: 'lane', subtype: pat,
        x: lx, z: boss.z - 16, width: 4.2, length: 34,
        dmg: 14, oil: 8, warn: 1.5, active: .65, life: 2.15,
      });
    }
  } else if (pat === 'weak_charge') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) {
      boss.shield = 1500;
      boss.maxShield = 1500;
    }
    addH({ kind: 'lane', subtype: 'charge', x: boss.x, z: boss.z - 16, width: 5.8, length: 34, dmg: 15, oil: 16, warn: 1.6, active: .55, life: 2.15 });
  } else if (pat === 'plastic_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) {
      boss.shield = 1700;
      boss.maxShield = 1700;
    }
    addH({ kind: 'wave', subtype: 'net_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 12, gapW: 6.4, vz: -11.5, dmg: 11, snag: 1.2, warn: .4, life: 3.1 });
  } else if (pat === 'net_wave' || pat === 'cross_nets' || pat === 'storm_curtain') {
    addH({ kind: 'wave', subtype: pat, x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.6, vz: -11.8, dmg: 12, oil: pat === 'storm_curtain' ? 14 : 0, snag: pat !== 'storm_curtain' ? 1.1 : 0, warn: .45, life: 3.0 });
  } else if (pat === 'ink_orbs' || pat === 'spiral_barrage') {
    const n = pat === 'spiral_barrage' ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = -0.65 + (i / (n - 1)) * 1.3;
      addH({ kind: 'orb', subtype: pat, x: boss.x + Math.sin(a) * 3, z: boss.z - 2, vx: Math.sin(a) * 8.5, vz: -13.2, r: 1.45, dmg: 11, oil: 10, warn: .35, life: 3.0 });
    }
  }
  // --- Crown Starfish (棘冠魔星 · 绯噬) Signature Patterns ---
  else if (pat === 'acid_bloom_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({
        kind: 'ring', subtype: 'acid_bloom',
        x: clamp(m.x + (sim.rng() - .5) * 4.8, -10, 10),
        z: m.z + 8.5 + i * 3.8,
        r: 2.75, dmg: 12, oil: 16, warn: 1.35, active: .50, life: 1.85,
      });
    }
  } else if (pat === 'spine_chakrams') {
    const n = boss.phase >= 3 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = -0.72 + (i / (n - 1)) * 1.44;
      addH({
        kind: 'orb', subtype: 'spine_chakram',
        x: boss.x + Math.sin(a) * 3.2, z: boss.z - 2.5,
        vx: Math.sin(a) * 9.2, vz: -13.8,
        r: 1.45, dmg: 11, oil: 8, warn: .35, life: 3.0,
      });
    }
  } else if (pat === 'jelly_satellites') {
    const n = boss.phase >= 2 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const x = -8.2 + (i / Math.max(1, n - 1)) * 16.4;
      addH({
        kind: 'orb', subtype: 'jelly_orb',
        x, z: boss.z - 3.5,
        vx: Math.sin(sim.time + i * 1.6) * 2.8, vz: -10.2,
        r: 1.75, dmg: 10, oil: 12, snag: .75, warn: .40, life: 3.3,
        shootable: true, rewardCoins: 20,
      });
    }
  } else if (pat === 'coral_bastion') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) {
      boss.shield = 1650;
      boss.maxShield = 1650;
    }
    addH({ kind: 'wave', subtype: 'acid_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.4, vz: -11.6, dmg: 12, oil: 14, warn: .42, life: 3.0 });
  }
  // --- Kelp King Crab (森海巨螯 · 锈钳) Signature Patterns ---
  else if (pat === 'claw_slam_lanes') {
    const laneCount = boss.phase >= 3 ? 2 : 1;
    for (let i = 0; i < laneCount; i++) {
      const lx = i === 0 ? clamp(target.x, -8.2, 8.2) : clamp(-target.x * .75, -8.2, 8.2);
      addH({
        kind: 'lane', subtype: 'claw_slam',
        x: lx, z: boss.z - 16, width: 4.8, length: 34,
        dmg: 15, oil: 10, snag: .55, warn: 1.45, active: .60, life: 2.05,
      });
    }
  } else if (pat === 'crab_cage_drop') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({
        kind: 'ring', subtype: 'crab_cage',
        x: clamp(m.x + (sim.rng() - .5) * 4.4, -9.8, 9.8),
        z: m.z + 9 + i * 3.6,
        r: 2.6, dmg: 13, snag: 1.0, warn: 1.45, active: .45, life: 1.9,
      });
    }
  } else if (pat === 'kelp_blade_wave') {
    addH({ kind: 'wave', subtype: 'kelp_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 12, gapW: 6.5, vz: -12.0, dmg: 12, snag: .95, warn: .40, life: 3.0 });
  } else if (pat === 'rust_shell_fortress') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) {
      boss.shield = 1850;
      boss.maxShield = 1850;
    }
    for (const s of [-1, 1]) {
      addH({ kind: 'lane', subtype: 'claw_slam', x: clamp(s * 5.8, -8.5, 8.5), z: boss.z - 16, width: 3.8, length: 34, dmg: 13, snag: .5, warn: 1.55, active: .55, life: 2.1 });
    }
  }
  // --- Abyssal Drillwhale MK-IX (深渊掘鲸 · 矿噬 MK-IX) Signature Patterns ---
  else if (pat === 'plasma_mining_lanes') {
    const laneCount = boss.phase >= 2 ? 2 : 1;
    for (let i = 0; i < laneCount; i++) {
      const lx = i === 0 ? clamp(target.x, -8.4, 8.4) : clamp(boss.x + (target.x >= 0 ? -6.2 : 6.2), -8.4, 8.4);
      addH({
        kind: 'lane', subtype: 'plasma_laser',
        x: lx, z: boss.z - 16, width: 4.4, length: 35,
        dmg: 15, oil: 10, warn: 1.45, active: .62, life: 2.08,
      });
    }
  } else if (pat === 'magnetic_mine_rings') {
    const n = boss.phase >= 3 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({
        kind: 'ring', subtype: 'mag_mine',
        x: clamp(m.x + (sim.rng() - .5) * 5.0, -10, 10),
        z: m.z + 8.5 + i * 3.4,
        r: 2.55, dmg: 13, oil: 12, warn: 1.35, active: .45, life: 1.8,
      });
    }
  } else if (pat === 'drill_shock_wave') {
    addH({ kind: 'wave', subtype: 'drill_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.4, vz: -12.4, dmg: 13, oil: 10, warn: .40, life: 3.0 });
    for (const s of [-1, 1]) {
      addH({ kind: 'orb', subtype: 'plasma_orb', x: boss.x + s * 4.5, z: boss.z - 3, vx: s * 4.2, vz: -14.2, r: 1.35, dmg: 10, warn: .35, life: 2.8 });
    }
  } else if (pat === 'hex_deflector_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) {
      boss.shield = 1750;
      boss.maxShield = 1750;
    }
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = -0.78 + (i / (n - 1)) * 1.56;
      addH({ kind: 'orb', subtype: 'plasma_orb', x: boss.x + Math.sin(a) * 3.4, z: boss.z - 2.5, vx: Math.sin(a) * 8.8, vz: -13.4, r: 1.38, dmg: 11, warn: .35, life: 3.0 });
    }
  }
  // --- Milestone B: 废港巨鸥 · 塑翼王 (scrap_albatross) ---
  else if (pat === 'wing_dive_lanes') {
    const cnt = boss.phase >= 3 ? 2 : 1;
    for (let i = 0; i < cnt; i++) {
      const lx = i === 0 ? clamp(target.x, -8.2, 8.2) : clamp(-target.x * .8, -8.2, 8.2);
      addH({ kind: 'lane', subtype: 'wing_dive', x: lx, z: boss.z - 16, width: 5.0, length: 34, dmg: 14, oil: 8, warn: 1.15, active: .55, life: 1.75 });
    }
  } else if (pat === 'plastic_rain_rings') {
    const n = boss.phase >= 3 ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'plastic_rain', x: clamp(m.x + (sim.rng() - .5) * 6.0, -9.8, 9.8), z: m.z + 7 + i * 3.2, r: 2.35, dmg: 9, oil: 10, warn: 1.3, active: .45, life: 1.75 });
    }
  } else if (pat === 'microplastic_orbs') {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = -0.70 + (i / (n - 1)) * 1.40;
      addH({ kind: 'orb', subtype: 'microplastic_orb', x: boss.x + Math.sin(a) * 2.8, z: boss.z - 2.5, vx: Math.sin(a) * 7.8, vz: -12.6, r: 1.45, dmg: 12, oil: 12, warn: .35, life: 3.1 });
    }
  } else if (pat === 'trash_cyclone_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1600; boss.maxShield = 1600; }
    addH({ kind: 'wave', subtype: 'trash_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.4, vz: -12.0, dmg: 12, oil: 12, warn: .42, life: 3.0 });
  }
  // --- Milestone B: 雷暴蝠鲼 · 沧溟 (tempest_manta) ---
  else if (pat === 'thunder_corridors') {
    const cnt = boss.phase >= 2 ? 3 : 2;
    const baseOff = (sim.rng() - .5) * 3.0;
    for (let i = 0; i < cnt; i++) {
      const lx = clamp(-7.4 + i * (14.8 / Math.max(1, cnt - 1)) + baseOff, -9.0, 9.0);
      addH({ kind: 'lane', subtype: 'thunder_lane', x: lx, z: boss.z - 16, width: 3.4, length: 35, dmg: 14, snag: .75, warn: 1.25, active: .60, life: 1.85 });
    }
  } else if (pat === 'storm_surge_wave') {
    addH({ kind: 'wave', subtype: 'storm_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.2, vz: -12.4, dmg: 15, warn: .40, life: 3.0 });
  } else if (pat === 'whip_tail_sweep') {
    addH({ kind: 'lane', subtype: 'thunder_lane', x: clamp(target.x, -8.0, 8.0), z: boss.z - 16, width: 4.8, length: 34, dmg: 13, pushBack: 6.5, warn: 1.05, active: .55, life: 1.65 });
    for (const s of [-1, 1]) addH({ kind: 'orb', subtype: 'plasma_orb', x: boss.x + s * 4.5, z: boss.z - 3, vx: s * 3.8, vz: -13.6, r: 1.35, dmg: 10, warn: .35, life: 2.9 });
  } else if (pat === 'faraday_orb_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1780; boss.maxShield = 1780; }
    for (let i = 0; i < 4; i++) {
      const a = -0.68 + (i / 3) * 1.36;
      addH({ kind: 'orb', subtype: 'plasma_orb', x: boss.x + Math.sin(a) * 4.0, z: boss.z - 2.5, vx: Math.sin(a) * 8.0, vz: -12.8, r: 1.48, dmg: 12, warn: .35, life: 3.1 });
    }
  }
  // --- Milestone B Roaming ①: 塑潮巨龟 · 厄壳 (plastic_turtle) ---
  else if (pat === 'shell_spin_lanes') {
    for (const s of [-1, 1]) {
      addH({ kind: 'lane', subtype: 'shell_spin', x: clamp(s * 5.2 + Math.sin(sim.time) * 1.5, -8.4, 8.4), z: boss.z - 16, width: 4.6, length: 34, dmg: 14, pushBack: 5.5, warn: 1.35, active: .60, life: 1.95 });
    }
  } else if (pat === 'tire_quake_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'tire_quake', x: clamp(m.x + (sim.rng() - .5) * 4.5, -9.8, 9.8), z: m.z + 8.5 + i * 3.5, r: 2.75, dmg: 13, oil: 10, warn: 1.4, active: .45, life: 1.85 });
    }
  } else if (pat === 'trash_tsunami') {
    addH({ kind: 'wave', subtype: 'trash_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.4, vz: -11.4, dmg: 13, oil: 12, warn: .45, life: 3.1 });
  } else if (pat === 'emerald_carapace_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 2050; boss.maxShield = 2050; }
    for (let i = 0; i < 3; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'tire_quake', x: clamp(m.x, -9.6, 9.6), z: m.z + 10, r: 2.6, dmg: 12, warn: 1.4, active: .45, life: 1.85 });
    }
  }
  // --- Milestone B Roaming ②: 赤潮母体 · 猩华 (crimson_jelly) ---
  else if (pat === 'redtide_coin_bubbles') {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const x = -8.6 + (i / (n - 1)) * 17.2;
      addH({
        kind: 'orb', subtype: 'redtide_bubble',
        x, z: boss.z - 2.8, vx: Math.sin(sim.time + i) * 1.4, vz: -8.6,
        r: 1.85, dmg: 11, oil: 12, warn: .35, life: 3.8,
        shootable: true, rewardCoins: 22,
      });
    }
  } else if (pat === 'crimson_mire_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'acid_bloom', x: clamp(m.x + (sim.rng() - .5) * 4.5, -9.8, 9.8), z: m.z + 8 + i * 3.4, r: 2.7, dmg: 12, oil: 14, warn: 1.35, active: .50, life: 1.85 });
    }
  } else if (pat === 'tentacle_whip_wave') {
    addH({ kind: 'wave', subtype: 'crimson_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.5, vz: -11.8, dmg: 12, snag: .7, warn: .42, life: 3.0 });
  } else if (pat === 'bloom_veil_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1550; boss.maxShield = 1550; }
    for (let i = 0; i < 4; i++) {
      addH({ kind: 'orb', subtype: 'redtide_bubble', x: -7.5 + i * 5.0, z: boss.z - 2.8, vx: 0, vz: -8.4, r: 1.82, dmg: 10, warn: .35, life: 3.8, shootable: true, rewardCoins: 22 });
    }
  }
  // --- Milestone B Roaming ③: 幽灵拖网舰 · 冥鲸号 (ghost_trawler) ---
  else if (pat === 'ghost_trawl_wall') {
    addH({ kind: 'wave', subtype: 'ghost_net_wall', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 10, gapW: 5.2, vz: -11.0, dmg: 12, snag: 1.15, warn: .45, life: 3.3, buoyBreak: true, buoyBroken: false });
  } else if (pat === 'searchlight_harpoons') {
    for (let i = 0; i < 2; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'lane', subtype: 'harpoon_lane', x: clamp(m.x + (i ? 2.5 : -2.5), -8.6, 8.6), z: boss.z - 16, width: 3.6, length: 34, dmg: 13, snag: 1.1, warn: 1.25, active: .55, life: 1.8 });
    }
  } else if (pat === 'ghost_smoke_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'ghost_smoke', x: clamp(m.x + (sim.rng() - .5) * 4.4, -9.8, 9.8), z: m.z + 8.5 + i * 3.5, r: 2.55, dmg: 12, oil: 16, warn: 1.35, active: .50, life: 1.85 });
    }
  } else if (pat === 'phantom_hull_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1750; boss.maxShield = 1750; }
    addH({ kind: 'wave', subtype: 'ghost_net_wall', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 10, gapW: 5.4, vz: -10.8, dmg: 12, snag: 1.0, warn: .45, life: 3.3, buoyBreak: true, buoyBroken: false });
  }
  // --- Milestone B Roaming ④: 油污锯鳐 · 裂刃 (oil_sawfish) ---
  else if (pat === 'zigzag_saw_slashes') {
    const cnt = boss.phase >= 3 ? 3 : 2;
    for (let i = 0; i < cnt; i++) {
      const lx = clamp(target.x + (i - (cnt - 1) * .5) * 5.6, -8.8, 8.8);
      addH({ kind: 'lane', subtype: 'saw_slash', x: lx, z: boss.z - 16, width: 3.2, length: 35, dmg: 13, oil: 10, warn: 1.05, active: .50, life: 1.55 });
    }
  } else if (pat === 'flame_oil_lanes') {
    addH({ kind: 'lane', subtype: 'flame_oil', x: clamp(boss.x, -8.2, 8.2), z: boss.z - 16, width: 4.8, length: 35, dmg: 13, oil: 20, warn: 1.25, active: .65, life: 1.9 });
  } else if (pat === 'saw_spark_orbs') {
    const n = boss.phase >= 3 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = -0.75 + (i / (n - 1)) * 1.50;
      addH({ kind: 'orb', subtype: 'saw_spark', x: boss.x + Math.sin(a) * 3.0, z: boss.z - 2.5, vx: Math.sin(a) * 10.2, vz: -14.4, r: 1.38, dmg: 11, oil: 10, warn: .30, life: 2.8 });
    }
  } else if (pat === 'chainsaw_vortex_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1600; boss.maxShield = 1600; }
    for (let i = 0; i < 5; i++) {
      const a = -0.72 + (i / 4) * 1.44;
      addH({ kind: 'orb', subtype: 'saw_spark', x: boss.x + Math.sin(a) * 3.2, z: boss.z - 2.5, vx: Math.sin(a) * 9.5, vz: -13.8, r: 1.4, dmg: 11, warn: .32, life: 2.9 });
    }
  }
  // --- Milestone B Roaming ⑤: 声呐巨鲸 · 凛鸣 (sonar_whale) ---
  else if (pat === 'sonar_push_waves') {
    const cnt = boss.phase >= 3 ? 2 : 1;
    for (let i = 0; i < cnt; i++) {
      addH({ kind: 'wave', subtype: 'sonar_wave', x: 0, z: boss.z - 2 - i * 8.5, gapX: (sim.rng() - .5) * 11, gapW: 6.2, vz: -12.2, dmg: 12, pushBack: 9.0, warn: .40, life: 3.1 });
    }
  } else if (pat === 'infrasound_rings') {
    const n = boss.phase >= 3 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const m = alive[i % alive.length];
      addH({ kind: 'ring', subtype: 'sonar_ring', x: clamp(m.x + (sim.rng() - .5) * 4.5, -9.8, 9.8), z: m.z + 8.5 + i * 3.8, r: 2.65, dmg: 11, pushBack: 6.0, warn: 1.35, active: .45, life: 1.8 });
    }
  } else if (pat === 'echo_pulse_orbs') {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = -0.62 + (i / (n - 1)) * 1.24;
      addH({ kind: 'orb', subtype: 'sonar_orb', x: boss.x + Math.sin(a) * 3.4, z: boss.z - 2.6, vx: Math.sin(a) * 7.8, vz: -12.6, r: 1.55, dmg: 11, pushBack: 5.5, warn: .35, life: 3.1 });
    }
  } else if (pat === 'acoustic_array_shield') {
    if (boss.shield <= 0 && boss.weakTimer <= 0) { boss.shield = 1780; boss.maxShield = 1780; }
    addH({ kind: 'wave', subtype: 'sonar_wave', x: 0, z: boss.z - 2, gapX: (sim.rng() - .5) * 11, gapW: 6.4, vz: -12.0, dmg: 12, pushBack: 9.0, warn: .42, life: 3.1 });
  }
}

// --- Rebuilt 5-Tier Smart AI Brain (Fish Economy, Full Obstacle Anticipation, 9-Slot Safe Boss Scanning & Smart Card Timing!) ---
function computeAIInput(sim, team, enemy, m, dt) {
  const map = sim.map;
  const tier = m.aiTier || AI_TIER_BY_ID.lv3;
  const lane = map.laneAt(m.z);
  let targetX = lane.x + m.aiLaneBias * .55;
  let wantSlide = m.terrain === 'ice' && (tier.slideRate >= .95 || Math.sin(sim.time * .7 + m.slot) < tier.slideRate * 2 - 1);
  let wantFire = false;
  let wantSlow = false;

  const signal = team.id === 'blue' ? sim.tacticSignal : sim.redSignal;
  const sig = signal && sim.time < signal.until ? signal.kind : null;

  // 1. Rescue nearby companion if within reach!
  for (const r of map.rescues) {
    if (team.rescuedIds.has(r.id)) continue;
    const dz = r.z - m.z;
    if (dz > -3 && dz < 28 && (tier.smartDodge || m.aiRole === 'support' || Math.abs(m.x - r.x) < 7.5)) {
      targetX = r.x;
      if (Math.hypot(m.x - r.x, m.z - r.z) < 5.2) triggerRescue(sim, m);
      break;
    }
  }

  if (!m.inBossArena) {
    // 2. Racing Phase: High-Value Resource Routing (Contested Airdrops -> Jump Ramps -> Golden Fish -> Boost Gates!)
    let lockedGoal = false;
    if (tier.fishSeek) {
      for (const ap of map.airdropPoints) {
        if (sim.claimedAirdrops.has(ap.id)) continue;
        const dz = ap.z - m.z;
        if (dz > 0 && dz < 42) { targetX = ap.x; lockedGoal = true; break; }
      }
    }
    if (!lockedGoal && tier.fishSeek) {
      for (const rp of map.ramps) {
        const dz = rp.z - m.z;
        if (dz > -1 && dz < 26 && Math.abs(rp.x - targetX) < (tier.smartDodge ? 9.5 : 6.5)) { targetX = rp.x; lockedGoal = true; break; }
      }
    }
    // Actively swim/steer into Golden Fish for real krill economy (fixes broke AI teammates!)
    if (!lockedGoal && tier.fishSeek) {
      let bestFishD = 26, bestFish = null;
      for (const f of map.fishes) {
        if (team.caughtFishes.has(f.id)) continue;
        const dz = f.z - m.z;
        if (dz > 1 && dz < bestFishD && Math.abs(f.x - m.x) < 6.8) { bestFishD = dz; bestFish = f; }
      }
      if (bestFish) { targetX = bestFish.x; lockedGoal = true; }
    }
    if (!lockedGoal) {
      for (const g of map.boostGates) {
        const dz = g.z - m.z;
        if (dz > 0 && dz < 22 && Math.abs(g.x - targetX) < 6) { targetX = g.x; break; }
      }
    }

    // Active Sniping: Fleeing King Krill, Chain-Explosive Red Oil Barrels (clears oil!), Crates & Ice Blocks!
    const snipeRange = tier.smartDodge ? 32 : 22;
    for (const mt of map.movingTargets) {
      if (team.brokenMovingIds.has(mt.id)) continue;
      const pos = map.movingTargetPos(mt, sim.time);
      if (pos.z - m.z > 2 && pos.z - m.z < snipeRange && Math.abs(pos.x - m.x) < 6.4) { wantFire = true; break; }
    }
    if (!wantFire) {
      for (const eb of map.explosiveBarrels) {
        if (team.explodedBarrelIds.has(eb.id)) continue;
        const pos = sim.map.barrelPos(eb, sim.time);
        if (pos.z - m.z > 3 && pos.z - m.z < snipeRange && Math.abs(pos.x - m.x) < 5.6) { wantFire = true; break; }
      }
    }
    if (!wantFire) {
      for (const t of map.targets) {
        if (team.brokenTargets.has(t.id)) continue;
        const dz = t.z - m.z;
        if (dz > 2 && dz < snipeRange - 4 && Math.abs(t.x - m.x) < 4.6) { wantFire = true; break; }
      }
    }

    // Comprehensive Obstacle & Hazard Avoidance (Lv.1 Novice misses some; Lv.3+ dodges cleanly!)
    if (tier.id !== 'lv1') {
      for (const sp of map.splits) {
        const dz = sp.z - m.z;
        if (dz > -sp.rz && dz < sp.rz + 13 && Math.abs(m.x - sp.x) < sp.rx + 2.0) {
          targetX = m.slot === 2 ? sp.x - sp.rx - 2.8 : sp.x + sp.rx + 2.8;
        }
      }
      for (const ic of map.fallingIcicles) {
        const st = map.icicleState(ic, sim.time);
        const dz = ic.z - m.z;
        if ((st.warning || st.active) && dz > -2 && dz < 16 && Math.abs(m.x - ic.x) < ic.r + 1.6) {
          targetX = ic.x > lane.x ? ic.x - ic.r - 2.4 : ic.x + ic.r + 2.4;
        }
      }
      for (const sb of map.snowballs) {
        const st = map.snowballState(sb, sim.time);
        const dz = sb.z - m.z;
        if (dz > -2 && dz < 15 && Math.abs(m.x - st.x) < sb.radius + 2.6) {
          targetX = st.x > lane.x ? st.x - sb.radius - 3.4 : st.x + sb.radius + 3.4;
        }
      }
      if (tier.smartDodge) {
        // Dodge active Steam Jets by pausing briefly before the jet band!
        for (const sj of map.steamJets) {
          const st = map.steamJetState(sj, sim.time);
          const dz = sj.z - m.z;
          if (st.active && dz > 1.2 && dz < 6.5 && !m.airborne) { wantSlow = true; break; }
        }
        // Skirt around vortices unless diving for intact gold crate
        for (const v of map.vortices) {
          const dz = v.z - m.z;
          if (dz > -2 && dz < 14 && Math.abs(m.x - v.x) < v.radius * .78) {
            targetX = v.x > lane.x ? v.x - v.radius - 1.2 : v.x + v.radius + 1.2;
          }
        }
        // Shoot or steer around iceblock obstacles
        for (const t of map.targets) {
          if (t.kind !== 'iceblock' || team.brokenTargets.has(t.id)) continue;
          const dz = t.z - m.z;
          if (dz > 0 && dz < 14 && Math.abs(m.x - t.x) < t.r + 1.4) {
            wantFire = true;
            targetX = t.x > lane.x ? t.x - t.r - 2.0 : t.x + t.r + 2.0;
          }
        }
      }
      for (const n of map.nets) {
        const dz = n.z - m.z;
        if (dz > -1 && dz < 15 && Math.abs(m.x - n.x) < n.rx + 1.5) {
          targetX = n.x > lane.x ? n.x - n.rx - 2.5 : n.x + n.rx + 2.5;
        }
      }
      if (m.hero.stats.oilResist > 0) {
        for (const o of map.oilPools) {
          if (team.clearedOilIds.has(o.id)) continue;
          const dz = o.z - m.z;
          if (dz > -1 && dz < 15 && Math.abs(m.x - o.x) < o.rx + 1.4) {
            targetX = o.x > lane.x ? o.x - o.rx - 2.5 : o.x + o.rx + 2.5;
          }
        }
      }
      for (const h of team.hazards) {
        if (h.kind === 'ring' && h.z - m.z > -2 && h.z - m.z < 15 && Math.abs(m.x - h.x) < h.r + 1.8) {
          targetX = h.x >= lane.x ? h.x - h.r - 2.4 : h.x + h.r + 2.4;
        }
      }
    }
    const wind = map.windAt(sim.time, m.z);
    if (wind.strength > .45 && m.hp < 65 && tier.id !== 'lv1') {
      for (const s of map.shelters) {
        const dz = s.z - m.z;
        if (dz > -4 && dz < 14) { targetX = s.x; break; }
      }
    }
  } else {
    // 3. Boss Pursuit Phase: 9-Slot Safe-Lane Evaluator (Lv.3+ never walks blindly into laser corners!)
    wantFire = true;
    const prefX = m.hero.stats.swimBonus > 1.09 ? (m.slot % 2 ? 8.2 : -8.2) : (m.slot - 1) * 3.5;
    if (tier.smartDodge) {
      let bestScore = -1e9, bestX = prefX;
      const cPickups = map.canyonPickupsNear(m.z, m.z + 24);
      for (let i = 0; i < 9; i++) {
        const cx = -9.6 + i * 2.4;
        let score = -Math.abs(cx - prefX) * .45 - Math.abs(cx - m.x) * .25;
        // Bonus for lining up with upcoming canyon fish/crates
        for (const cp of cPickups) {
          if (team.caughtFishes.has(cp.id) || team.brokenTargets.has(cp.id)) continue;
          if (Math.abs(cx - cp.x) < 2.2) score += 6.5;
        }
        // Heavy penalty for every Boss telegraph hazard intersecting this slot!
        for (const h of team.hazards) {
          if (h.kind === 'ring') {
            if (h.z - m.z > -3 && h.z - m.z < 16) {
              const d = Math.abs(cx - h.x);
              if (d < h.r + 1.25) score -= 90;
              else if (tier.grazeSeek && d < h.r + 2.4) score += 4.5; // Lv.5 Ace farms graze!
            }
          } else if (h.kind === 'lane') {
            const d = Math.abs(cx - h.x);
            if (d < h.width * .5 + 1.35) score -= 120;
            else if (tier.grazeSeek && d < h.width * .5 + 2.3) score += 4.0;
          } else if (h.kind === 'wave') {
            if (h.z - m.z > -2 && h.z - m.z < 20) {
              if (Math.abs(cx - h.gapX) > h.gapW * .42) score -= 160;
              else score += 25;
            }
          } else if (h.kind === 'orb') {
            if (h.z - m.z > -2 && h.z - m.z < 15 && Math.abs(cx - h.x) < h.r + 1.6) score -= 80;
          }
        }
        if (score > bestScore) { bestScore = score; bestX = cx; }
      }
      targetX = bestX;
      wantSlide = m.terrain === 'ice' && (Math.abs(targetX - m.x) > 1.8 || m.z < team.boss.z - 22);
    } else {
      targetX = prefX;
      let repel = 0;
      for (const h of team.hazards) {
        if (h.kind === 'ring' && h.z - m.z > -3 && h.z - m.z < 14 && Math.abs(m.x - h.x) < h.r + 1.4) repel += (m.x >= h.x ? 1 : -1) * (tier.id === 'lv1' ? 4 : 9);
        else if (h.kind === 'lane' && Math.abs(m.x - h.x) < h.width * .6 + 1.1) repel += (m.x >= h.x ? 1 : -1) * (tier.id === 'lv1' ? 5 : 11);
        else if (h.kind === 'wave' && h.z - m.z > -2 && h.z - m.z < 18 && tier.id !== 'lv1') { targetX = h.gapX; repel = 0; break; }
        else if (h.kind === 'orb' && h.z - m.z > -2 && h.z - m.z < 14 && Math.abs(m.x - h.x) < h.r + 1.5) repel += (m.x >= h.x ? 1 : -1) * (tier.id === 'lv1' ? 3 : 8);
      }
      targetX = clamp(targetX + repel, -10.4, 10.4);
    }
  }

  // 4. Smart Skill & Card Utility AI (scaled cleanly by tier!)
  m.aiShopCd -= dt;
  m.aiCardCd -= dt;
  if (m.aiShopCd <= 0) {
    m.aiShopCd = tier.shopCd * (.82 + sim.rng() * .38);
    let bestIdx = -1, bestScore = 0;
    for (let i = 0; i < m.shop.length; i++) {
      const cid = m.shop[i], card = CARD_BY_ID[cid];
      if (!card || m.coins < cardCostFor(cid, m)) continue;
      if (!card.passiveEquip && m.hand.length >= 3) continue;
      let score = 10 + (card.cost >= 85 ? (tier.smartTiming ? 24 : 12) : 0);
      if (card.passiveEquip) score += 28;
      if (sig === 'burst' && card.category === 'burst') score += 32;
      if (sig === 'curse' && card.category === 'curse') score += 34;
      if (sig === 'safe' && card.category === 'defense') score += 34;
      if (m.inBossArena && card.category === 'burst') score += 16;
      if (enemy.inBoss && card.category === 'curse') score += 16;
      if (m.hp < 60 && card.category === 'defense') score += 25;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    if (bestIdx >= 0) buyShopCard(sim, m, bestIdx);
  }

  if (m.aiCardCd <= 0 && m.hand.length > 0) {
    m.aiCardCd = tier.cardCd * (.80 + sim.rng() * .40);
    for (let i = 0; i < m.hand.length; i++) {
      const cid = m.hand[i], card = CARD_BY_ID[cid];
      let shouldCast = false;
      if (card.category === 'curse') {
        shouldCast = sig === 'curse' || enemy.inBoss || enemy.boss.weakTimer > 0 || (tier.smartTiming && (cid === 'absolute_zero' || cid === 'blacktide_meteor')) || (cid === 'tourist_block' && enemy.leadZ < 1400);
      } else if (cid === 'desperate_fury') {
        shouldCast = m.inBossArena && (team.boss.weakTimer > 0 || sig === 'burst' || team.boss.shield > 0) && m.hp > 42;
      } else if (cid === 'ocean_horn' || cid === 'orbital_ice_cannon' || cid === 'emperor_stampede') {
        shouldCast = m.inBossArena
          ? (team.boss.weakTimer > 0 || team.boss.shield > 0 || sig === 'burst' || (!tier.smartTiming && sim.rng() < .35) || (tier.smartTiming && !team.boss.transitioning && sim.rng() < .52))
          : (cid === 'emperor_stampede' && sim.rng() < .28);
      } else if (cid === 'warm_beacon' || cid === 'aurora_sanctuary') {
        shouldCast = team.members.some(a => !a.dead && (a.hp < 72 || a.oil > 30)) || sim.time < team.chillUntil || sim.time < team.meteorCurseUntil || sim.time < team.sealUntil || sig === 'safe' || (cid === 'aurora_sanctuary' && m.inBossArena && team.boss.phase >= 2);
      } else if (cid === 'aurora_ward') {
        shouldCast = team.boss.weakTimer > 0 || sim.time < team.sealUntil || sim.time < team.chillUntil || sig === 'safe' || enemy.inBoss;
      } else {
        shouldCast = m.inBossArena || cid === 'krill_flask' || cid === 'card_clone' || cid === 'golden_krill_storm';
      }
      if (shouldCast) { castHandCard(sim, m, i); break; }
    }
  }

  if (m.inBossArena && !team.boss.purified) {
    const burstWindow = tier.smartTiming
      ? (team.boss.weakTimer > 0 || team.boss.shield > 0 || sig === 'burst' || !team.boss.transitioning)
      : true;
    if (m.gearCd <= 0 && burstWindow) triggerGear(sim, m);
    if (m.ultCharge >= 100 && (burstWindow || m.hp < 40)) triggerUlt(sim, m);
  } else if (m.ultCharge >= 100 && (m.species === 'littleblue' || m.species === 'gentoo')) {
    triggerUlt(sim, m);
  }

  if (wantFire) {
    m.aiFireJitter -= dt;
    if (m.aiFireJitter <= 0) {
      fireIceShard(sim, m, 0);
      m.aiFireJitter = tier.fireMin + sim.rng() * tier.fireSpan;
    }
  }

  const dx = clamp((targetX - m.x) * tier.steerGain, -1, 1);
  let dz = wantSlow ? 0.1 : (tier.paceZ ?? 1.0);
  if (m.inBossArena) {
    const gap = team.boss.z - m.z;
    if (gap < 13) dz = .35;
    else if (gap > 25) dz = 1.0;
    else dz = .88;
  }
  return { x: dx, z: dz, slide: wantSlide };
}

// --- Core Step Function (call at fixed dt <= 0.05s) ---
export function stepRaceMatch(sim, humanInput = {}, dt = 0.016) {
  sim.events.length = 0;
  if (sim.status === 'won' || sim.status === 'lost') {
    for (const tid of ['blue', 'red']) {
      const b = sim.teams[tid].boss;
      if (b.purified) b.purifyAnim = Math.min(1, b.purifyAnim + dt * .45);
    }
    return;
  }

  if (sim.status === 'countdown') {
    sim.countdown -= dt;
    if (sim.countdown <= 0) {
      sim.countdown = 0;
      sim.status = 'playing';
      if (sim.isTutorial) {
        pushFeed(sim, '🎮 30 秒极地实机特训开始！按住空格加速滑行冲上跳台！', 'ally', 'lesson');
      } else {
        pushFeed(sim, `🚀 3v3 极地竞赛开跑！本局随机 Boss：【${sim.bossDef.name}】（${sim.bossDef.kindLabel}）`, 'warn', 'start');
      }
      pushEvent(sim, 'race_start', {});
    }
    return;
  }

  sim.time += dt;
  for (let i = sim.floats.length - 1; i >= 0; i--) {
    const f = sim.floats[i];
    f.age += dt; f.y += dt * 1.4;
    if (f.age >= f.life) sim.floats.splice(i, 1);
  }

  const teamOrder = sim.isTutorial ? ['blue'] : ['blue', 'red'];
  for (const teamId of teamOrder) {
    stepTeam(sim, sim.teams[teamId], enemyOf(sim, teamId), humanInput?.seats || teamId === 'blue' ? humanInput : null, dt);
    if (sim.status !== 'playing') break;
  }
  if (sim.isTutorial && sim.tutorial) {
    sim.tutorial.update(sim, humanInput, dt);
  }

  if (sim.status === 'playing' && sim.time >= sim.maxDuration) {
    const bScore = (sim.teams.blue.boss.maxHp - sim.teams.blue.boss.hp) + sim.teams.blue.leadZ * 10;
    const rScore = (sim.teams.red.boss.maxHp - sim.teams.red.boss.hp) + sim.teams.red.leadZ * 10;
    const winner = bScore >= rScore ? 'blue' : 'red';
    sim.status = winner === 'blue' ? 'won' : 'lost';
    sim.winner = winner;
    sim.finishReason = winner === 'blue' ? '时间到！蓝队综合进度领先获胜！' : '时间到！红队综合进度领先获胜！';
    pushEvent(sim, 'match_end', { winner });
  }
}

function stepTeam(sim, team, enemy, humanInput, dt) {
  const map = sim.map;
  const boss = team.boss;
  const bossStart = map.bossStart || BOSS_ARENA_START;

  for (let i = team.vfx.length - 1; i >= 0; i--) {
    team.vfx[i].age += dt;
    if (team.vfx[i].age >= team.vfx[i].life) team.vfx.splice(i, 1);
  }

  const alive = team.members.filter(m => !m.dead && !m.tutStandby);
  if (!alive.length) return;
  let maxZ = -Infinity, minZ = Infinity;
  for (const m of alive) {
    if (m.z > maxZ) maxZ = m.z;
    if (m.z < minZ) minZ = m.z;
  }
  team.leadZ = maxZ;

  // Individual Boss Arena entry at z = bossStart (1800m in 3v3, 240m in 30s tutorial):
  // first vanguard spawns Boss while teammates racing behind NEVER get forcibly pulled!
  for (const m of alive) {
    if (!m.inBossArena && m.z >= bossStart) {
      m.inBossArena = true;
      if (!team.inBoss) {
        team.inBoss = true;
        team.bossEnteredAt = sim.time;
        boss.z = m.z + 22;
        boss.x = 0;
        pushFeed(sim, `🔥 ${m.name} 率先冲破极光决战门！【${boss.def.name}】现身迎战！`, team.id === 'blue' ? 'ally' : 'enemy', 'arena',team.id,m.name);
        pushEvent(sim, 'boss_enter', { teamId: team.id, memberId: m.id });
      } else {
        pushFeed(sim, `⚔️ ${m.name} 冲破极光决战门，驰援加入 Boss 战！`, team.id === 'blue' ? 'ally' : 'enemy', 'arena',team.id,m.name);
      }
    }
  }

  const racers = alive.filter(m => !m.inBossArena);
  const fighters = alive.filter(m => m.inBossArena);

  // Advance Blacktide Collapse Wall behind remaining racers (disabled in 30s interactive tutorial!)
  if (racers.length > 0 && !sim.isTutorial) {
    let minRacerZ = Infinity;
    for (const r of racers) if (r.z < minRacerZ) minRacerZ = r.z;
    const wallSpeed = 5.5 + Math.min(1.5, sim.time * .005);
    const catchup = Math.max(0, (minRacerZ - 36) - team.collapseZ) * .35;
    team.collapseZ = Math.min(bossStart - 6, team.collapseZ + (wallSpeed + catchup) * dt);
  }
  if (team.inBoss && fighters.length > 0) {
    let leadFighterZ = -Infinity;
    for (const f of fighters) if (f.z > leadFighterZ) leadFighterZ = f.z;
    const baseCruise = boss.weakTimer > 0 ? 4.8 : (boss.transitioning ? 7.6 : 6.6);
    // Slightly gentler cruise while teammates are still racing to arrive so reinforcements catch up naturally
    const bossCruise = racers.length > 0 ? baseCruise * .78 : baseCruise;
    const desiredBossZ = leadFighterZ + 20.5;
    boss.z += (bossCruise + clamp((desiredBossZ - boss.z) * 1.4, -2.5, 4.5)) * dt;
    boss.targetX = Math.sin(sim.time * .55 * (boss.def.speedMult || 1.0) + (team.id === 'red' ? 1.8 : 0)) * (boss.phase >= 2 ? 6.2 : 4.2);
    boss.x += (boss.targetX - boss.x) * Math.min(1, dt * 1.8 * (boss.def.speedMult || 1.0));
    if (racers.length === 0 && !sim.isTutorial) team.collapseZ = boss.z - 42;
  }

  // Blacktide Meteor Curse periodic asteroid rings + coin theft (works in BOTH race and Boss!)
  if (sim.time < team.meteorCurseUntil) {
    team.meteorTick -= dt;
    if (team.meteorTick <= 0) {
      team.meteorTick = 1.05;
      const target = alive[Math.floor(sim.rng() * alive.length)];
      const lane = map.laneAt(target.z + 9);
      team.hazards.push({
        id: team.nextHazardId++, age: 0, kind: 'ring', subtype: 'oil_mine',
        x: clamp(target.x + (sim.rng() - .5) * 4.2, lane.x - lane.halfWidth + 2, lane.x + lane.halfWidth - 2),
        z: target.z + 9.5, r: 2.35, dmg: 8, oil: 12, warn: 1.1, active: .4, life: 1.5,
      });
      // Siphon 4 coins from victim team -> enemy caster!
      let stolen = 0;
      for (const v of alive) {
        const take = Math.min(v.coins, 2);
        v.coins -= take; stolen += take;
        if (stolen >= 4) break;
      }
      if (stolen > 0) {
        const thief = enemy.members.find(em => em.id === team.meteorCasterId && !em.dead) || enemy.members.find(em => !em.dead);
        if (thief) addCoins(thief, stolen, sim);
      }
    }
  }

  // Seg 3 Finale (1650-1800m): Early Boss Remote Strike Telegraphs for racers approaching the Boss gate!
  const lateRacers = sim.isTutorial ? [] : racers.filter(r => r.z >= 1650 && r.z < bossStart - 6);
  if (lateRacers.length > 0) {
    team.earlyBossCd -= dt;
    if (team.earlyBossCd <= 0) {
      team.earlyBossCd = 3.2;
      const lead = lateRacers.slice().sort((a, b) => b.z - a.z)[0];
      const fz = Math.min(bossStart - 4, lead.z + 13);
      const lane = map.laneAt(fz);
      team.hazards.push({
        id: team.nextHazardId++, age: 0, kind: 'ring', subtype: 'bomb',
        x: clamp(lead.x + (sim.rng() - .5) * 4.0, lane.x - lane.halfWidth + 2.2, lane.x + lane.halfWidth - 2.2),
        z: fz, r: 2.55, dmg: 11, oil: 10, warn: 1.35, active: .42, life: 1.8,
      });
    }
  }

  // Step each penguin member
  for (const m of team.members) {
    if (m.dead || m.tutStandby) continue;
    m.fireCd = Math.max(0, m.fireCd - dt);
    m.gearCd = Math.max(0, m.gearCd - dt);
    m.grazeCd = Math.max(0, m.grazeCd - dt);
    m.damageFlash = Math.max(0, m.damageFlash - dt);

    m.ultCharge = Math.min(100, m.ultCharge + dt * (m.inBossArena ? 1.65 : 1.15));
    if (m.passives.auroraThunder && m.inBossArena && !boss.purified) {
      m.passives.thunderCd -= dt;
      if (m.passives.thunderCd <= 0) {
        m.passives.thunderCd = 4.0;
        applyBossDamage(sim, team, m, 210, 1.1, '极光雷语', '#7afff0');
        team.vfx.push({ kind: 'thunder', x: boss.x, z: boss.z, age: 0, life: .45, color: '#7afff0' });
      }
    }

    if (m.ultActive > 0) {
      m.ultActive -= dt;
      m.ultTick += dt;
      const ult = m.hero.ult;
      if (m.inBossArena && !boss.purified) {
        if (ult.id === 'frost_aegis') {
          if (m.ultActive <= 0) {
            applyBossDamage(sim, team, m, ult.damageTotal, ult.shieldBreak, '冰墙共振', ult.color);
            team.vfx.push({ kind: 'aegis_burst', x: m.x, z: m.z, age: 0, life: .85, color: ult.color });
          }
        } else if (m.ultTick >= .25) {
          m.ultTick -= .25;
          const slices = Math.max(1, ult.duration / .25);
          const speedBoost = (ult.id === 'blade_dance' && m.sliding) ? 1.25 : 1.0;
          applyBossDamage(sim, team, m, (ult.damageTotal / slices) * speedBoost, ult.shieldBreak, '', ult.color);
          if (ult.id === 'crest_meteor') {
            for (const s of [-1, 1]) {
              spawnProjectile(sim, team, m, {
                x: m.x + s * 1.1, z: m.z + 1.2, vx: s * 5.5, vz: 42,
                damage: 0, shieldBreak: 0, homing: true, color: '#ffbe38', radius: .48, kind: 'meteor',
              });
            }
          } else if (ult.id === 'blade_dance') {
            spawnProjectile(sim, team, m, {
              x: m.x + Math.sin(sim.time * 12) * 1.4, z: m.z + 1.1, vx: 0, vz: 46,
              damage: 0, shieldBreak: 0, homing: true, color: '#6df5d8', radius: .44, kind: 'blade',
            });
          }
        }
      }
      if (m.ultActive < 0) m.ultActive = 0;
    }

    if (m.gearActive > 0) {
      m.gearActive -= dt;
      m.gearTick += dt;
      if (m.gear.id === 'hydro_beam' && m.inBossArena && !boss.purified && m.gearTick >= .20) {
        m.gearTick -= .20;
        applyBossDamage(sim, team, m, m.gear.damage / (m.gear.duration / .20), m.gear.shieldBreak, '', m.gear.color);
      }
      if (m.gearActive < 0) m.gearActive = 0;
    }

    const input = m.isHuman ? (humanInput?.seats?.[m.id] || humanInput || {}) : computeAIInput(sim, team, enemy, m, dt);
    if (m.isHuman && input.fire) fireIceShard(sim, m, input.aimYaw || 0);

    // Terrain lookup now accounts for laterally moving ice floes!
    m.terrain = map.terrainAt(m.x, m.z, sim.time);
    const snagged = sim.time < m.snagUntil && sim.time >= m.stampedeUntil;
    const stampeding = sim.time < m.stampedeUntil;
    const isWater = m.terrain === 'water' && !m.airborne;

    let slipstream = 1.0;
    for (const a of team.members) {
      if (a.id !== m.id && !a.dead && a.species === 'gentoo' && a.z > m.z && a.z - m.z < 11 && Math.abs(a.x - m.x) < 2.8) {
        slipstream = 1.08; break;
      }
    }
    let emperorAura = 1.0;
    for (const a of team.members) {
      if (a.id !== m.id && !a.dead && a.species === 'emperor' && Math.hypot(a.x - m.x, a.z - m.z) < 9.5) {
        emperorAura = .55; break;
      }
    }
    // High-speed Aurora Slipstream Catchup (2.4x) for late-arriving teammates who crossed 1800m while Boss moved far ahead!
    if (m.inBossArena) {
      if (!m.bossCatchup && m.z < boss.z - 52) {
        m.bossCatchup = true;
        pushFloat(sim, team.id, m.x, 2.2, m.z, '⚡ 极光驰援高速汇合！', '#ffe868', m.isHuman);
      } else if (m.bossCatchup && m.z >= boss.z - 32) {
        m.bossCatchup = false;
      }
    } else {
      m.bossCatchup = false;
    }
    const catchupMult = m.bossCatchup ? 2.42 : ((m.inBossArena && m.z < boss.z - 28) ? 1.48 : 1.0);

    m.slideLocked = false;
    m.energy = 100;
    const wantSlide = !!input.slide && !isWater && !m.airborne && !snagged;
    m.sliding = wantSlide;

    let baseSpeed = isWater
      ? 6.9 * m.hero.stats.swimBonus
      : (wantSlide ? 8.9 * m.hero.stats.iceBonus : 6.4 * m.hero.stats.iceBonus);

    if (sim.time < m.boostUntil) baseSpeed += m.boostSpeed;
    if (stampeding) baseSpeed += 2.6;
    if (sim.time < m.oilBuffUntil) baseSpeed += 2.2;
    if (sim.time < team.touristCurseUntil) baseSpeed *= .76;
    if (sim.time < m.freezeUntil) baseSpeed *= .30; // Enemy Absolute Zero!
    if (m.oil > 10 && m.hero.stats.oilResist > 0) baseSpeed *= (1 - (m.oil / 100) * .28);
    if (snagged) baseSpeed *= .18;
    baseSpeed *= slipstream * catchupMult;

    const forwardInput = clamp(input.z ?? 0, -0.5, 1.0);
    const autoPush = m.inBossArena ? 0.62 : 0.44;
    const effZ = clamp(Math.max(autoPush, forwardInput), -0.35, 1.0);
    const effX = clamp(input.x ?? 0, -1, 1);

    const lateralSpeed = baseSpeed * (wantSlide ? .94 * m.hero.stats.turnBonus : .88);
    const targetVx = effX * lateralSpeed;
    const targetVz = effZ * baseSpeed;
    const accel = m.airborne ? 4.5 : (wantSlide ? 8.5 : 13.0);
    m.vx += (targetVx - m.vx) * Math.min(1, dt * accel);
    m.vz += (targetVz - m.vz) * Math.min(1, dt * accel);

    // Seg 1 Pulling Ocean Plastic Vortices (tangential swirl + inward pull unless airborne!)
    if (!m.inBossArena && !m.airborne) {
      for (const v of map.vortices) {
        const dx = v.x - m.x, dz = v.z - m.z;
        const d = Math.hypot(dx, dz);
        if (d < v.radius && d > .35) {
          const str = (1 - d / v.radius) * v.pull;
          const nx = dx / d, nz = dz / d;
          m.vx += (nx * str - nz * str * .55) * dt * 2.2;
          m.vz += (nz * str + nx * str * .55) * dt * 1.4;
        }
      }
    }

    // Blizzard wind push on Segment 3
    const wind = map.windAt(sim.time, m.z);
    if (wind.strength > 0 && !map.isBehindShelter(m.x, m.z)) {
      m.vx -= wind.strength * 2.8 * dt;
      m.vz -= wind.strength * 1.4 * dt;
      m.hp = Math.max(1, m.hp - wind.strength * 2.2 * m.hero.stats.coldResist * emperorAura * dt);
    }

    // 3D Auto High-Speed Jump Ramps Physics!
    if (!m.inBossArena && !m.airborne && m.y <= .12 && (sim.time - m.lastRampAt > 1.2)) {
      for (const rp of map.ramps) {
        if (Math.abs(m.x - rp.x) <= rp.width * .62 && Math.abs(m.z - rp.z) <= rp.length * .54) {
          const speedScale = 0.86 + 0.24 * clamp(m.vz / 9.5, 0, 1);
          m.vy = rp.launchVy * speedScale;
          m.y = 0.28;
          m.airborne = true;
          m.lastRampAt = sim.time;
          m.boostUntil = Math.max(m.boostUntil, sim.time + 2.2);
          m.boostSpeed = Math.max(m.boostSpeed, rp.launchBoost);
          m.vz = Math.max(m.vz, 13.5);
          team.vfx.push({ kind: 'ramp_launch', x: rp.x, z: rp.z, age: 0, life: .85, color: rp.isAurora ? '#6effdc' : '#7cf2ff' });
          pushFloat(sim, team.id, m.x, 2.2, m.z, '🚀 极速腾空飞跃！', '#86f6ff', m.isHuman);
          if (m.isHuman) pushEvent(sim, 'jump_ramp', { id: rp.id });
          break;
        }
      }
    }
    if (m.airborne || m.y > 0) {
      m.vy -= 21.5 * dt;
      m.y += m.vy * dt;
      if (m.y <= 0) {
        m.y = 0; m.vy = 0; m.airborne = false;
        team.vfx.push({ kind: 'pop', x: m.x, z: m.z, age: 0, life: .42, color: '#d4fbff' });
      }
    }

    let nextX = m.x + m.vx * dt;
    let nextZ = Math.max(2, m.z + m.vz * dt);

    // Tourist gate barrier (airborne penguins vault right over!)
    if (m.y < 1.2) {
      for (const g of map.touristGates) {
        if (Math.abs(nextZ - g.z) < 1.4 && m.z <= g.z - .4 && map.isGateBlocked(g, sim.time, team.touristCurseUntil)) {
          nextZ = g.z - 1.4;
          m.vz = 0;
        }
      }
    }
    // Forking Split Islands collision (smooth elliptical push-out)
    for (const sp of map.splits) {
      const dx = nextX - sp.x, dz = nextZ - sp.z;
      const nx = dx / (sp.rx + .85), nz = dz / (sp.rz + .85);
      const d2 = nx * nx + nz * nz;
      if (d2 < 1 && d2 > 1e-6) {
        const sc = 1 / Math.sqrt(d2);
        nextX = sp.x + dx * sc; nextZ = sp.z + dz * sc;
      }
    }
    // Shelter rock collision
    for (const s of map.shelters) {
      const dx = nextX - s.x, dz = nextZ - s.z;
      const nx = dx / (s.rx + .65), nz = dz / (s.rz + .65);
      const d2 = nx * nx + nz * nz;
      if (d2 < 1 && d2 > 1e-6) {
        const sc = 1 / Math.sqrt(d2);
        nextX = s.x + dx * sc; nextZ = s.z + dz * sc;
      }
    }

    const lane = map.laneAt(nextZ);
    const margin = lane.halfWidth - .95;
    nextX = clamp(nextX, lane.x - margin, lane.x + margin);
    // In 30s tutorial, hold gently right before the 240m Aurora Gate until player finishes buying & casting a card!
    if (sim.isTutorial && m.isHuman && sim.tutorial && sim.tutorial.state.stage < 3 && nextZ > bossStart - 10) {
      nextZ = bossStart - 10;
      m.vz = Math.min(m.vz, 1.5);
    }
    if (m.inBossArena && nextZ > boss.z - 5.5) nextZ = boss.z - 5.5;

    m.x = nextX; m.z = nextZ;
    m.speed = Math.hypot(m.vx, m.vz);
    m.moving = m.speed > .35;
    if (m.moving) m.heading = Math.atan2(m.vx, Math.max(.2, m.vz));

    // Aerial Krill Arcs & Airborne Card Crates (only collectable while airborne!)
    if (!m.inBossArena && m.y > .55) {
      for (const ap of map.airPickups) {
        if (team.airPickedIds.has(ap.id)) continue;
        if (Math.hypot(m.x - ap.x, m.z - ap.z) <= ap.r + 1.55 && Math.abs((m.y + .9) - ap.y) <= 2.3) {
          team.airPickedIds.add(ap.id);
          const gain = addCoins(m, ap.coins, sim);
          m.ultCharge = Math.min(100, m.ultCharge + (ap.givesCard ? 10 : 5));
          if (ap.givesCard) grantRandomCard(sim, m, true);
          team.vfx.push({ kind: 'pop', x: ap.x, z: ap.z, age: 0, life: .5, color: ap.givesCard ? '#ffe458' : '#7ef4ff' });
          pushFloat(sim, team.id, ap.x, ap.y + .6, ap.z, ap.givesCard ? `✈️ 空中卡箱 +${gain}币！` : `✈️ +${gain}币`, '#ffe878', ap.givesCard);
          if (m.isHuman) pushEvent(sim, 'fish', {});
        }
      }
    }

    // 4 Global Contested Team Airdrop Supply Beacons (Blue vs Red race!)
    if (!m.inBossArena) {
      for (const ap of map.airdropPoints) {
        if (sim.claimedAirdrops.has(ap.id)) continue;
        if (Math.hypot(m.x - ap.x, m.z - ap.z) <= 4.0) claimAirdrop(sim, team, m, ap);
      }
    }

    // Checkpoints first-pass bonus
    for (const cp of map.checkpoints) {
      if (!team.passedCheckpoints.has(cp.id) && m.z >= cp.z) {
        team.passedCheckpoints.add(cp.id);
        const gain = addCoins(m, cp.bonus, sim);
        for (const a of team.members) if (!a.dead) a.hp = Math.min(a.maxHp, a.hp + 16);
        pushFloat(sim, team.id, m.x, 2.4, m.z, `检查点 +${gain}币！`, '#94ffdc', true);
        pushFeed(sim, `🏁 ${m.name} 率先突破【${cp.name}】，斩获领跑赏金 +${gain} 币！`, 'ally', 'checkpoint',team.id,m.name,gain);
      }
    }

    // Boost gates
    for (const g of map.boostGates) {
      if (Math.abs(m.z - g.z) < 1.6 && Math.abs(m.x - g.x) < g.width * .55 && sim.time > m.boostUntil - .6) {
        m.boostUntil = sim.time + g.duration;
        m.boostSpeed = Math.max(m.boostSpeed, g.boost);
        addCoins(m, 8, sim);
        if (m.isHuman) pushEvent(sim, 'boost', {});
      }
    }

    // Fishes
    const checkFish = f => {
      if (team.caughtFishes.has(f.id)) return;
      if (m.y < 1.2 && Math.hypot(m.x - f.x, m.z - f.z) <= 2.3) {
        team.caughtFishes.add(f.id);
        m.stats.fishesCaught++;
        const gain = addCoins(m, f.coins, sim);
        m.energy = Math.min(100, m.energy + f.energy);
        m.hp = Math.min(m.maxHp, m.hp + 7);
        m.ultCharge = Math.min(100, m.ultCharge + 4);
        if (m.passives.krillSpirit) m.passives.krillStacks = Math.min(15, m.passives.krillStacks + 1);
        pushFloat(sim, team.id, f.x, 1.5, f.z, `+${gain}币`, '#ffe680');
        if (m.isHuman) pushEvent(sim, 'fish', {});
      }
    };
    if (!m.inBossArena) {
      for (const f of map.fishes) checkFish(f);
    } else {
      for (const p of map.canyonPickupsNear(m.z - 12, m.z + 18)) {
        if (p.kind === 'fish') checkFish(p);
      }
    }

    // Static targets & iceblocks (Emperor Stampede smashes obstacles cleanly!)
    for (const t of map.targets) {
      if (team.brokenTargets.has(t.id)) continue;
      if (t.kind !== 'iceblock' && t.kind !== 'barrel' && Math.hypot(m.x - t.x, m.z - t.z) <= t.r + 1.05) {
        breakTarget(sim, team, m, t);
      } else if ((t.kind === 'iceblock' || t.kind === 'barrel') && m.y < 1.2 && Math.hypot(m.x - t.x, m.z - t.z) <= t.r + .82) {
        if (!stampeding) hurtMember(sim, team, m, 9, '撞击障碍');
        breakTarget(sim, team, m, t);
      }
    }

    // Ramming Fleeing King Krill directly while close (or Stampeding)
    if (!m.inBossArena) {
      for (const mt of map.movingTargets) {
        if (team.brokenMovingIds.has(mt.id)) continue;
        const pos = map.movingTargetPos(mt, sim.time);
        if (Math.hypot(m.x - pos.x, m.z - pos.z) <= mt.r + 1.05) hitMovingTarget(sim, team, m, mt, stampeding ? 999 : 28);
      }
    }

    // Dynamic Front-Half Hazards & Graze Detection!
    if (!m.inBossArena) {
      // A. Cave Falling Icicles
      for (const ic of map.fallingIcicles) {
        if (Math.abs(m.z - ic.z) > 6.5) continue;
        const st = map.icicleState(ic, sim.time);
        if (!st.active) continue;
        const d = Math.hypot(m.x - ic.x, m.z - ic.z);
        const cycKey = `ic_${ic.id}_${Math.floor((sim.time + ic.phase) / ic.period)}_${m.id}`;
        if (d <= ic.r + .65) {
          if (!team.hazardCyclesHit.has(cycKey)) {
            team.hazardCyclesHit.set(cycKey, true);
            if (stampeding) { addCoins(m, 18, sim); pushFloat(sim, team.id, ic.x, 2.2, ic.z, '军团撞碎落冰 +18币', '#ffe866'); }
            else hurtMember(sim, team, m, ic.dmg, '冰洞落冰');
          }
        } else if (d <= ic.r + 2.45) {
          awardGraze(sim, team, m, '冰锥擦弹');
        }
      }

      // B. Drifting Chain-Explosive Red Oil Barrels
      for (const eb of map.explosiveBarrels) {
        if (team.explodedBarrelIds.has(eb.id)) continue;
        if (Math.abs(m.z - eb.z) > 5.5) continue;
        const pos = map.barrelPos(eb, sim.time);
        const d = Math.hypot(m.x - pos.x, m.z - pos.z);
        if (m.y < 1.05 && d <= eb.r + .78) {
          if (stampeding) {
            explodeBarrel(sim, team, m, eb, true);
          } else {
            explodeBarrel(sim, team, m, eb, false);
            hurtMember(sim, team, m, 13, '易爆油桶');
            if (m.hero.stats.oilResist > 0) m.oil = clamp(m.oil + 34 * m.hero.stats.oilResist, 0, 100);
          }
        } else if (d > eb.r + .78 && d <= eb.r + 2.25 && m.z > eb.z - .4) {
          awardGraze(sim, team, m, '油桶擦弹');
        }
      }

      // C. Sweeping Hot Steam / Oil Jets in Sunken Tanker Passage
      for (const sj of map.steamJets) {
        if (Math.abs(m.z - sj.z) > 5.0) continue;
        const st = map.steamJetState(sj, sim.time);
        const cycKey = `sj_${sj.id}_${Math.floor((sim.time + sj.phase) / sj.period)}_${m.id}`;
        if (st.active && m.y < 1.15) {
          if (Math.abs(m.z - sj.z) <= sj.depth * .55 && Math.abs(m.x - sj.x) <= sj.width * .5) {
            if (!team.hazardCyclesHit.has(cycKey)) {
              team.hazardCyclesHit.set(cycKey, true);
              if (!stampeding) {
                hurtMember(sim, team, m, sj.dmg, '蒸汽黑油浪');
                if (m.hero.stats.oilResist > 0) m.oil = clamp(m.oil + sj.oil * m.hero.stats.oilResist, 0, 100);
              }
            }
          } else if (Math.abs(m.z - sj.z) <= sj.depth * .55 + 1.8) {
            awardGraze(sim, team, m, '蒸汽擦弹');
          }
        } else if (st.active && m.y >= 1.15 && Math.abs(m.z - sj.z) <= sj.depth * .6) {
          awardGraze(sim, team, m, '腾空飞越');
        }
      }

      // D. Rolling Avalanche Snowballs on Seg 3 Ridge
      for (const sb of map.snowballs) {
        if (Math.abs(m.z - sb.z) > 5.5) continue;
        const st = map.snowballState(sb, sim.time);
        if (!st.active) continue;
        const d = Math.hypot(m.x - st.x, m.z - sb.z);
        const cycKey = `sb_${sb.id}_${Math.floor((sim.time + sb.phase) / sb.period)}_${m.id}`;
        if (m.y < 1.25 && d <= sb.radius + .75) {
          if (!team.hazardCyclesHit.has(cycKey)) {
            team.hazardCyclesHit.set(cycKey, true);
            if (stampeding) { addCoins(m, 20, sim); pushFloat(sim, team.id, st.x, 2.2, sb.z, '军团撞碎雪球 +20币', '#ffe866'); }
            else {
              hurtMember(sim, team, m, sb.dmg, '雪崩滚雪球');
              m.vx += sb.dir * 5.2;
            }
          }
        } else if (d <= sb.radius + 2.55) {
          awardGraze(sim, team, m, '雪球擦弹');
        }
      }
    }

    // Ground/water hazards during race (skipped when airborne!)
    if (m.y < .85) {
      for (const p of map.plastics) {
        const dx = (m.x - p.x) / p.rx, dz = (m.z - p.z) / p.rz;
        if (dx * dx + dz * dz <= 1 && !stampeding) m.vz *= Math.pow(.84, dt * 8);
      }
      for (const n of map.nets) {
        const dx = (m.x - n.x) / n.rx, dz = (m.z - n.z) / n.rz;
        if (dx * dx + dz * dz <= 1 && !stampeding && sim.time > m.snagUntil + 2.5 && sim.time >= m.invulnUntil) {
          m.snagUntil = sim.time + 1.4;
          if (m.isHuman) pushEvent(sim, 'snag', {});
        }
      }
      for (const o of map.oilPools) {
        if (team.clearedOilIds.has(o.id)) continue;
        const dx = (m.x - o.x) / o.rx, dz = (m.z - o.z) / o.rz;
        if (dx * dx + dz * dz <= 1) {
          if (m.hero.stats.oilResist === 0) {
            m.oilBuffUntil = Math.max(m.oilBuffUntil, sim.time + 3.0);
          } else if (sim.time >= m.invulnUntil) {
            m.oil = clamp(m.oil + 26 * m.hero.stats.oilResist * dt, 0, 100);
          }
        }
      }
      for (const fl of map.floes) {
        if (!fl.cleanPad) continue;
        const dx = (m.x - fl.x) / fl.rx, dz = (m.z - fl.z) / fl.rz;
        if (dx * dx + dz * dz <= 1 && m.oil > 0) m.oil = Math.max(0, m.oil - 55 * dt);
      }
    }

    m.nearRescueId = null;
    for (const r of map.rescues) {
      if (!team.rescuedIds.has(r.id) && Math.hypot(m.x - r.x, m.z - r.z) <= 5.4) {
        m.nearRescueId = r.id; break;
      }
    }

    const oilDrain = (m.oil / 100) * 1.1;
    const chillDrain = sim.time < team.chillUntil ? 2.4 : 0;
    const waterDrain = isWater ? .28 : 0;
    const totalDrain = (oilDrain + chillDrain + waterDrain) * m.hero.stats.coldResist * emperorAura;
    if (totalDrain > 0) hurtMember(sim, team, m, totalDrain * dt, '寒冷');
    if (sim.time - m.lastHitAt > 3.4 && sim.time >= team.chillUntil && m.hp < m.maxHp) {
      m.hp = Math.min(m.maxHp, m.hp + 4.4 * dt);
    }
    if (m.oil > 0) m.oil = Math.max(0, m.oil - 3.2 * dt);

    if (!m.inBossArena) {
      if (!sim.isTutorial && m.z < team.collapseZ + 1.5) {
        m.z = team.collapseZ + 1.5;
        m.vz = Math.max(m.vz, 7.5);
        hurtMember(sim, team, m, 9 * dt, '黑潮追击');
      }
    } else if (racers.length === 0 && !sim.isTutorial && m.z < boss.z - 40.5) {
      m.z = Math.max(bossStart + 2, boss.z - 40.5);
      m.vz = Math.max(m.vz, 7.5);
      hurtMember(sim, team, m, 9 * dt, '黑潮追击');
    } else if (m.z < bossStart + 1.5) {
      m.z = bossStart + 1.5;
    }
  }

  // --- Update Projectiles ---
  for (let i = team.projectiles.length - 1; i >= 0; i--) {
    const p = team.projectiles[i];
    p.life -= dt;
    if (p.homing && team.inBoss && !boss.purified) {
      const dx = boss.x - p.x, dz = boss.z - p.z, m = Math.hypot(dx, dz) || 1;
      const spd = Math.hypot(p.vx, p.vz) || 44;
      p.vx += ((dx / m) * spd - p.vx) * Math.min(1, dt * 10);
      p.vz += ((dz / m) * spd - p.vz) * Math.min(1, dt * 10);
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;

    let hit = false;
    const owner = team.members.find(m => m.id === p.ownerId) || team.members[0];

    if (owner.inBossArena && team.inBoss && !boss.purified) {
      // Interactive Boss hazard counterplay: shoot redtide/jelly coin bubbles or ghost trawl wall buoys!
      for (let hi = team.hazards.length - 1; hi >= 0; hi--) {
        const hz = team.hazards[hi];
        if (hz.kind === 'orb' && hz.shootable && Math.hypot(p.x - hz.x, p.z - hz.z) <= hz.r + p.radius + .85) {
          const rw = addCoins(owner, hz.rewardCoins || 20, sim);
          owner.ultCharge = Math.min(100, owner.ultCharge + 5);
          team.vfx.push({ kind: 'pop', x: hz.x, z: hz.z, age: 0, life: .52, color: '#ffe458' });
          pushFloat(sim, team.id, hz.x, 2.1, hz.z, `💥 击破 +${rw}币！`, '#ffe868', owner.isHuman);
          team.hazards.splice(hi, 1);
          hit = true; break;
        }
        if (hz.kind === 'wave' && hz.buoyBreak && !hz.buoyBroken && Math.abs(p.z - hz.z) <= 1.8 + p.radius) {
          const bL = hz.gapX - hz.gapW * .5, bR = hz.gapX + hz.gapW * .5;
          if (Math.abs(p.x - bL) <= 1.8 || Math.abs(p.x - bR) <= 1.8) {
            hz.buoyBroken = true;
            hz.gapW += 2.8;
            const rw = addCoins(owner, 18, sim);
            team.vfx.push({ kind: 'pop', x: p.x, z: hz.z, age: 0, life: .55, color: '#58ffaa' });
            pushFloat(sim, team.id, p.x, 2.2, hz.z, `💥 浮标击碎！缺口扩大 +${rw}币`, '#78ffbe', owner.isHuman);
            hit = true; break;
          }
        }
      }
      if (!hit && Math.hypot(p.x - boss.x, p.z - boss.z) <= 5.2 + p.radius) {
        if (p.damage > 0) applyBossDamage(sim, team, owner, p.damage, p.shieldBreak);
        team.vfx.push({ kind: 'hit', x: p.x, z: p.z, age: 0, life: .34, color: p.color });
        hit = true;
      }
    }
    // Check front-half moving targets (King Krill), explosive barrels & contested airdrops!
    if (!hit && !owner.inBossArena) {
      for (const mt of map.movingTargets) {
        if (team.brokenMovingIds.has(mt.id)) continue;
        const pos = map.movingTargetPos(mt, sim.time);
        if (Math.hypot(p.x - pos.x, p.z - pos.z) <= mt.r + p.radius + .75) {
          hitMovingTarget(sim, team, owner, mt, Math.max(18, p.damage));
          hit = true; break;
        }
      }
      if (!hit) {
        for (const eb of map.explosiveBarrels) {
          if (team.explodedBarrelIds.has(eb.id)) continue;
          const pos = map.barrelPos(eb, sim.time);
          if (Math.hypot(p.x - pos.x, p.z - pos.z) <= eb.r + p.radius + .75) {
            explodeBarrel(sim, team, owner, eb, true);
            hit = true; break;
          }
        }
      }
      if (!hit) {
        for (const ap of map.airdropPoints) {
          if (sim.claimedAirdrops.has(ap.id)) continue;
          if (Math.hypot(p.x - ap.x, p.z - ap.z) <= 2.2 + p.radius) {
            claimAirdrop(sim, team, owner, ap);
            hit = true; break;
          }
        }
      }
    }
    if (!hit) {
      const targetPool = owner.inBossArena ? map.canyonPickupsNear(p.z - 6, p.z + 6).filter(k => k.kind !== 'fish') : map.targets;
      for (const t of targetPool) {
        if (team.brokenTargets.has(t.id)) continue;
        if (Math.hypot(p.x - t.x, p.z - t.z) <= t.r + p.radius + .55) {
          breakTarget(sim, team, owner, t);
          hit = true; break;
        }
      }
    }
    if (hit || p.life <= 0) team.projectiles.splice(i, 1);
  }

  // --- Update Boss AI ---
  if (team.inBoss && !boss.purified) {
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    if (boss.weakTimer > 0) boss.weakTimer = Math.max(0, boss.weakTimer - dt);
    if (boss.transitioning) {
      boss.transitionTimer -= dt;
      if (boss.transitionTimer <= 0) {
        boss.transitioning = false;
        if (boss.shield > 0) {
          boss.hp = Math.min(boss.maxHp, boss.hp + 900);
          boss.shield = 0;
        }
      }
    }
    const cadenceMult = (sim.time < boss.enragedUntil ? .72 : 1.0) * (boss.phase === 3 ? .78 : boss.phase === 2 ? .88 : 1.0);
    if (boss.weakTimer <= 0) {
      boss.attackCd -= dt;
      if (boss.attackCd <= 0) {
        spawnBossAttack(sim, team);
        boss.attackCd = (boss.transitioning ? 2.1 : 3.2) * cadenceMult;
      }
    }
  }

  // --- Update & Collide Active Telegraph Hazards (Boss Attacks + Meteor Curse + Early 1650m Boss Strikes!) ---
  for (let i = team.hazards.length - 1; i >= 0; i--) {
    const h = team.hazards[i];
    h.age += dt;
    if (h.kind === 'orb') { h.x += h.vx * dt; h.z += h.vz * dt; }
    else if (h.kind === 'wave') { h.z += h.vz * dt; }
    else if (h.kind === 'lane') { h.z = boss.z - 16; }

    const isActive = h.age >= h.warn && (h.active ? h.age <= h.warn + h.active : true);
    if (isActive) {
      for (const m of team.members) {
        if (m.dead) continue;
        if (h.bossOnly && !m.inBossArena) continue;
        const hitR = .85 * m.hero.stats.hitboxScale;
        let struck = false, grazed = false;
        if (h.kind === 'ring' || h.kind === 'orb') {
          const d = Math.hypot(m.x - h.x, m.z - h.z);
          if (d <= h.r + hitR && m.y < 1.35) struck = true;
          else if (d <= h.r + hitR + 1.55) grazed = true;
        } else if (h.kind === 'lane') {
          const dx = Math.abs(m.x - h.x);
          if (dx <= h.width * .5 + hitR && Math.abs(m.z - h.z) <= h.length * .5) struck = true;
          else if (dx <= h.width * .5 + hitR + 1.45) grazed = true;
        } else if (h.kind === 'wave') {
          if (Math.abs(m.z - h.z) <= 1.3 + hitR) {
            if (Math.abs(m.x - h.gapX) > h.gapW * .5) struck = true;
            else grazed = true;
          }
        }

        if (struck) {
          if (!h.hitSet) h.hitSet = new Set();
          if (!h.hitSet.has(m.id)) {
            h.hitSet.add(m.id);
            hurtMember(sim, team, m, h.dmg, boss.def.name);
            if (h.oil && m.hero.stats.oilResist > 0) m.oil = clamp(m.oil + h.oil * m.hero.stats.oilResist, 0, 100);
            else if (h.oil && m.hero.stats.oilResist === 0) m.oilBuffUntil = sim.time + 3.0;
            if (h.snag && sim.time >= m.invulnUntil) m.snagUntil = sim.time + h.snag;
            if (h.pushBack && sim.time >= m.invulnUntil) {
              m.vz = Math.max(-6, m.vz - h.pushBack);
              m.z = Math.max(bossStart + 1.5, m.z - h.pushBack * .18);
            }
          }
        } else if (grazed) {
          awardGraze(sim, team, m, '极限擦弹');
        }
      }
    }
    if (h.age >= h.life) team.hazards.splice(i, 1);
  }
}

// One room tick consists of two fixed physics steps. Clients consume the
// same accepted input frame as the server, including ability order and AI
// substitutions. No incidental browser timers or UI state enter the sim.
export function advanceRoom(sim, frame, phase = 0) {
  const seats = frame.seats || {};
  if (phase === 0) {
    for (const side of ['blue','red']) {
      for (const m of sim.teams[side].members) m.isHuman = !!seats[m.id];
    }
    sim.events.length = 0;
    for (const [id, kind, arg] of frame.actions || []) {
      const m = sim.teams[id?.startsWith('red-') ? 'red' : 'blue'].members.find(x => x.id === id);
      if (!m?.isHuman) continue;
      if (kind === 'buy' && Number.isInteger(arg) && arg >= 0 && arg < m.shop.length) buyShopCard(sim, m, arg);
      if (kind === 'cast' && Number.isInteger(arg) && arg >= 0 && arg < m.hand.length) castHandCard(sim, m, arg);
      if (kind === 'ult') triggerUlt(sim, m);
      if (kind === 'gear') triggerGear(sim, m);
      if (kind === 'rescue') triggerRescue(sim, m);
      if (kind === 'tactic') sendTacticSignal(sim, arg, m.teamId);
    }
  }
  const before = phase === 0 && sim.events.length ? [...sim.events] : null;
  stepRaceMatch(sim, { seats }, .025);
  if (before) sim.events.unshift(...before);
}

// Standardized match snapshot (ready for future WebSocket server serialization)
export function serializeRaceSnapshot(sim) {
  const packTeam = t => ({
    id: t.id, inBoss: t.inBoss, leadZ: Math.round(t.leadZ), collapseZ: Math.round(t.collapseZ),
    boss: { hp: t.boss.hp, maxHp: t.boss.maxHp, shield: t.boss.shield, phase: t.boss.phase, weak: t.boss.weakTimer > 0, transitioning: t.boss.transitioning },
    statuses: {
      sealed: sim.time < t.sealUntil,
      chilled: sim.time < t.chillUntil,
      warded: sim.time < t.wardUntil && t.wardCharges > 0,
      wardCharges: t.wardCharges,
      goldStorm: sim.time < t.goldStormUntil,
      meteorCurse: sim.time < t.meteorCurseUntil,
    },
    members: t.members.map(m => ({
      id: m.id, name: m.name, species: m.species, isHuman: m.isHuman, inBossArena: !!m.inBossArena,
      x: +m.x.toFixed(2), y: +m.y.toFixed(2), z: +m.z.toFixed(2), hp: Math.round(m.hp), maxHp: m.maxHp,
      ultCharge: Math.round(m.ultCharge), coins: m.coins, dead: m.dead, stats: { ...m.stats },
    })),
  });
  return {
    time: +sim.time.toFixed(2),
    status: sim.status,
    winner: sim.winner,
    bossId: sim.bossDef.id,
    mapId: sim.map.id,
    claimedAirdrops: [...sim.claimedAirdrops],
    blue: packTeam(sim.teams.blue),
    red: packTeam(sim.teams.red),
  };
}

// Compute match MVP across all 6 players for post-match scoreboard
export function computeRaceMVP(sim) {
  const all = [...sim.teams.blue.members, ...sim.teams.red.members];
  let best = all[0], bestScore = -1;
  for (const m of all) {
    const score = m.stats.bossDamage * 1.0 + m.totalCoins * 4 + m.stats.rescues * 350 + m.stats.cursesLanded * 180 + m.stats.counters * 240 + m.stats.airdrops * 260 + m.stats.grazes * 45 + (m.teamId === sim.winner ? 600 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return { member: best, score: Math.round(bestScore) };
}
