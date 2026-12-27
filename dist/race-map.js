// 3v3 Competitive Map Suite (8 Distinct 1800m + Infinite Boss Pursuit Canyon Maps):
// Polar Suite (3):
//   1. blacktide_rift          (黑潮裂谷)       -> Exclusive Boss: 黑潮钻舰 · 利维坦
//   2. aurora_labyrinth        (极光晶窟迷宫)   -> Exclusive Boss: 缠网巨鱿 · 幽触
//   3. volcanic_thermal        (南极火山温泉海) -> Exclusive Boss: 蚀油巨豹 · 斑影
// Global Ocean Suite (5, Milestone A + B):
//   4. emerald_coral_reef      (翡翠珊瑚大礁)   -> Exclusive Boss: 棘冠魔星 · 绯噬
//   5. golden_kelp_forest      (黄金海藻幽林)   -> Exclusive Boss: 森海巨螯 · 锈钳
//   6. abyssal_vent_city       (深渊热液遗城)   -> Exclusive Boss: 深渊掘鲸 · 矿噬 MK-IX
//   7. crimson_tide_scrap_port (绯红潮汐废港)   -> Exclusive Boss: 废港巨鸥 · 塑翼王
//   8. stormy_cape_good_hope   (风暴好望角)     -> Exclusive Boss: 雷暴蝠鲼 · 沧溟
// Pure deterministic math (zero DOM / zero Three.js), shared identically by simulation, AI, renderer & authoritative server.

export const RACE_MAP_LENGTH = 1800;
export const BOSS_ARENA_START = 1800;
export const TUTORIAL_ARENA_START = 240;

export const RACE_MAPS = [
  {
    id: 'blacktide_rift',
    themeGroup: 'polar',
    exclusiveBossId: 'drill_leviathan',
    name: '黑潮裂谷',
    tag: '均衡经典',
    desc: '冰海平衡、蓝冰秘洞落冰、塑料漩涡夺宝、半沉巨轮清油与雪崩滚雪球',
    accent: '#4de4ff',
    landmarkStyle: 'rift',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '破晓冰川 · 蓝冰秘洞', sky: '#6ebee8', water: '#147ca8', sun: '#ffd094', rim: '#ffbc72', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '翡翠群岛 · 漩涡塑海', sky: '#5bb8de', water: '#0d78a0', sun: '#fff5de', rim: '#78ccff', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '黑潮海峡 · 沉船炼狱', sky: '#3a5974', water: '#123952', sun: '#ffae7a', rim: '#ff6c38', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '极夜暴雪 · 崩塌冰脊', sky: '#315478', water: '#13496c', sun: '#b8dcf8', rim: '#78ccff', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '冰海追击大峡谷 · Boss决战', sky: '#1b3864', water: '#0b385c', sun: '#d2ecff', rim: '#5effdc', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'aurora_labyrinth',
    themeGroup: 'polar',
    exclusiveBossId: 'net_squid',
    name: '极光晶窟迷宫',
    tag: '高速滑行 · 7跳台',
    desc: '全极夜紫翠极光、三重晶簇岔路博弈、冰镜长廊与星瀑连环腾空大跳台',
    accent: '#78ffda',
    landmarkStyle: 'aurora',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '棱镜冰原 · 极光初现', sky: '#325a8c', water: '#105482', sun: '#c8ecff', rim: '#6effdc', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '晶簇迷宫 · 三重岔路', sky: '#254476', water: '#0e4874', sun: '#bfe8ff', rim: '#88f4ff', baseTerrain: 'ice' },
      { id: 2, startZ: 880, endZ: 1340, name: '冰镜回廊 · 落晶暗海', sky: '#223664', water: '#0c3a62', sun: '#b8dcff', rim: '#c47cff', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '星瀑跃谷 · 连环飞跃', sky: '#1d2d58', water: '#0a355a', sun: '#c4f2ff', rim: '#68ffdc', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '极光圣殿峡谷 · Boss决战', sky: '#18244e', water: '#092e52', sun: '#d6f4ff', rim: '#64ffe0', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'volcanic_thermal',
    themeGroup: 'polar',
    exclusiveBossId: 'oil_leopard',
    name: '南极火山温泉海',
    tag: '海泳爆破 · 10油桶',
    desc: '南极雪顶活火山、沸腾地热旋涡、黑曜石热泉水道与连环硫磺油桶清道',
    accent: '#ff8a48',
    landmarkStyle: 'volcanic',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '玄武暖泉 · 火山海岸', sky: '#6a7ea4', water: '#126486', sun: '#ffc88a', rim: '#ff8a4c', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '沸腾礁海 · 地热旋涡', sky: '#586888', water: '#125a72', sun: '#ffb876', rim: '#ff7c3a', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '黑曜海峡 · 熔岩热泉', sky: '#484864', water: '#184256', sun: '#ff9d62', rim: '#ff5c2e', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '冰火狭湾 · 蒸汽跃脊', sky: '#3c4a6e', water: '#124a68', sun: '#ffc488', rim: '#68e8ff', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '火海极光大峡谷 · Boss决战', sky: '#243058', water: '#0e3656', sun: '#ffdcb4', rim: '#ff884c', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'emerald_coral_reef',
    themeGroup: 'global',
    exclusiveBossId: 'crown_starfish',
    name: '翡翠珊瑚大礁',
    tag: '热带焦散 · 珊瑚穹拱',
    desc: '艳阳透彻浅海、白沙棕榈环礁、彩虹鹿角珊瑚拱门、荧光水母群与砗磲巨贝跳台',
    accent: '#28f0d8',
    landmarkStyle: 'coral',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '阳光浅礁 · 翡翠沙径', sky: '#46bce8', water: '#0ca8ba', sun: '#ffe3a8', rim: '#78ffea', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '鹿角拱廊 · 琉璃海湾', sky: '#34aedc', water: '#0b95a8', sun: '#ffedb8', rim: '#ff8cd8', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '水母花径 · 酸化赤礁', sky: '#347fa8', water: '#18788a', sun: '#ffd4a0', rim: '#ff64b8', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '砗磲飞瀑 · 彩霞环礁', sky: '#e69478', water: '#0f788c', sun: '#ffc884', rim: '#ff84b8', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '魔星珊瑚圣域 · Boss决战', sky: '#245880', water: '#0c6882', sun: '#ffdfb0', rim: '#ff5cb8', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'golden_kelp_forest',
    themeGroup: 'global',
    exclusiveBossId: 'kelp_kingcrab',
    name: '黄金海藻幽林',
    tag: '沧桑木栈 · 巨藻圣殿',
    desc: '丁达尔琥珀天光穿透34m摇曳巨藻林、古木幽灵藻网牌楼与红白复古灯塔群',
    accent: '#f4c048',
    landmarkStyle: 'kelp',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '琥珀栈道 · 巨藻门廊', sky: '#4e8a64', water: '#0e5848', sun: '#ffda7c', rim: '#98f2b8', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '沉锚海湾 · 幽灵藻网', sky: '#3a7254', water: '#0b4a3e', sun: '#ffc964', rim: '#78e8a8', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '灯塔迷雾 · 渔船遗礁', sky: '#2a5a4e', water: '#0d423a', sun: '#ffb852', rim: '#58f0b0', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '金光圣林 · 断桥飞跃', sky: '#587846', water: '#115242', sun: '#ffe082', rim: '#a8ff98', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '森海巨螯深庭 · Boss决战', sky: '#1e423c', water: '#0b3a34', sun: '#ffd478', rim: '#54f0a8', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'abyssal_vent_city',
    themeGroup: 'global',
    exclusiveBossId: 'abyss_drillwhale',
    name: '深渊热液遗城',
    tag: '深海霓虹 · 黑烟熔金',
    desc: '玄黑钛合金磁轨跑道、霓虹采矿管道拱廊、沸腾熔金黑烟囱与荧光管虫群',
    accent: '#4cf2ff',
    landmarkStyle: 'abyss',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '深渊前哨 · 磁轨启航', sky: '#0a1e34', water: '#041222', sun: '#6ee8ff', rim: '#ff4ca8', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '采矿管道 · 管虫磷渊', sky: '#08172c', water: '#03101e', sun: '#54e0ff', rim: '#ff8a2e', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '黑烟裂谷 · 熔金热喷', sky: '#181426', water: '#080e1c', sun: '#ff9638', rim: '#3ce8ff', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '晶矿廊道 · 磁浮跃迁', sky: '#0a1a36', water: '#040e1f', sun: '#72f0ff', rim: '#c45cff', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '热液遗城核心 · Boss决战', sky: '#061224', water: '#020b18', sun: '#5ef2ff', rim: '#ff7e28', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'crimson_tide_scrap_port',
    themeGroup: 'global',
    exclusiveBossId: 'scrap_albatross',
    name: '绯红潮汐废港',
    tag: '晚霞废港 · 9油漆桶',
    desc: '烈焰暮霞货柜码头、黄锈龙门吊摆荡货柜、半沉锈铁废货轮与9枚爆破油漆桶',
    accent: '#ff6e42',
    landmarkStyle: 'scrap_port',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '夕阳货柜码头 · 铁桥疾滑', sky: '#c44d38', water: '#6c2e28', sun: '#ffbe68', rim: '#ff5a3c', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '龙门吊货场 · 摆臂浮柜', sky: '#9e3b46', water: '#52232c', sun: '#ffa85c', rim: '#d84cff', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '废船干船坞 · 油漆爆破', sky: '#7c3448', water: '#3d202e', sun: '#ff8e48', rim: '#ff4c6e', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '绯红防波堤 · 钢桥逆光', sky: '#5a2b46', water: '#2f1c30', sun: '#ffd088', rim: '#ff6248', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '晚霞跨海桥峡谷 · Boss决战', sky: '#442240', water: '#281a2e', sun: '#ffb872', rim: '#ff485c', baseTerrain: 'mixed' },
    ],
  },
  {
    id: 'stormy_cape_good_hope',
    themeGroup: 'global',
    exclusiveBossId: 'tempest_manta',
    name: '风暴好望角',
    tag: '雷暴巨浪 · 极速冲浪',
    desc: '乌云压顶叉状闪电、漆黑海蚀石柱拱门、翠白卷浪跳台与穿透暴雨的古灯塔金光',
    accent: '#58d8ff',
    landmarkStyle: 'stormy_cape',
    segments: [
      { id: 0, startZ: 0, endZ: 420, name: '黑礁碎浪湾 · 卷浪跃迁', sky: '#203c4e', water: '#0f4e5c', sun: '#c8e4f4', rim: '#ffdf82', baseTerrain: 'ice' },
      { id: 1, startZ: 420, endZ: 880, name: '雷暴海蚀柱 · 天雷疾闪', sky: '#182b42', water: '#0d3f50', sun: '#dceaff', rim: '#a46cff', baseTerrain: 'water' },
      { id: 2, startZ: 880, endZ: 1340, name: '沉船漩涡海 · 惊涛怒涌', sky: '#14223a', water: '#0a3248', sun: '#c4d8ff', rim: '#52e8ff', baseTerrain: 'water' },
      { id: 3, startZ: 1340, endZ: 1800, name: '灯塔断崖绝海 · 金光领航', sky: '#1d3048', water: '#0c3c52', sun: '#ffe498', rim: '#ffbe48', baseTerrain: 'ice' },
      { id: 4, startZ: 1800, endZ: Infinity, name: '雷霆绝海峡谷 · Boss决战', sky: '#14223c', water: '#092e46', sun: '#d8eaff', rim: '#6cf0ff', baseTerrain: 'mixed' },
    ],
  },
];

export const MAP_BY_ID = Object.fromEntries(RACE_MAPS.map(m => [m.id, m]));
export const RACE_SEGMENTS = RACE_MAPS[0].segments;

export function segmentAt(z, segments = RACE_SEGMENTS) {
  for (let i = segments.length - 1; i >= 0; i--) {
    if (z >= segments[i].startZ) return segments[i];
  }
  return segments[0];
}

function makeLaneFn(mapId) {
  return function laneAt(z) {
    const rawCurve = z0 => {
      if (mapId === 'aurora_labyrinth') return Math.sin(z0 * .014) * 5.8 + Math.cos(z0 * .029) * 2.4;
      if (mapId === 'volcanic_thermal') return Math.sin(z0 * .0095) * 4.2 + Math.sin(z0 * .022) * 2.6;
      if (mapId === 'emerald_coral_reef') return Math.sin(z0 * .012) * 6.0 + Math.sin(z0 * .031) * 1.9;
      if (mapId === 'golden_kelp_forest') return Math.sin(z0 * .0105) * 5.0 + Math.cos(z0 * .024) * 2.8;
      if (mapId === 'abyssal_vent_city') return Math.sin(z0 * .0085) * 4.0 + Math.sin(z0 * .019) * 2.2;
      if (mapId === 'crimson_tide_scrap_port') return Math.sin(z0 * .0102) * 4.8 + Math.cos(z0 * .021) * 2.3;
      if (mapId === 'stormy_cape_good_hope') return Math.sin(z0 * .0135) * 5.6 + Math.sin(z0 * .028) * 2.5;
      return Math.sin(z0 * .011) * 4.8 + Math.sin(z0 * .026) * 2.1;
    };
    if (z >= BOSS_ARENA_START - 24) {
      const blend = Math.max(0, Math.min(1, (z - (BOSS_ARENA_START - 24)) / 32));
      const preW = 10.6;
      return { x: rawCurve(z) * (1 - blend), halfWidth: preW + (12.0 - preW) * blend };
    }
    const curve = rawCurve(z);
    if (mapId === 'aurora_labyrinth') {
      let halfWidth = 11.2;
      if (z >= 440 && z <= 860) halfWidth = 11.8;
      else if (z >= 940 && z <= 1065) halfWidth = 10.2 - Math.sin(((z - 940) / 125) * Math.PI) * 1.3;
      else if (z >= 1340 && z < 1685) halfWidth = 10.8 - Math.sin(Math.min(1, (z - 1340) / 345) * Math.PI) * 1.2;
      return { x: curve, halfWidth };
    }
    if (mapId === 'volcanic_thermal') {
      let halfWidth = 11.0;
      if (z > 420 && z <= 1340) halfWidth = 11.6;
      else if (z > 1340 && z < 1685) halfWidth = 10.4 - Math.sin(Math.min(1, (z - 1340) / 345) * Math.PI) * 1.4;
      return { x: curve, halfWidth };
    }
    if (mapId === 'emerald_coral_reef') {
      let halfWidth = 11.4;
      if (z > 420 && z <= 1280) halfWidth = 12.0;
      else if (z > 1340 && z < 1685) halfWidth = 10.9;
      return { x: curve, halfWidth };
    }
    if (mapId === 'golden_kelp_forest') {
      let halfWidth = 10.8;
      if (z > 420 && z <= 1340) halfWidth = 11.4;
      else if (z > 1340 && z < 1685) halfWidth = 10.4;
      return { x: curve, halfWidth };
    }
    if (mapId === 'abyssal_vent_city') {
      let halfWidth = 11.2;
      if (z > 880 && z <= 1340) halfWidth = 11.8;
      return { x: curve, halfWidth };
    }
    if (mapId === 'crimson_tide_scrap_port') {
      let halfWidth = 11.0;
      if (z > 420 && z <= 1340) halfWidth = 11.6;
      else if (z > 1340 && z < 1685) halfWidth = 10.6;
      return { x: curve, halfWidth };
    }
    if (mapId === 'stormy_cape_good_hope') {
      let halfWidth = 11.2;
      if (z > 420 && z <= 1340) halfWidth = 12.0;
      else if (z > 1340 && z < 1685) halfWidth = 10.5;
      return { x: curve, halfWidth };
    }
    let halfWidth = 10.8;
    if (z >= 198 && z <= 296) {
      halfWidth = 10.8 - Math.sin(((z - 198) / 98) * Math.PI) * 1.45;
    } else if (z > 420 && z <= 880) {
      halfWidth = 11.4;
    } else if (z > 880 && z <= 1340) {
      halfWidth = 10.6;
    } else if (z > 1340 && z < 1685) {
      halfWidth = 10.6 - Math.sin(Math.min(1, (z - 1340) / 345) * Math.PI) * 1.65;
    }
    return { x: curve, halfWidth };
  };
}

export const raceLaneAt = makeLaneFn('blacktide_rift');

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createRaceMap(seed = 20260403, mapId = 'blacktide_rift') {
  const def = MAP_BY_ID[mapId] || RACE_MAPS[0];
  const actualId = def.id;
  const seedXorMap = {
    blacktide_rift: 0,
    aurora_labyrinth: 0x51a9,
    volcanic_thermal: 0x9f33,
    emerald_coral_reef: 0x3c7d,
    golden_kelp_forest: 0x74e1,
    abyssal_vent_city: 0xab47,
    crimson_tide_scrap_port: 0xc5e3,
    stormy_cape_good_hope: 0xe71b,
  };
  const rng = makeRng(seed ^ (seedXorMap[actualId] || 0));
  const laneAt = makeLaneFn(actualId);
  const segments = def.segments;

  const boostGates = [];
  const targets = [];
  const fishes = [];
  const plastics = [];
  const nets = [];
  const oilPools = [];
  const touristGates = [];
  const rescues = [];
  const shelters = [];
  const floes = [];
  const splits = [];
  const fallingIcicles = [];
  const ramps = [];
  const airPickups = [];
  const vortices = [];
  const movingFloes = [];
  const movingTargets = [];
  const explosiveBarrels = [];
  const steamJets = [];
  const snowballs = [];
  const airdropPoints = [];

  let iceCave = { startZ: 204, endZ: 288 };
  let sunkenHullZone = { startZ: 1072, endZ: 1172 };

  const checkpointsByMap = {
    aurora_labyrinth: [
      { id: 0, z: 420, name: '晶簇迷宫入口', bonus: 45 },
      { id: 1, z: 880, name: '冰镜回廊入口', bonus: 55 },
      { id: 2, z: 1340, name: '星瀑跃谷入口', bonus: 65 },
      { id: 3, z: 1800, name: '极光圣殿之门', bonus: 90 },
    ],
    volcanic_thermal: [
      { id: 0, z: 420, name: '沸腾礁海入口', bonus: 45 },
      { id: 1, z: 880, name: '黑曜海峡入口', bonus: 55 },
      { id: 2, z: 1340, name: '冰火狭湾入口', bonus: 65 },
      { id: 3, z: 1800, name: '火海决战之门', bonus: 90 },
    ],
    emerald_coral_reef: [
      { id: 0, z: 420, name: '鹿角拱廊入口', bonus: 45 },
      { id: 1, z: 880, name: '水母花径入口', bonus: 55 },
      { id: 2, z: 1340, name: '砗磲飞瀑入口', bonus: 65 },
      { id: 3, z: 1800, name: '魔星珊瑚圣门', bonus: 90 },
    ],
    golden_kelp_forest: [
      { id: 0, z: 420, name: '沉锚海湾入口', bonus: 45 },
      { id: 1, z: 880, name: '灯塔迷雾入口', bonus: 55 },
      { id: 2, z: 1340, name: '金光圣林入口', bonus: 65 },
      { id: 3, z: 1800, name: '巨螯深庭之门', bonus: 90 },
    ],
    abyssal_vent_city: [
      { id: 0, z: 420, name: '采矿管道入口', bonus: 45 },
      { id: 1, z: 880, name: '黑烟裂谷入口', bonus: 55 },
      { id: 2, z: 1340, name: '晶矿廊道入口', bonus: 65 },
      { id: 3, z: 1800, name: '热液遗城圣门', bonus: 90 },
    ],
    crimson_tide_scrap_port: [
      { id: 0, z: 420, name: '龙门吊货场入口', bonus: 45 },
      { id: 1, z: 880, name: '废船干船坞入口', bonus: 55 },
      { id: 2, z: 1340, name: '绯红防波堤入口', bonus: 65 },
      { id: 3, z: 1800, name: '跨海桥决战之门', bonus: 90 },
    ],
    stormy_cape_good_hope: [
      { id: 0, z: 420, name: '雷暴海蚀柱入口', bonus: 45 },
      { id: 1, z: 880, name: '沉船漩涡海入口', bonus: 55 },
      { id: 2, z: 1340, name: '灯塔断崖绝海入口', bonus: 65 },
      { id: 3, z: 1800, name: '雷霆绝海圣门', bonus: 90 },
    ],
    blacktide_rift: [
      { id: 0, z: 420, name: '翡翠群岛入口', bonus: 45 },
      { id: 1, z: 880, name: '黑潮海峡入口', bonus: 55 },
      { id: 2, z: 1340, name: '暴风雪脊入口', bonus: 65 },
      { id: 3, z: 1800, name: '极光决战之门', bonus: 90 },
    ],
  };
  const checkpoints = checkpointsByMap[actualId] || checkpointsByMap.blacktide_rift;

  let nextId = 1;

  function addJumpRamp(z, xOffset, launchVy = 11.4, launchBoost = 6.4, arcLen = 22, withCrate = true, forceAurora = false) {
    const lane = laneAt(z);
    const rx = lane.x + xOffset;
    const ramp = { id: nextId++, x: rx, z, width: 4.4, length: 6.2, launchVy, launchBoost, isAurora: forceAurora || z > 1400 || actualId === 'aurora_labyrinth' };
    ramps.push(ramp);
    for (let k = 1; k <= 4; k++) {
      const u = k / 5;
      const az = z + 3.5 + u * arcLen;
      const alane = laneAt(az);
      const ax = rx + (alane.x - lane.x) * u * .7;
      const ay = 1.6 + Math.sin(u * Math.PI) * (launchVy * .34);
      airPickups.push({
        id: nextId++,
        kind: (withCrate && k === 3) ? 'crate' : 'krill',
        x: ax, y: ay, z: az,
        r: (withCrate && k === 3) ? 1.45 : 1.15,
        coins: (withCrate && k === 3) ? 45 : 22,
        givesCard: withCrate && k === 3,
      });
    }
  }

  // =========================================================================
  // MAP 1: BLACKTIDE RIFT (黑潮裂谷 · 均衡经典)
  // =========================================================================
  if (actualId === 'blacktide_rift') {
    for (let z = 54; z <= 355; z += 62) {
      const lane = laneAt(z);
      if (z > 118 && z < 165) continue;
      boostGates.push({ id: nextId++, x: lane.x + Math.sin(z * .04) * 1.6, z, width: 4.4, boost: 4.8, duration: 2.2 });
      const side = (Math.floor(z / 62) % 2) ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        targets.push({
          id: nextId++, kind: k === 1 ? 'crate' : 'krill',
          x: lane.x + side * (lane.halfWidth - 2.6), z: z - 10 + k * 14,
          r: k === 1 ? 1.15 : .88, hp: k === 1 ? 24 : 12, coins: k === 1 ? 30 : 16, givesCard: k === 1,
        });
      }
    }
    {
      const fz = 142, lane = laneAt(fz);
      splits.push({ id: nextId++, kind: 'glacier', x: lane.x + 1.0, z: fz, rx: 2.35, rz: 19.5, height: 6.4 });
      targets.push({ id: nextId++, kind: 'iceblock', x: lane.x - 5.4, z: fz - 9, r: 1.4, hp: 28, coins: 22, givesCard: false });
      targets.push({ id: nextId++, kind: 'crate', x: lane.x - 5.6, z: fz + 2, r: 1.2, hp: 22, coins: 50, givesCard: true });
      targets.push({ id: nextId++, kind: 'krill', x: lane.x - 5.4, z: fz + 11, r: .95, hp: 10, coins: 26, givesCard: false });
      boostGates.push({ id: nextId++, x: lane.x + 6.0, z: fz, width: 4.2, boost: 4.5, duration: 2.0 });
    }
    { const gz = 188, lane = laneAt(gz); touristGates.push({ id: nextId++, x: lane.x, z: gz, rx: lane.halfWidth * .92, rz: 2.8, period: 16, closedDuration: 5.5, phase: 2.2 }); }
    for (let i = 0; i < 4; i++) {
      const iz = 216 + i * 19, lane = laneAt(iz), side = i % 2 ? 1 : -1;
      fallingIcicles.push({ id: nextId++, x: lane.x + side * 2.4, z: iz, r: 2.45, period: 6.2, phase: i * 1.55, warn: 1.5, impact: .45, dmg: 13 });
      targets.push({ id: nextId++, kind: 'krill', x: lane.x - side * 3.4, z: iz + 5, r: .92, hp: 12, coins: 22, givesCard: false });
    }
    airdropPoints.push({ id: 1, x: laneAt(300).x, z: 300, name: '冰洞出口空投补给', teamCoins: 50 });
    movingTargets.push({ id: nextId++, z: 338, ampX: 6.4, speed: 1.55, phase: .4, r: 1.25, hp: 48, coins: 65, givesCard: false });
    for (const bz of [92, 316]) { const lane = laneAt(bz); targets.push({ id: nextId++, kind: 'iceblock', x: lane.x + (bz > 200 ? 2.6 : -2.6), z: bz, r: 1.45, hp: 30, coins: 22, givesCard: false }); }
    addJumpRamp(378, 0, 12.2, 6.8, 25, true);

    for (let z = 456; z <= 855; z += 54) {
      const lane = laneAt(z), side = (Math.floor(z / 54) % 2) ? 1 : -1;
      if (Math.abs(z - 555) > 25 && Math.abs(z - 765) > 25) floes.push({ x: lane.x + side * (lane.halfWidth - 3.6), z, rx: 3.1, rz: 5.2 });
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.5 + f * 2.6), z: z - 6 + f * 13, coins: 18, energy: 14 });
      if (Math.floor(z / 54) % 2 === 0) plastics.push({ id: nextId++, x: lane.x - side * 2.2, z: z + 16, rx: 3.2, rz: 3.8 });
      else nets.push({ id: nextId++, x: lane.x - side * 1.4, z: z + 15, rx: 3.0, rz: 3.4 });
    }
    for (const [mz, amp, spd, ph] of [[492, 4.6, .85, 0], [692, 5.0, .95, 1.8], [824, 4.8, .90, 3.1]]) movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.3, rz: 4.8 });
    for (const [vz, offX] of [[555, -1.8], [765, 2.0]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.4, pull: 8.2 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.35, hp: 20, coins: 75, givesCard: true, isVortexGold: true });
    }
    floes.push({ x: laneAt(636).x, z: 636, rx: 3.5, rz: 5.0 });
    addJumpRamp(636, 0, 11.4, 6.4, 22, true);
    movingTargets.push({ id: nextId++, z: 605, ampX: 6.8, speed: 1.75, phase: 1.2, r: 1.25, hp: 48, coins: 70, givesCard: false });
    movingTargets.push({ id: nextId++, z: 805, ampX: 7.0, speed: 1.85, phase: 2.5, r: 1.25, hp: 52, coins: 75, givesCard: true });
    airdropPoints.push({ id: 2, x: laneAt(700).x, z: 700, name: '塑海群岛空投补给', teamCoins: 55 });
    for (const [rz, side] of [[518, 1], [732, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8 });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 60, givesCard: true, label: '受困同伴 · F' });
    }

    { const fz = 982, lane = laneAt(fz); splits.push({ id: nextId++, kind: 'wreck', x: lane.x - .8, z: fz, rx: 2.3, rz: 16.5, height: 5.8 }); targets.push({ id: nextId++, kind: 'crate', x: lane.x + 5.6, z: fz + 2, r: 1.25, hp: 24, coins: 55, givesCard: true }); }
    for (let z = 918; z <= 1315; z += 56) {
      const lane = laneAt(z), idx = Math.floor(z / 56), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.8, z, rx: 3.8, rz: 5.2 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.4, z: z - 10, coins: 22, energy: 16 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 20, rx: 3.2, rz: 5.2, cleanPad: true });
      if (idx % 3 === 2) nets.push({ id: nextId++, x: lane.x + side * 1.0, z: z + 22, rx: 2.8, rz: 3.2 });
    }
    for (let i = 0; i < 8; i++) explosiveBarrels.push({ id: nextId++, z: 935 + i * 48, ampX: 4.5, speed: .75 + (i % 3) * .2, phase: i * 1.3, r: 1.25, blastRadius: 7.5, coins: 35, givesCard: i === 3 || i === 6 });
    for (let i = 0; i < 3; i++) {
      const jz = [1095, 1142, 1282][i], lane = laneAt(jz);
      steamJets.push({ id: nextId++, x: lane.x, z: jz, width: lane.halfWidth * 1.85, depth: 3.2, period: 6.4, phase: i * 2.1, warn: 1.6, active: 1.7, dmg: 13, oil: 18 });
    }
    floes.push({ x: laneAt(1234).x, z: 1234, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1234, 0, 11.6, 6.6, 23, true);
    movingTargets.push({ id: nextId++, z: 1032, ampX: 6.4, speed: 1.8, phase: .8, r: 1.25, hp: 52, coins: 75, givesCard: false });
    airdropPoints.push({ id: 3, x: laneAt(1152).x, z: 1152, name: '沉船船舱高危空投', teamCoins: 60 });
    { const rz = 1196, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 85, givesCard: true, label: '高危沾油同伴 · F' }); }

    for (let z = 1378; z <= 1740; z += 64) {
      const lane = laneAt(z), idx = Math.floor(z / 64), side = idx % 2 ? 1 : -1;
      shelters.push({ id: nextId++, x: lane.x + side * 3.6, z, rx: 2.15, rz: 2.0, height: 3.4 + (idx % 3) * .5 });
      boostGates.push({ id: nextId++, x: lane.x - side * 3.0, z: z + 22, width: 4.4, boost: 5.2, duration: 2.4 });
      targets.push({ id: nextId++, kind: z > 1660 ? 'crate' : 'krill', x: lane.x + (rng() - .5) * 6.5, z: z + 34, r: 1.15, hp: 22, coins: z > 1660 ? 48 : 24, givesCard: z > 1660 });
    }
    { const gz = 1425, lane = laneAt(gz); touristGates.push({ id: nextId++, x: lane.x, z: gz, rx: lane.halfWidth * .92, rz: 2.8, period: 16, closedDuration: 5.5, phase: 4.5 }); }
    for (let i = 0; i < 4; i++) {
      const sz = [1398, 1468, 1582, 1628][i], lane = laneAt(sz), dir = i % 2 ? 1 : -1;
      snowballs.push({ id: nextId++, z: sz, baseX: lane.x, dir, spanX: lane.halfWidth + 2.4, period: 5.4, phase: i * 1.35, radius: 1.75, dmg: 14 });
      targets.push({ id: nextId++, kind: 'krill', x: lane.x - dir * 3.2, z: sz + 8, r: .95, hp: 14, coins: 28, givesCard: false });
    }
    addJumpRamp(1515, -1.2, 12.6, 7.2, 26, true);
    addJumpRamp(1652, 1.2, 12.6, 7.4, 27, true);
    movingTargets.push({ id: nextId++, z: 1488, ampX: 5.8, speed: 1.9, phase: 1.9, r: 1.25, hp: 54, coins: 80, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1555).x, z: 1555, name: '雪脊极光空投补给', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 2: AURORA LABYRINTH (极光晶窟迷宫 · 高速冰滑 + 3重分流迷宫 + 7座极光跳台!)
  // =========================================================================
  else if (actualId === 'aurora_labyrinth') {
    iceCave = { startZ: 942, endZ: 1062 }; // 7-Arch Luminous Aurora Crystal Mirror Corridor in Seg 2!
    sunkenHullZone = { startZ: -999, endZ: -998 };

    // Seg 0 (0-420m): Prism Icefield + Twin Drift Boosts + First Aurora Ramp!
    for (let z = 58; z <= 340; z += 56) {
      const lane = laneAt(z), side = (Math.floor(z / 56) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 2.2, z, width: 4.5, boost: 5.4, duration: 2.3 });
      targets.push({ id: nextId++, kind: z % 112 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.5, z: z + 10, r: 1.1, hp: 20, coins: 28, givesCard: z % 112 === 0 });
    }
    for (let i = 0; i < 2; i++) {
      const iz = 175 + i * 65, lane = laneAt(iz);
      fallingIcicles.push({ id: nextId++, x: lane.x + (i ? 2.4 : -2.4), z: iz, r: 2.4, period: 5.8, phase: i * 1.8, warn: 1.4, impact: .45, dmg: 13 });
    }
    addJumpRamp(265, 0, 11.8, 6.8, 24, true, true);
    airdropPoints.push({ id: 1, x: laneAt(320).x, z: 320, name: '棱镜冰原空投', teamCoins: 50 });
    movingTargets.push({ id: nextId++, z: 356, ampX: 6.8, speed: 1.7, phase: .5, r: 1.25, hp: 48, coins: 70, givesCard: false });
    addJumpRamp(382, 0, 12.4, 7.0, 26, true, true);

    // Seg 1 (420-880m): Triple-Fork Crystal Split Maze! (3 giant crystal islands + risky shortcut jump ramps!)
    for (let idx = 0; idx < 3; idx++) {
      const fz = 505 + idx * 135, lane = laneAt(fz), shift = idx === 1 ? -1.1 : 1.1;
      splits.push({ id: nextId++, kind: 'crystal', x: lane.x + shift, z: fz, rx: 2.45, rz: 20.5, height: 7.4 });
      // Risky lane: high-speed jump ramp or golden double crate!
      if (idx === 1) addJumpRamp(fz - 4, 5.8, 12.2, 7.0, 24, true, true);
      else targets.push({ id: nextId++, kind: 'crate', x: lane.x - shift * 4.9, z: fz, r: 1.25, hp: 22, coins: 58, givesCard: true });
      boostGates.push({ id: nextId++, x: lane.x + shift * 5.2, z: fz + 4, width: 4.3, boost: 5.0, duration: 2.2 });
      shelters.push({ id: nextId++, x: lane.x - shift * 3.8, z: fz + 46, rx: 2.0, rz: 1.9, height: 3.6 });
    }
    movingTargets.push({ id: nextId++, z: 580, ampX: 7.2, speed: 1.85, phase: 1.3, r: 1.25, hp: 50, coins: 75, givesCard: false });
    movingTargets.push({ id: nextId++, z: 815, ampX: 7.0, speed: 1.95, phase: 2.1, r: 1.25, hp: 54, coins: 80, givesCard: true });
    airdropPoints.push({ id: 2, x: laneAt(708).x, z: 708, name: '晶窟迷宫中心空投', teamCoins: 55 });
    for (const [rz, side] of [[560, 1], [768, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.2);
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '冰窟迷途同伴 · F' });
    }

    // Seg 2 (880-1340m): Aurora Mirror Tunnel & Crystal Sea (Water + Moving Floes + Falling Crystals + Vortex!)
    for (let i = 0; i < 5; i++) {
      const iz = 955 + i * 24, lane = laneAt(iz), side = i % 2 ? 1 : -1;
      fallingIcicles.push({ id: nextId++, x: lane.x + side * 2.5, z: iz, r: 2.5, period: 5.6, phase: i * 1.15, warn: 1.4, impact: .45, dmg: 13 });
      floes.push({ x: lane.x - side * 3.2, z: iz + 6, rx: 3.4, rz: 5.2 });
    }
    for (const [mz, amp, spd, ph] of [[910, 4.8, .95, 0], [1110, 5.2, 1.0, 1.4], [1265, 5.0, .92, 2.7]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.4, rz: 5.0 });
    }
    {
      const vx = laneAt(1175).x;
      vortices.push({ id: nextId++, x: vx, z: 1175, radius: 6.4, pull: 8.4 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: 1175, r: 1.35, hp: 20, coins: 80, givesCard: true, isVortexGold: true });
    }
    for (let z = 900; z <= 1310; z += 65) {
      const lane = laneAt(z), side = (Math.floor(z / 65) % 2) ? 1 : -1;
      fishes.push({ id: nextId++, x: lane.x + side * 4.2, z, coins: 22, energy: 16 });
      if (z > 1070) nets.push({ id: nextId++, x: lane.x - side * 2.4, z: z + 18, rx: 2.9, rz: 3.4 });
    }
    for (let i = 0; i < 4; i++) explosiveBarrels.push({ id: nextId++, z: 1095 + i * 54, ampX: 4.8, speed: .9, phase: i * 1.4, r: 1.25, blastRadius: 7.5, coins: 35, givesCard: i === 2 });
    floes.push({ x: laneAt(1224).x, z: 1224, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1224, 0, 12.0, 7.0, 24, true, true);
    airdropPoints.push({ id: 3, x: laneAt(1140).x, z: 1140, name: '冰镜暗海空投', teamCoins: 60 });
    { const rz = 1288, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.6, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 85, givesCard: true, label: '冰镜受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Starfall Leap Valley — 3 Chained Aurora Mega Jump Ramps + 6 Fast Avalanche Snowballs!
    for (let i = 0; i < 6; i++) {
      const sz = [1378, 1434, 1502, 1572, 1632, 1692][i], lane = laneAt(sz), dir = i % 2 ? 1 : -1;
      snowballs.push({ id: nextId++, z: sz, baseX: lane.x, dir, spanX: lane.halfWidth + 2.4, period: 4.9, phase: i * 1.1, radius: 1.75, dmg: 14 });
    }
    addJumpRamp(1402, -1.6, 12.8, 7.6, 27, true, true);
    addJumpRamp(1532, 1.6, 12.8, 7.6, 27, true, true);
    addJumpRamp(1660, 0, 13.0, 7.8, 28, true, true);
    for (let z = 1365; z <= 1745; z += 76) {
      const lane = laneAt(z), side = (Math.floor(z / 76) % 2) ? 1 : -1;
      shelters.push({ id: nextId++, x: lane.x + side * 4.2, z, rx: 2.0, rz: 1.9, height: 3.6 });
      boostGates.push({ id: nextId++, x: lane.x - side * 2.5, z: z + 26, width: 4.6, boost: 5.5, duration: 2.5 });
    }
    movingTargets.push({ id: nextId++, z: 1470, ampX: 6.2, speed: 2.0, phase: .9, r: 1.25, hp: 52, coins: 80, givesCard: true });
    movingTargets.push({ id: nextId++, z: 1612, ampX: 6.0, speed: 2.0, phase: 2.3, r: 1.25, hp: 54, coins: 85, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1560).x, z: 1560, name: '星瀑跃谷极光空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 3: VOLCANIC THERMAL SEA (南极火山温泉海 · 高速海泳 + 3地热漩涡 + 10硫磺油桶 + 5海底热泉!)
  // =========================================================================
  else if (actualId === 'volcanic_thermal') {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: 960, endZ: 1180 }; // Obsidian Basalt & Geothermal Steel Gantries!

    // Seg 0 (0-420m): Basalt Thermal Coast
    for (let z = 58; z <= 350; z += 60) {
      const lane = laneAt(z), side = (Math.floor(z / 60) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 1.8, z, width: 4.5, boost: 5.0, duration: 2.2 });
      targets.push({ id: nextId++, kind: z % 120 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.4, z: z + 12, r: 1.15, hp: 22, coins: 30, givesCard: z % 120 === 0 });
    }
    {
      const fz = 164, lane = laneAt(fz);
      splits.push({ id: nextId++, kind: 'basalt', x: lane.x + .6, z: fz, rx: 2.4, rz: 18.0, height: 6.8 });
      targets.push({ id: nextId++, kind: 'crate', x: lane.x - 5.4, z: fz + 2, r: 1.25, hp: 22, coins: 55, givesCard: true });
    }
    steamJets.push({ id: nextId++, x: laneAt(248).x, z: 248, width: laneAt(248).halfWidth * 1.85, depth: 3.0, period: 6.0, phase: .8, warn: 1.5, active: 1.6, dmg: 12, oil: 10 });
    airdropPoints.push({ id: 1, x: laneAt(305).x, z: 305, name: '玄武暖泉空投', teamCoins: 50 });
    movingTargets.push({ id: nextId++, z: 342, ampX: 6.4, speed: 1.65, phase: .4, r: 1.25, hp: 48, coins: 70, givesCard: false });
    addJumpRamp(378, 0, 12.2, 6.8, 25, true);

    // Seg 1 (420-880m): Boiling Geothermal Reef Sea — 3 Thermal Vortices + 5 Moving Floes + Rich Golden Fish!
    for (let z = 448; z <= 855; z += 48) {
      const lane = laneAt(z), side = (Math.floor(z / 48) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.6 + f * 2.8), z: z - 6 + f * 12, coins: 22, energy: 18 });
      if (Math.floor(z / 48) % 3 === 0) plastics.push({ id: nextId++, x: lane.x + side * 2.6, z: z + 14, rx: 3.1, rz: 3.6 });
    }
    for (const [mz, amp, spd, ph] of [[476, 4.8, .9, 0], [595, 5.2, .95, 1.2], [712, 5.0, 1.0, 2.4], [818, 4.8, .9, 3.6]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.3, rz: 4.8 });
    }
    for (const [vz, offX] of [[528, -2.0], [662, 2.2], [782, -1.6]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.5, pull: 8.6 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.35, hp: 20, coins: 78, givesCard: true, isVortexGold: true });
    }
    floes.push({ x: laneAt(624).x, z: 624, rx: 3.5, rz: 5.0 });
    addJumpRamp(624, 0, 11.6, 6.6, 22, true);
    movingTargets.push({ id: nextId++, z: 572, ampX: 6.8, speed: 1.8, phase: 1.1, r: 1.25, hp: 50, coins: 75, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(700).x, z: 700, name: '地热旋涡空投', teamCoins: 55 });
    for (const [rz, side] of [[498, 1], [748, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '温泉礁受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Obsidian Strait — 10 Chain-Explosive Sulfur Oil Barrels + 4 Boiling Steam Geysers!
    { const fz = 945, lane = laneAt(fz); splits.push({ id: nextId++, kind: 'basalt', x: lane.x - .8, z: fz, rx: 2.35, rz: 16.5, height: 6.5 }); targets.push({ id: nextId++, kind: 'crate', x: lane.x + 5.6, z: fz + 2, r: 1.25, hp: 24, coins: 58, givesCard: true }); }
    for (let z = 905; z <= 1320; z += 52) {
      const lane = laneAt(z), idx = Math.floor(z / 52), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.6, z, rx: 3.9, rz: 5.2 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.6, z: z - 8, coins: 24, energy: 18 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 18, rx: 3.3, rz: 5.2, cleanPad: true });
    }
    for (let i = 0; i < 10; i++) explosiveBarrels.push({ id: nextId++, z: 912 + i * 42, ampX: 4.8, speed: .82 + (i % 3) * .22, phase: i * 1.15, r: 1.28, blastRadius: 8.2, coins: 38, givesCard: i === 2 || i === 5 || i === 8 });
    for (let i = 0; i < 4; i++) {
      const jz = [988, 1068, 1148, 1268][i], lane = laneAt(jz);
      steamJets.push({ id: nextId++, x: lane.x, z: jz, width: lane.halfWidth * 1.85, depth: 3.3, period: 6.0, phase: i * 1.5, warn: 1.5, active: 1.65, dmg: 13, oil: 16 });
    }
    floes.push({ x: laneAt(1216).x, z: 1216, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1216, 0, 11.8, 6.8, 24, true);
    movingTargets.push({ id: nextId++, z: 1025, ampX: 6.6, speed: 1.85, phase: .7, r: 1.25, hp: 52, coins: 78, givesCard: false });
    airdropPoints.push({ id: 3, x: laneAt(1130).x, z: 1130, name: '黑曜熔岩水道空投', teamCoins: 60 });
    { const rz = 1288, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 90, givesCard: true, label: '高温区受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Ice & Fire Narrow Bay — Rolling Volcanic Snowballs + Steam Jump Ramps!
    for (let z = 1380; z <= 1740; z += 64) {
      const lane = laneAt(z), idx = Math.floor(z / 64), side = idx % 2 ? 1 : -1;
      shelters.push({ id: nextId++, x: lane.x + side * 3.6, z, rx: 2.15, rz: 2.0, height: 3.5 });
      boostGates.push({ id: nextId++, x: lane.x - side * 3.0, z: z + 22, width: 4.4, boost: 5.2, duration: 2.4 });
    }
    for (let i = 0; i < 4; i++) {
      const sz = [1406, 1482, 1585, 1638][i], lane = laneAt(sz), dir = i % 2 ? 1 : -1;
      snowballs.push({ id: nextId++, z: sz, baseX: lane.x, dir, spanX: lane.halfWidth + 2.4, period: 5.2, phase: i * 1.3, radius: 1.75, dmg: 14 });
    }
    addJumpRamp(1518, -1.0, 12.6, 7.2, 26, true);
    addJumpRamp(1656, 1.0, 12.6, 7.4, 27, true);
    movingTargets.push({ id: nextId++, z: 1455, ampX: 6.0, speed: 1.9, phase: 1.7, r: 1.25, hp: 54, coins: 80, givesCard: true });
    movingTargets.push({ id: nextId++, z: 1612, ampX: 6.0, speed: 1.95, phase: 2.5, r: 1.25, hp: 54, coins: 85, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1556).x, z: 1556, name: '冰火狭湾空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 4: EMERALD CORAL REEF (翡翠珊瑚大礁 · 艳阳浅海 + 6砗磲跳台 + 3漩涡贝岛 + 丰富黄金鱼群)
  // =========================================================================
  else if (actualId === 'emerald_coral_reef') {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: -999, endZ: -998 };
    // Seg 0 (0-420m): Sunlit Shallow Reef Sandbar
    for (let z = 54; z <= 355; z += 56) {
      const lane = laneAt(z), side = (Math.floor(z / 56) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 2.0, z, width: 4.5, boost: 5.2, duration: 2.3 });
      targets.push({ id: nextId++, kind: z % 112 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.5, z: z + 10, r: 1.15, hp: 20, coins: 30, givesCard: z % 112 === 0 });
    }
    addJumpRamp(212, 0, 12.0, 6.8, 24, true, false);
    addJumpRamp(372, 0, 12.4, 7.2, 26, true, false);
    movingTargets.push({ id: nextId++, z: 292, ampX: 6.6, speed: 1.65, phase: .4, r: 1.25, hp: 46, coins: 72, givesCard: false });
    airdropPoints.push({ id: 1, x: laneAt(316).x, z: 316, name: '浅礁珊瑚空投', teamCoins: 50 });

    // Seg 1 (420-880m): Staghorn Arch Lagoon (wide sunlit swimming + coral vortices + floating stepping sand pads)
    for (let z = 446; z <= 858; z += 44) {
      const lane = laneAt(z), side = (Math.floor(z / 44) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.8 + f * 2.6), z: z - 4 + f * 11, coins: 22, energy: 18 });
      if (Math.floor(z / 44) % 3 === 0) plastics.push({ id: nextId++, x: lane.x + side * 2.8, z: z + 14, rx: 3.1, rz: 3.6 });
    }
    for (const [mz, amp, spd, ph] of [[492, 4.9, .88, 0], [634, 5.2, .94, 1.4], [786, 4.8, .9, 2.7]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.5, rz: 5.0 });
    }
    for (const [vz, offX] of [[548, -2.0], [726, 2.2]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.2, pull: 8.0 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.35, hp: 20, coins: 78, givesCard: true, isVortexGold: true });
    }
    floes.push({ x: laneAt(668).x, z: 668, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(668, 0, 11.8, 6.8, 24, true, false);
    movingTargets.push({ id: nextId++, z: 598, ampX: 6.8, speed: 1.8, phase: 1.1, r: 1.25, hp: 50, coins: 76, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(700).x, z: 700, name: '鹿角拱廊空投', teamCoins: 55 });
    for (const [rz, side] of [[518, 1], [762, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.6, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '珊瑚礁受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Jellyfish Bloom & Acid Reef (chains of targets + nets + barrels + pearl ramp!)
    for (let z = 908; z <= 1318; z += 54) {
      const lane = laneAt(z), idx = Math.floor(z / 54), side = idx % 2 ? 1 : -1;
      fishes.push({ id: nextId++, x: lane.x - side * 4.4, z: z - 8, coins: 24, energy: 18 });
      if (idx % 2 === 0) nets.push({ id: nextId++, x: lane.x + side * 2.2, z: z + 16, rx: 2.9, rz: 3.4 });
      if (idx % 3 === 1) oilPools.push({ id: nextId++, x: lane.x + side * 2.6, z: z + 6, rx: 3.4, rz: 4.5 });
    }
    for (let i = 0; i < 6; i++) explosiveBarrels.push({ id: nextId++, z: 940 + i * 62, ampX: 4.4, speed: .82 + (i % 3) * .18, phase: i * 1.2, r: 1.25, blastRadius: 7.8, coins: 36, givesCard: i === 2 || i === 5 });
    floes.push({ x: laneAt(1182).x, z: 1182, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1182, 0, 12.2, 7.0, 25, true, false);
    movingTargets.push({ id: nextId++, z: 1038, ampX: 6.8, speed: 1.85, phase: .8, r: 1.25, hp: 52, coins: 80, givesCard: true });
    airdropPoints.push({ id: 3, x: laneAt(1122).x, z: 1122, name: '水母花径空投', teamCoins: 60 });
    { const rz = 1270, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 85, givesCard: true, label: '赤礁受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Sunset Clam Cascade — Twin High-Speed Sandbar Jump Ramps & Boost Chain!
    for (let z = 1372; z <= 1742; z += 60) {
      const lane = laneAt(z), side = (Math.floor(z / 60) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x - side * 2.8, z: z + 18, width: 4.6, boost: 5.4, duration: 2.5 });
      targets.push({ id: nextId++, kind: z > 1620 ? 'crate' : 'krill', x: lane.x + side * 3.8, z: z + 30, r: 1.15, hp: 22, coins: z > 1620 ? 52 : 28, givesCard: z > 1620 });
    }
    addJumpRamp(1476, -1.2, 12.6, 7.4, 26, true, false);
    addJumpRamp(1648, 1.2, 12.8, 7.6, 28, true, false);
    movingTargets.push({ id: nextId++, z: 1562, ampX: 6.2, speed: 1.95, phase: 1.7, r: 1.25, hp: 54, coins: 85, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1560).x, z: 1560, name: '彩霞环礁空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 5: GOLDEN KELP FOREST (黄金海藻幽林 · 古木栈道 + 幽灵藻网 + 5跳台 + 6爆破桶)
  // =========================================================================
  else if (actualId === 'golden_kelp_forest') {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: -999, endZ: -998 };
    // Seg 0 (0-420m): Amber Boardwalk & Giant Kelp Gateway
    for (let z = 56; z <= 355; z += 58) {
      const lane = laneAt(z), side = (Math.floor(z / 58) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 1.9, z, width: 4.5, boost: 5.1, duration: 2.3 });
      targets.push({ id: nextId++, kind: z % 116 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.4, z: z + 12, r: 1.15, hp: 22, coins: 30, givesCard: z % 116 === 0 });
    }
    addJumpRamp(236, 0, 12.0, 6.8, 24, true, false);
    addJumpRamp(378, 0, 12.4, 7.0, 26, true, false);
    movingTargets.push({ id: nextId++, z: 318, ampX: 6.4, speed: 1.65, phase: .9, r: 1.25, hp: 48, coins: 74, givesCard: false });
    airdropPoints.push({ id: 1, x: laneAt(304).x, z: 304, name: '琥珀栈道空投', teamCoins: 50 });

    // Seg 1 (420-880m): Sunken Anchor Bay & Ghost Kelp Nets
    for (let z = 450; z <= 858; z += 48) {
      const lane = laneAt(z), side = (Math.floor(z / 48) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.7 + f * 2.5), z: z - 6 + f * 12, coins: 22, energy: 18 });
      if (Math.floor(z / 48) % 2 === 0) nets.push({ id: nextId++, x: lane.x + side * 1.8, z: z + 16, rx: 3.1, rz: 3.6 });
      else plastics.push({ id: nextId++, x: lane.x + side * 2.4, z: z + 14, rx: 3.1, rz: 3.5 });
    }
    for (const [mz, amp, spd, ph] of [[505, 4.8, .92, 0], [662, 5.1, .95, 1.5], [802, 4.9, .88, 3.0]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.5, rz: 5.0 });
    }
    {
      const vx = laneAt(586).x - 1.6;
      vortices.push({ id: nextId++, x: vx, z: 586, radius: 6.3, pull: 8.2 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: 586, r: 1.35, hp: 20, coins: 78, givesCard: true, isVortexGold: true });
    }
    floes.push({ x: laneAt(722).x, z: 722, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(722, 0, 11.8, 6.8, 24, true, false);
    movingTargets.push({ id: nextId++, z: 622, ampX: 6.8, speed: 1.8, phase: 1.4, r: 1.25, hp: 50, coins: 76, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(700).x, z: 700, name: '沉锚海湾空投', teamCoins: 55 });
    for (const [rz, side] of [[536, 1], [776, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '藻林受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Lighthouse Fog & Wrecked Trawler Reef
    { const fz = 976, lane = laneAt(fz); splits.push({ id: nextId++, kind: 'wreck', x: lane.x - .6, z: fz, rx: 2.3, rz: 16.5, height: 5.8 }); targets.push({ id: nextId++, kind: 'crate', x: lane.x + 5.6, z: fz + 2, r: 1.25, hp: 24, coins: 58, givesCard: true }); }
    for (let z = 916; z <= 1318; z += 56) {
      const lane = laneAt(z), idx = Math.floor(z / 56), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.5, z, rx: 3.7, rz: 5.0 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.4, z: z - 9, coins: 24, energy: 18 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 20, rx: 3.3, rz: 5.2, cleanPad: true });
    }
    for (let i = 0; i < 6; i++) explosiveBarrels.push({ id: nextId++, z: 938 + i * 62, ampX: 4.5, speed: .82 + (i % 3) * .2, phase: i * 1.3, r: 1.26, blastRadius: 7.8, coins: 38, givesCard: i === 2 || i === 4 });
    floes.push({ x: laneAt(1224).x, z: 1224, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1224, 0, 12.2, 7.0, 24, true, false);
    movingTargets.push({ id: nextId++, z: 1084, ampX: 6.4, speed: 1.85, phase: .5, r: 1.25, hp: 52, coins: 80, givesCard: true });
    airdropPoints.push({ id: 3, x: laneAt(1148).x, z: 1148, name: '灯塔迷雾空投', teamCoins: 60 });
    { const rz = 1280, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 85, givesCard: true, label: '灯塔受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Sunlit Canopy Timber Run
    for (let z = 1378; z <= 1742; z += 64) {
      const lane = laneAt(z), side = (Math.floor(z / 64) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x - side * 2.8, z: z + 20, width: 4.5, boost: 5.3, duration: 2.4 });
      targets.push({ id: nextId++, kind: z > 1630 ? 'crate' : 'krill', x: lane.x + side * 3.8, z: z + 34, r: 1.15, hp: 22, coins: z > 1630 ? 52 : 28, givesCard: z > 1630 });
    }
    addJumpRamp(1512, 0, 12.6, 7.2, 26, true, false);
    movingTargets.push({ id: nextId++, z: 1618, ampX: 6.2, speed: 1.95, phase: 2.0, r: 1.25, hp: 54, coins: 84, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1560).x, z: 1560, name: '金光圣林空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 6: ABYSSAL VENT CITY (深渊热液遗城 · 黑钛磁轨 + 6跳台 + 8熔金爆桶 + 4热液喷口)
  // =========================================================================
  else if (actualId === 'abyssal_vent_city') {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: -999, endZ: -998 };
    // Seg 0 (0-420m): Abyssal Mag-Rail Outpost
    for (let z = 54; z <= 354; z += 56) {
      const lane = laneAt(z), side = (Math.floor(z / 56) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 2.0, z, width: 4.6, boost: 5.4, duration: 2.4 });
      targets.push({ id: nextId++, kind: z % 112 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.5, z: z + 10, r: 1.15, hp: 22, coins: 30, givesCard: z % 112 === 0 });
    }
    addJumpRamp(228, 0, 12.4, 7.2, 25, true, true);
    addJumpRamp(378, 0, 12.6, 7.4, 26, true, true);
    movingTargets.push({ id: nextId++, z: 304, ampX: 6.6, speed: 1.75, phase: .6, r: 1.25, hp: 48, coins: 75, givesCard: false });
    airdropPoints.push({ id: 1, x: laneAt(316).x, z: 316, name: '深渊前哨空投', teamCoins: 50 });

    // Seg 1 (420-880m): Mining Conduits & Bioluminescent Tube-Worm Trench
    for (let z = 450; z <= 858; z += 48) {
      const lane = laneAt(z), side = (Math.floor(z / 48) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.8 + f * 2.6), z: z - 6 + f * 12, coins: 22, energy: 18 });
      if (Math.floor(z / 48) % 2 === 0) plastics.push({ id: nextId++, x: lane.x + side * 2.6, z: z + 14, rx: 3.1, rz: 3.6 });
    }
    for (const [mz, amp, spd, ph] of [[498, 4.9, .95, 0], [646, 5.2, 1.0, 1.3], [798, 4.9, .92, 2.8]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.5, rz: 5.0 });
    }
    for (const [vz, offX] of [[564, -2.0], [742, 2.0]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.5, pull: 8.5 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.35, hp: 20, coins: 80, givesCard: true, isVortexGold: true });
    }
    floes.push({ x: laneAt(682).x, z: 682, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(682, 0, 12.2, 7.0, 24, true, true);
    movingTargets.push({ id: nextId++, z: 608, ampX: 6.8, speed: 1.85, phase: 1.2, r: 1.25, hp: 52, coins: 78, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(700).x, z: 700, name: '采矿管道空投', teamCoins: 55 });
    for (const [rz, side] of [[522, 1], [768, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '管道受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Black-Smoker Rift — 8 Explosive Sulfur/Coolant Barrels + 4 Superheated Hydrothermal Jets!
    for (let z = 910; z <= 1320; z += 52) {
      const lane = laneAt(z), idx = Math.floor(z / 52), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.6, z, rx: 3.8, rz: 5.0 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.5, z: z - 8, coins: 24, energy: 18 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 18, rx: 3.3, rz: 5.2, cleanPad: true });
    }
    for (let i = 0; i < 8; i++) explosiveBarrels.push({ id: nextId++, z: 924 + i * 48, ampX: 4.8, speed: .86 + (i % 3) * .22, phase: i * 1.15, r: 1.28, blastRadius: 8.2, coins: 38, givesCard: i === 2 || i === 5 || i === 7 });
    for (let i = 0; i < 4; i++) {
      const jz = [976, 1068, 1160, 1272][i], lane = laneAt(jz);
      steamJets.push({ id: nextId++, x: lane.x, z: jz, width: lane.halfWidth * 1.85, depth: 3.2, period: 6.0, phase: i * 1.5, warn: 1.5, active: 1.65, dmg: 13, oil: 16 });
    }
    floes.push({ x: laneAt(1218).x, z: 1218, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1218, 0, 12.2, 7.0, 25, true, true);
    movingTargets.push({ id: nextId++, z: 1038, ampX: 6.6, speed: 1.9, phase: .7, r: 1.25, hp: 52, coins: 82, givesCard: true });
    airdropPoints.push({ id: 3, x: laneAt(1134).x, z: 1134, name: '黑烟裂谷空投', teamCoins: 60 });
    { const rz = 1288, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 90, givesCard: true, label: '黑烟区受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Crystal Ore Mag-Lev Corridor — Twin Neon Jump Ramps!
    for (let z = 1372; z <= 1742; z += 60) {
      const lane = laneAt(z), side = (Math.floor(z / 60) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x - side * 2.8, z: z + 18, width: 4.6, boost: 5.5, duration: 2.5 });
      targets.push({ id: nextId++, kind: z > 1630 ? 'crate' : 'krill', x: lane.x + side * 3.8, z: z + 32, r: 1.15, hp: 22, coins: z > 1630 ? 52 : 28, givesCard: z > 1630 });
    }
    addJumpRamp(1494, -1.2, 12.8, 7.6, 27, true, true);
    addJumpRamp(1656, 1.2, 13.0, 7.8, 28, true, true);
    movingTargets.push({ id: nextId++, z: 1580, ampX: 6.2, speed: 2.0, phase: 1.8, r: 1.25, hp: 54, coins: 85, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1560).x, z: 1560, name: '晶矿廊道空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 7: CRIMSON TIDE SCRAP PORT (绯红潮汐废港 · 6货柜跳台 + 4摆荡吊柜 + 9爆破油漆桶 + 2船闸)
  // =========================================================================
  else if (actualId === 'crimson_tide_scrap_port') {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: -999, endZ: -998 };
    // Seg 0 (0-420m): Sunset Container Pier — 3 slanted orange container ramps!
    for (let z = 56; z <= 356; z += 58) {
      const lane = laneAt(z), side = (Math.floor(z / 58) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 2.2, z, width: 4.5, boost: 5.2, duration: 2.3 });
      targets.push({ id: nextId++, kind: z % 116 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.2, z: z + 10, r: 1.15, hp: 22, coins: 28, givesCard: z % 116 === 0 });
    }
    addJumpRamp(148, -1.8, 12.2, 6.8, 24, true, false);
    addJumpRamp(262, 1.8, 12.4, 7.0, 25, true, false);
    addJumpRamp(378, 0, 12.6, 7.2, 26, true, false);
    movingTargets.push({ id: nextId++, z: 212, ampX: 6.4, speed: 1.7, phase: .3, r: 1.25, hp: 48, coins: 74, givesCard: false });
    airdropPoints.push({ id: 1, x: laneAt(316).x, z: 316, name: '货柜码头空投', teamCoins: 50 });

    // Seg 1 (420-880m): Gantry Crane Yard — 4 swinging overhead containers + 2 dock vortices + 2 harbor gates!
    for (let z = 454; z <= 858; z += 50) {
      const lane = laneAt(z), side = (Math.floor(z / 50) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.8 + f * 2.5), z: z - 6 + f * 12, coins: 22, energy: 18 });
      if (Math.floor(z / 50) % 2 === 0) plastics.push({ id: nextId++, x: lane.x + side * 2.4, z: z + 14, rx: 3.1, rz: 3.7 });
      else nets.push({ id: nextId++, x: lane.x - side * 1.6, z: z + 14, rx: 2.9, rz: 3.4 });
    }
    for (const [mz, amp, spd, ph] of [[506, 4.8, .92, 0], [662, 5.1, .98, 1.5], [808, 4.9, .90, 2.7]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.5, rz: 5.0 });
    }
    for (const [vz, offX] of [[578, -2.0], [744, 2.0]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.4, pull: 8.2 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.35, hp: 20, coins: 78, givesCard: true, isVortexGold: true });
    }
    for (const [cz, dir, ph] of [[530, 1, 0.2], [696, -1, 1.7], [842, 1, 3.0]]) {
      const lane = laneAt(cz);
      snowballs.push({ id: nextId++, kind: 'crane_container', baseX: lane.x, z: cz, spanX: lane.halfWidth - 1.5, radius: 1.9, dir, period: 5.4, phase: ph, dmg: 14 });
    }
    for (const [gz, ph] of [[982, 1.4], [1238, 3.2]]) {
      const lane = laneAt(gz);
      touristGates.push({ id: nextId++, x: lane.x, z: gz, rx: lane.halfWidth * .92, rz: 2.8, period: 16, closedDuration: 5.2, phase: ph });
    }
    floes.push({ x: laneAt(624).x, z: 624, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(624, 0, 12.2, 7.0, 24, true, false);
    movingTargets.push({ id: nextId++, z: 778, ampX: 6.4, speed: 1.85, phase: 1.1, r: 1.25, hp: 52, coins: 78, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(716).x, z: 716, name: '龙门吊空投', teamCoins: 55 });
    for (const [rz, side] of [[548, 1], [790, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '港区受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Scrap Drydock — 9 Explosive Red-Yellow Paint Drums + 1 swinging crane!
    for (let z = 910; z <= 1320; z += 52) {
      const lane = laneAt(z), idx = Math.floor(z / 52), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.5, z, rx: 3.8, rz: 5.0 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.4, z: z - 8, coins: 24, energy: 18 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 18, rx: 3.3, rz: 5.2, cleanPad: true });
    }
    for (let i = 0; i < 9; i++) {
      explosiveBarrels.push({ id: nextId++, z: 916 + i * 44, ampX: 4.7, speed: .84 + (i % 3) * .20, phase: i * 1.1, r: 1.28, blastRadius: 8.2, coins: 38, givesCard: i === 2 || i === 5 || i === 8 });
    }
    { const lane = laneAt(1110); snowballs.push({ id: nextId++, kind: 'crane_container', baseX: lane.x, z: 1110, spanX: lane.halfWidth - 1.6, radius: 1.95, dir: -1, period: 5.0, phase: .8, dmg: 15 }); }
    floes.push({ x: laneAt(1204).x, z: 1204, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1204, 0, 12.2, 7.0, 24, true, false);
    movingTargets.push({ id: nextId++, z: 1052, ampX: 6.4, speed: 1.9, phase: .6, r: 1.25, hp: 52, coins: 82, givesCard: true });
    airdropPoints.push({ id: 3, x: laneAt(1144).x, z: 1144, name: '废船干坞空投', teamCoins: 60 });
    { const rz = 1288, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 90, givesCard: true, label: '干坞受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Crimson Breakwater Bridge
    for (let z = 1378; z <= 1742; z += 62) {
      const lane = laneAt(z), side = (Math.floor(z / 62) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x - side * 2.6, z: z + 18, width: 4.5, boost: 5.3, duration: 2.4 });
      targets.push({ id: nextId++, kind: z > 1630 ? 'crate' : 'krill', x: lane.x + side * 3.8, z: z + 32, r: 1.15, hp: 22, coins: z > 1630 ? 52 : 28, givesCard: z > 1630 });
    }
    addJumpRamp(1538, 0, 12.8, 7.4, 26, true, false);
    movingTargets.push({ id: nextId++, z: 1626, ampX: 6.2, speed: 1.95, phase: 1.9, r: 1.25, hp: 54, coins: 84, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1588).x, z: 1588, name: '绯红防波堤空投', teamCoins: 65 });
  }

  // =========================================================================
  // MAP 8: STORMY CAPE GOOD HOPE (风暴好望角 · 6巨浪跳台 + 8天降雷击圈 + 双风暴漩涡 + 4浪涌喷柱)
  // =========================================================================
  else {
    iceCave = { startZ: -999, endZ: -998 };
    sunkenHullZone = { startZ: -999, endZ: -998 };
    // Seg 0 (0-420m): Black Basalt Surf Bay — 3 curling emerald wave ramps!
    for (let z = 54; z <= 354; z += 56) {
      const lane = laneAt(z), side = (Math.floor(z / 56) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x + side * 2.0, z, width: 4.6, boost: 5.4, duration: 2.4 });
      targets.push({ id: nextId++, kind: z % 112 === 0 ? 'crate' : 'krill', x: lane.x - side * 4.5, z: z + 10, r: 1.15, hp: 22, coins: 30, givesCard: z % 112 === 0 });
    }
    addJumpRamp(156, -1.6, 13.0, 7.4, 26, true, true);
    addJumpRamp(272, 1.6, 13.0, 7.4, 26, true, true);
    addJumpRamp(380, 0, 13.2, 7.6, 28, true, true);
    movingTargets.push({ id: nextId++, z: 226, ampX: 6.6, speed: 1.8, phase: .5, r: 1.25, hp: 48, coins: 76, givesCard: false });
    airdropPoints.push({ id: 1, x: laneAt(324).x, z: 324, name: '黑礁碎浪空投', teamCoins: 50 });

    // Seg 1 (420-880m): Thunder Sea-Stacks — 8 overhead cyan/violet lightning strike circles!
    for (let z = 452; z <= 858; z += 50) {
      const lane = laneAt(z), side = (Math.floor(z / 50) % 2) ? 1 : -1;
      for (let f = 0; f < 2; f++) fishes.push({ id: nextId++, x: lane.x - side * (1.8 + f * 2.6), z: z - 6 + f * 12, coins: 22, energy: 18 });
      if (Math.floor(z / 50) % 2 === 0) plastics.push({ id: nextId++, x: lane.x + side * 2.6, z: z + 14, rx: 3.1, rz: 3.7 });
    }
    for (let i = 0; i < 8; i++) {
      const iz = 468 + i * 50, lane = laneAt(iz), side = i % 2 ? 1 : -1;
      fallingIcicles.push({ id: nextId++, kind: 'lightning', x: lane.x + side * 2.8, z: iz, r: 2.65, period: 5.2, phase: i * 1.15, warn: 1.25, impact: .40, dmg: 14 });
    }
    for (const [mz, amp, spd, ph] of [[516, 4.9, .95, 0], [674, 5.2, 1.0, 1.4], [818, 4.9, .92, 2.9]]) {
      movingFloes.push({ id: nextId++, z: mz, ampX: amp, speed: spd, phase: ph, rx: 3.5, rz: 5.0 });
    }
    floes.push({ x: laneAt(644).x, z: 644, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(644, 0, 12.8, 7.4, 25, true, true);
    movingTargets.push({ id: nextId++, z: 758, ampX: 6.6, speed: 1.85, phase: 1.0, r: 1.25, hp: 52, coins: 78, givesCard: false });
    airdropPoints.push({ id: 2, x: laneAt(726).x, z: 726, name: '海蚀柱空投', teamCoins: 55 });
    for (const [rz, side] of [[538, 1], [786, -1]]) {
      const lane = laneAt(rz), rx = lane.x + side * (lane.halfWidth - 3.4);
      floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true });
      rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 65, givesCard: true, label: '雷暴受困同伴 · F' });
    }

    // Seg 2 (880-1340m): Shipwreck Maelstrom — Twin Storm Vortices + 4 surging sea jets!
    for (let z = 910; z <= 1320; z += 54) {
      const lane = laneAt(z), idx = Math.floor(z / 54), side = idx % 2 ? 1 : -1;
      oilPools.push({ id: nextId++, x: lane.x + side * 2.5, z, rx: 3.6, rz: 4.8 });
      fishes.push({ id: nextId++, x: lane.x - side * 4.4, z: z - 8, coins: 24, energy: 18 });
      if (idx % 3 === 1) floes.push({ x: lane.x - side * (lane.halfWidth - 3.4), z: z + 18, rx: 3.3, rz: 5.2, cleanPad: true });
    }
    for (const [vz, offX] of [[972, -2.1], [1166, 2.1]]) {
      const vx = laneAt(vz).x + offX;
      vortices.push({ id: nextId++, x: vx, z: vz, radius: 6.9, pull: 9.0 });
      targets.push({ id: nextId++, kind: 'crate', x: vx, z: vz, r: 1.38, hp: 20, coins: 85, givesCard: true, isVortexGold: true });
    }
    for (let i = 0; i < 4; i++) {
      const jz = [934, 1048, 1138, 1262][i], lane = laneAt(jz);
      steamJets.push({ id: nextId++, x: lane.x, z: jz, width: lane.halfWidth * 1.85, depth: 3.2, period: 5.8, phase: i * 1.45, warn: 1.45, active: 1.6, dmg: 13, oil: 10 });
    }
    for (let i = 0; i < 5; i++) explosiveBarrels.push({ id: nextId++, z: 956 + i * 74, ampX: 4.4, speed: .86 + (i % 3) * .2, phase: i * 1.3, r: 1.26, blastRadius: 8.0, coins: 38, givesCard: i === 2 });
    floes.push({ x: laneAt(1216).x, z: 1216, rx: 3.6, rz: 5.2, cleanPad: true });
    addJumpRamp(1216, 0, 12.8, 7.4, 25, true, true);
    movingTargets.push({ id: nextId++, z: 1094, ampX: 6.6, speed: 1.9, phase: .7, r: 1.25, hp: 52, coins: 82, givesCard: true });
    airdropPoints.push({ id: 3, x: laneAt(1108).x, z: 1108, name: '漩涡海空投', teamCoins: 60 });
    { const rz = 1288, lane = laneAt(rz), rx = lane.x + (lane.halfWidth - 3.4); floes.push({ x: rx, z: rz, rx: 3.8, rz: 5.8, cleanPad: true }); rescues.push({ id: nextId++, x: rx, z: rz, teamCoins: 90, givesCard: true, label: '断崖受困同伴 · F' }); }

    // Seg 3 (1340-1800m): Lighthouse Cliff Finale
    for (let z = 1378; z <= 1742; z += 60) {
      const lane = laneAt(z), side = (Math.floor(z / 60) % 2) ? 1 : -1;
      boostGates.push({ id: nextId++, x: lane.x - side * 2.8, z: z + 18, width: 4.6, boost: 5.5, duration: 2.5 });
      targets.push({ id: nextId++, kind: z > 1630 ? 'crate' : 'krill', x: lane.x + side * 3.8, z: z + 32, r: 1.15, hp: 22, coins: z > 1630 ? 52 : 28, givesCard: z > 1630 });
    }
    addJumpRamp(1522, 0, 13.2, 7.8, 28, true, true);
    movingTargets.push({ id: nextId++, z: 1628, ampX: 6.2, speed: 2.0, phase: 1.8, r: 1.25, hp: 54, coins: 85, givesCard: true });
    airdropPoints.push({ id: 4, x: laneAt(1576).x, z: 1576, name: '灯塔绝海空投', teamCoins: 65 });
  }

  // Deterministic time-based dynamic position helpers
  function movingFloeX(mf, time) {
    return laneAt(mf.z).x + Math.sin(time * mf.speed + mf.phase) * mf.ampX;
  }
  function movingTargetPos(mt, time) {
    const lane = laneAt(mt.z);
    return {
      x: lane.x + Math.sin(time * mt.speed + mt.phase) * mt.ampX,
      z: mt.z + Math.cos(time * mt.speed * .65 + mt.phase) * 2.2,
    };
  }
  function barrelPos(eb, time) {
    const lane = laneAt(eb.z);
    return { x: lane.x + Math.sin(time * eb.speed + eb.phase) * eb.ampX, z: eb.z };
  }
  function snowballState(sb, time) {
    const cyc = ((time + sb.phase) % sb.period) / sb.period;
    const active = cyc >= .32;
    const u = active ? (cyc - .32) / .68 : 0;
    const x = sb.baseX + sb.dir * (-sb.spanX + u * sb.spanX * 2);
    return { x, z: sb.z, active, warning: cyc < .32, prog: cyc / .32, u };
  }
  function icicleState(ic, time) {
    const cyc = (time + ic.phase) % ic.period;
    const warnStart = ic.period - ic.warn - ic.impact;
    const impactStart = ic.period - ic.impact;
    const warning = cyc >= warnStart && cyc < impactStart;
    const active = cyc >= impactStart;
    const warnProg = warning ? (cyc - warnStart) / ic.warn : (active ? 1 : 0);
    return { warning, active, warnProg };
  }
  function steamJetState(sj, time) {
    const cyc = (time + sj.phase) % sj.period;
    const warnStart = sj.period - sj.warn - sj.active;
    const activeStart = sj.period - sj.active;
    return { warning: cyc >= warnStart && cyc < activeStart, active: cyc >= activeStart };
  }

  function terrainAt(x, z, time = 0) {
    if (z >= BOSS_ARENA_START) return Math.abs(x) <= 6.5 ? 'ice' : 'water';
    const seg = segmentAt(z, segments);
    if (seg.baseTerrain === 'ice') return 'ice';
    for (const f of floes) {
      const dx = (x - f.x) / f.rx, dz = (z - f.z) / f.rz;
      if (dx * dx + dz * dz <= 1) return 'ice';
    }
    for (const mf of movingFloes) {
      if (Math.abs(z - mf.z) > mf.rz + 1) continue;
      const mx = movingFloeX(mf, time);
      const dx = (x - mx) / mf.rx, dz = (z - mf.z) / mf.rz;
      if (dx * dx + dz * dz <= 1) return 'ice';
    }
    return 'water';
  }

  function windAt(time, z) {
    if (def.themeGroup === 'global') return { strength: 0, warning: false };
    if (z < 1340 || z >= BOSS_ARENA_START) return { strength: 0, warning: false };
    const cycle = time % 15;
    if (cycle >= 6 && cycle < 9) return { strength: 0, warning: true };
    if (cycle >= 9 && cycle < 13.5) {
      return { strength: Math.max(0, Math.sin(((cycle - 9) / 4.5) * Math.PI)), warning: false };
    }
    return { strength: 0, warning: false };
  }

  function isBehindShelter(x, z) {
    for (const s of shelters) {
      if (Math.abs(x - s.x) < s.rx * 1.45 && z > s.z - 5.5 && z < s.z + 1.5) return true;
    }
    return false;
  }

  function isGateBlocked(gate, time, extraClosedUntil = 0) {
    if (time < extraClosedUntil) return true;
    const cyc = (time + gate.phase) % gate.period;
    return cyc < gate.closedDuration;
  }

  function canyonPickupsNear(zMin, zMax) {
    const list = [];
    const first = Math.max(BOSS_ARENA_START + 35, Math.ceil(zMin / 42) * 42);
    for (let z = first; z <= zMax; z += 42) {
      const k = Math.round(z / 42);
      const side = (k % 2) ? 1 : -1;
      list.push({ id: 90000 + k * 2, kind: 'fish', x: side * 8.6, z, coins: 24, energy: 18 });
      list.push({ id: 90001 + k * 2, kind: k % 3 === 0 ? 'crate' : 'krill', x: -side * 3.8, z: z + 18, r: 1.05, hp: 20, coins: k % 3 === 0 ? 35 : 20, givesCard: k % 3 === 0 });
    }
    return list;
  }

  return {
    id: actualId,
    themeGroup: def.themeGroup || 'polar',
    exclusiveBossId: def.exclusiveBossId || 'drill_leviathan',
    name: def.name,
    landmarkStyle: def.landmarkStyle,
    isTutorial: false,
    seed,
    length: RACE_MAP_LENGTH,
    bossStart: BOSS_ARENA_START,
    segments,
    checkpoints,
    boostGates,
    targets,
    fishes,
    plastics,
    nets,
    oilPools,
    touristGates,
    rescues,
    shelters,
    floes,
    splits,
    iceCave,
    sunkenHullZone,
    fallingIcicles,
    ramps,
    airPickups,
    vortices,
    movingFloes,
    movingTargets,
    explosiveBarrels,
    steamJets,
    snowballs,
    airdropPoints,
    movingFloeX,
    movingTargetPos,
    barrelPos,
    snowballState,
    icicleState,
    steamJetState,
    laneAt,
    segmentAt: z => segmentAt(z, segments),
    terrainAt,
    windAt,
    isBehindShelter,
    isGateBlocked,
    canyonPickupsNear,
  };
}

// Compact 240m Live 3D Interactive Training Course (~30s learn-by-doing, zero walls of text!)
//   0-85m   : Dawn Ice Sprint + Aurora Jump Ramp & Aerial Golden Krill Arc (Stage 1: Slide & Jump)
//   85-165m : Thermal Sea Strait + 3 Glowing Chain-Explosive Red Oil Barrels (Stage 2: Ice Shard Snipe)
//   165-240m: Polar Mirror Iceway + Card Shop Practice & Aurora Boss Gate (Stage 3: Buy & Cast Ace Card)
//   240m+   : Boss Pursuit Canyon where 2 AI Allies warp in alongside player to shred training Boss (Stage 4: Gear E + Ult Q)
export function createTutorialMap(seed = 20260430) {
  const bossStart = TUTORIAL_ARENA_START;
  const segments = [
    { id: 0, startZ: 0, endZ: 85, name: '特训 1/4 · 冰面滑行飞跃', sky: '#6ebee8', water: '#147ca8', sun: '#ffd8a2', rim: '#ffbe74', baseTerrain: 'ice' },
    { id: 1, startZ: 85, endZ: 165, name: '特训 2/4 · 冰晶爆破清油', sky: '#55b4dc', water: '#0e749e', sun: '#fff4dc', rim: '#78d4ff', baseTerrain: 'water' },
    { id: 2, startZ: 165, endZ: bossStart, name: '特训 3/4 · 战术买卡甩卡', sky: '#2f5488', water: '#104e7a', sun: '#c8eeff', rim: '#6effdc', baseTerrain: 'ice' },
    { id: 4, startZ: bossStart, endZ: Infinity, name: '特训 4/4 · 队友驰援破盾 Boss', sky: '#1b3864', water: '#0b385c', sun: '#d4eeff', rim: '#5effdc', baseTerrain: 'mixed' },
  ];

  const laneAt = z => {
    if (z >= bossStart - 16) {
      const blend = Math.max(0, Math.min(1, (z - (bossStart - 16)) / 22));
      const preX = Math.sin(z * .016) * 1.4;
      return { x: preX * (1 - blend), halfWidth: 11.4 + 0.6 * blend };
    }
    return { x: Math.sin(z * .016) * 1.4, halfWidth: 11.4 };
  };

  const checkpoints = [
    { id: 0, z: 85, name: '红油桶海域', bonus: 30 },
    { id: 1, z: 165, name: '王牌冰道', bonus: 40 },
    { id: 2, z: bossStart, name: '极光决战门', bonus: 60 },
  ];

  const boostGates = [
    { id: 0, x: laneAt(22).x, z: 22, width: 6.4, boost: 4.5, duration: 2.2 },
    { id: 1, x: laneAt(188).x, z: 188, width: 6.4, boost: 5.0, duration: 2.4 },
  ];

  // Stage 1: Prominent Aurora Jump Ramp + glistening arc of 6 aerial krill + airborne card crate!
  const ramp1X = laneAt(44).x;
  const ramp2X = laneAt(210).x;
  const ramps = [
    { id: 0, x: ramp1X, z: 44, width: 7.4, length: 9.2, launchVy: 12.8, launchBoost: 5.6, isAurora: true },
    { id: 1, x: ramp2X, z: 210, width: 6.8, length: 8.6, launchVy: 12.2, launchBoost: 5.2, isAurora: true },
  ];
  const airPickups = [];
  let apId = 0;
  for (let k = 0; k < 6; k++) {
    const u = (k + 1) / 7;
    const az = 44 + 6 + u * 21;
    airPickups.push({
      id: apId++, x: ramp1X, y: 1.5 + Math.sin(u * Math.PI) * 3.5, z: az,
      r: k === 3 ? 1.15 : .88, coins: k === 3 ? 28 : 16, givesCard: k === 3,
    });
  }

  // Stage 2: Sea strait with safe stepping floes, oil slicks & 3 big chain-explosive Red Oil Barrels + crates!
  const floes = [
    { id: 0, x: laneAt(98).x - 4.8, z: 98, rx: 3.6, rz: 4.2, cleanPad: true },
    { id: 1, x: laneAt(126).x + 5.0, z: 126, rx: 3.6, rz: 4.2, cleanPad: false },
    { id: 2, x: laneAt(150).x - 4.4, z: 150, rx: 3.8, rz: 4.4, cleanPad: true },
  ];
  const oilPools = [
    { id: 0, x: laneAt(110).x + 0.4, z: 110, rx: 4.2, rz: 4.4 },
    { id: 1, x: laneAt(134).x - 0.6, z: 134, rx: 4.4, rz: 4.6 },
  ];
  const explosiveBarrels = [
    { id: 0, x: laneAt(108).x, z: 108, driftAmp: 1.2, driftFreq: .9, phase: 0, r: 1.35, blastRadius: 8.5, coins: 40, givesCard: false },
    { id: 1, x: laneAt(124).x - 1.2, z: 124, driftAmp: 1.4, driftFreq: .8, phase: 1.4, r: 1.35, blastRadius: 8.5, coins: 40, givesCard: false },
    { id: 2, x: laneAt(140).x + 1.0, z: 140, driftAmp: 1.2, driftFreq: .85, phase: 2.6, r: 1.35, blastRadius: 8.5, coins: 40, givesCard: false },
    // Fallback safety barrel right before the card zone so player never runs out of barrels to snipe!
    { id: 3, x: laneAt(156).x, z: 156, driftAmp: 0.8, driftFreq: .7, phase: .8, r: 1.4, blastRadius: 8.5, coins: 40, givesCard: false },
  ];

  const targets = [
    { id: 0, kind: 'crate', x: laneAt(96).x + 2.4, z: 96, r: 1.15, hp: 14, coins: 30, givesCard: false },
    { id: 1, kind: 'krill', x: laneAt(118).x + 3.6, z: 118, r: 1.05, hp: 14, coins: 24, givesCard: false },
    { id: 2, kind: 'crate', x: laneAt(176).x - 2.2, z: 176, r: 1.15, hp: 14, coins: 35, givesCard: false },
  ];

  const fishes = [
    { id: 0, x: laneAt(16).x - 2.2, z: 16, coins: 18, energy: 22 },
    { id: 1, x: laneAt(16).x + 2.2, z: 16, coins: 18, energy: 22 },
    { id: 2, x: laneAt(92).x - 2.0, z: 92, coins: 20, energy: 22 },
    { id: 3, x: laneAt(148).x + 2.4, z: 148, coins: 20, energy: 22 },
    { id: 4, x: laneAt(196).x - 2.4, z: 196, coins: 22, energy: 24 },
  ];

  const barrelPos = (eb, time) => ({
    x: eb.x + Math.sin(time * eb.driftFreq + eb.phase) * eb.driftAmp,
    z: eb.z,
  });

  function terrainAt(x, z) {
    if (z >= bossStart) return Math.abs(x) <= 6.5 ? 'ice' : 'water';
    const seg = segmentAt(z, segments);
    if (seg.baseTerrain === 'ice') return 'ice';
    for (const f of floes) {
      const dx = (x - f.x) / f.rx, dz = (z - f.z) / f.rz;
      if (dx * dx + dz * dz <= 1) return 'ice';
    }
    return 'water';
  }

  function canyonPickupsNear(zMin, zMax) {
    const list = [];
    const first = Math.max(bossStart + 28, Math.ceil(zMin / 38) * 38);
    for (let z = first; z <= zMax; z += 38) {
      const k = Math.round(z / 38);
      const side = (k % 2) ? 1 : -1;
      list.push({ id: 90000 + k * 2, kind: 'fish', x: side * 7.6, z, coins: 24, energy: 20 });
      list.push({ id: 90001 + k * 2, kind: 'crate', x: -side * 3.4, z: z + 15, r: 1.05, hp: 16, coins: 35, givesCard: true });
    }
    return list;
  }

  return {
    id: 'tutorial_course',
    name: '极地 30 秒互动特训',
    landmarkStyle: 'rift',
    isTutorial: true,
    seed,
    length: bossStart,
    bossStart,
    segments,
    checkpoints,
    boostGates,
    targets,
    fishes,
    plastics: [],
    nets: [],
    oilPools,
    touristGates: [],
    rescues: [],
    shelters: [],
    floes,
    splits: [],
    iceCave: { startZ: -999, endZ: -998 },
    sunkenHullZone: { startZ: -999, endZ: -998 },
    fallingIcicles: [],
    ramps,
    airPickups,
    vortices: [],
    movingFloes: [],
    movingTargets: [],
    explosiveBarrels,
    steamJets: [],
    snowballs: [],
    airdropPoints: [],
    movingFloeX: () => 0,
    movingTargetPos: () => ({ x: 0, z: 0 }),
    barrelPos,
    snowballState: () => ({ active: false, x: 0 }),
    icicleState: () => ({ warning: false, active: false, fall: 0 }),
    steamJetState: () => ({ warning: false, active: false }),
    laneAt,
    segmentAt: z => segmentAt(z, segments),
    terrainAt,
    windAt: () => ({ strength: 0, warning: false }),
    isBehindShelter: () => false,
    isGateBlocked: () => false,
    canyonPickupsNear,
  };
}
