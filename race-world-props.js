// Rich Panoramic Polar Background & Front-Half Interactive 3D Course Wonders Module
// 1. Panoramic Background (buildRichBackground):
//    - Monumental Antarctic Tabular Icebergs & Gothic Glacier Spires on both horizons
//    - Spinning Polar Wind-Turbine Farms on cliff tops
//    - Polar Astronomical Observatory Domes & Colorful Research Container Villages
//    - Cross-Canyon Animated Red Polar Cableway Gondolas
//    - Circling Red/White Polar Rescue Helicopter (spinning main & tail rotors + strobe!)
//    - Floating Weather Balloons, Distant Cruising Icebreaker Ship & Breaching Humpback Whales
//    - Soft Volumetric Polar Cloud Deck & Ice-Halo Polar Moon in Seg 3 / Boss Canyon!
// 2. Front-Half Dynamic Course Wonders (buildFrontHalfCourse):
//    - Seg 0: Forking Glacier Island, Luminous Blue-Ice Cave Tunnel & Falling Ceiling Icicles
//    - 5 Auto High-Speed 3D Jump Ramps (standard blue-ice & Seg 3 Aurora ramps) + Aerial Krill Arcs & Crates
//    - Seg 1: 2 Swirling Plastic Vortices (custom GLSL spiral shader + debris rings), 3 Moving Ice Floes,
//             Abandoned Shipwreck Ribs & Broken Research Pier
//    - Seg 2: Half-Sunken Mega-Tanker Steel Hull Passage, 8 Flashing Red Explosive Oil Barrels,
//             3 Periodic Sweeping Steam/Oil Jets with warning ribbons
//    - Seg 3: 4 Rolling Avalanche Snowballs with trajectory rails
//    - Global: 5 Fleeing King Krill Snipe Targets & 4 Towering Contested Airdrop Supply Beacons!

import * as THREE from './vendor/three.module.js';
import { createMeshKit } from './polar-art.js?v=4.0.0-release';
import { formBerg, iceLip, WATER_LEVEL } from './hazard-scene.js?v=4.0.0-release';
import { createFresnelMat } from './race-boss-models.js?v=4.0.0-release';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

// =========================================================================
// GLOBAL NON-POLAR BIOME CINEMATIC WONDER BUILDERS (Coral / Kelp / Abyss)
// =========================================================================

// 共享深渊热液烟囱体积烟雾与火星粒子时钟（确保赛道与峡谷所有烟囱同步动态翻滚！）
const smokerTimeUni = { value: 0 };

// 辅助：用曲线管和圆钝梢头构建粗壮、多级分叉的真实鹿角珊瑚枝（彻底杜绝细尖牙签！）
function addStaghornBranch(k, base, dir, len, rBase, colBase, colTip, fCoral, fTip, depth = 1, seed = 0) {
  const bx = base[0], by = base[1], bz = base[2];
  const mx = bx + dir[0] * len * .52 + Math.sin(seed * 3.1) * len * .14;
  const my = by + dir[1] * len * .54 + .18;
  const mz = bz + dir[2] * len * .52 + Math.cos(seed * 2.7) * len * .14;
  const tx = bx + dir[0] * len + Math.sin(seed * 1.9 + 1.2) * len * .18;
  const ty = by + dir[1] * len + .24;
  const tz = bz + dir[2] * len + Math.cos(seed * 2.3 + .8) * len * .18;
  const rMid = rBase * .76, rTip = Math.max(.14, rBase * .54);
  k.tube([base, [mx, my, mz], [tx, ty, tz]], [rBase, rMid, rTip], colBase, 7, fCoral);
  // 圆钝生长尖端帽
  k.ball([tx, ty, tz], rTip * 1.08, colTip, fTip, 7, 5);
  if (depth > 0) {
    for (const s of [-1, 1]) {
      const yaw = s * (.58 + .18 * Math.sin(seed + s));
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      const ndx = dir[0] * c - dir[2] * sn;
      const ndz = dir[0] * sn + dir[2] * c;
      const ndy = Math.min(1.0, dir[1] + .34);
      const nl = Math.hypot(ndx, ndy, ndz) || 1;
      addStaghornBranch(k, [mx, my, mz], [ndx / nl, ndy / nl, ndz / nl], len * .62, rMid * .84, colBase, colTip, fCoral, fTip, depth - 1, seed + s * 2.4 + 1.7);
    }
  }
}

// 辅助：雕刻双面厚实、带起伏波浪唇缘与辐射肋纹的桌状板珊瑚（仰视同样饱满厚实，绝非单面纸片！）
function addTableCoral(k, pos, rad, tiltX, tiltZ, colBody, colRim, fCoral, seed = 0) {
  const [px, py, pz] = pos;
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX), cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
  const xf = (lx, ly, lz) => {
    const y1 = ly * cx - lz * sx, z1 = ly * sx + lz * cx;
    const rx = lx * cz - y1 * sz, ry = lx * sz + y1 * cz;
    return [px + rx, py + ry, pz + z1];
  };
  // 短粗钙化基座柄（确保深埋入母岩，绝不悬空）
  k.tube([xf(0, -1.25, 0), xf(0, -.35, 0), xf(0, .18, 0)], [rad * .24, rad * .36, rad * .44], '#8f7d68', 8, fCoral);
  // 闭合厚盘截面（顶面波浪杯盘 + 圆润厚唇缘 + 辐射底肋！）
  k.grid(20, 8, (u, v) => {
    const a = u * Math.PI * 2;
    const scallop = 1 + .13 * Math.sin(a * 7 + seed) + .08 * Math.cos(a * 11 - seed);
    const prof = v < .5
      ? { r: rad * (.18 + (v / .5) * .82) * scallop, y: -.38 + Math.pow(v / .5, .7) * .42 } // 饱满底盘
      : { r: rad * (1.0 - ((v - .5) / .5) * .86) * scallop, y: .04 + Math.sin(((v - .5) / .5) * Math.PI) * .26 + Math.sin(a * 9 + seed) * .09 }; // 起伏盘面
    const lip = Math.abs(v - .5) < .14;
    const col = lip ? colRim : (v < .42 ? '#7d6a56' : colBody);
    const [wx, wy, wz] = xf(Math.cos(a) * prof.r, prof.y, Math.sin(a) * prof.r);
    return [wx, wy, wz, col, fCoral];
  }, { wrapU: true });
}

// 辅助：雕刻带波浪回纹沟壑的脑珊瑚（Brain Coral）
function addBrainCoral(k, pos, rad, colRidge, colGroove, fCoral, seed = 0) {
  const [px, py, pz] = pos;
  k.grid(16, 10, (u, v) => {
    const a = u * Math.PI * 2;
    const phi = v * Math.PI * .64;
    const maze = Math.sin(a * 6 + Math.sin(phi * 11 + seed) * 1.45) * Math.cos(phi * 9 + seed);
    const bump = 1 + maze * .085;
    const r = Math.sin(phi) * rad * bump;
    const y = Math.cos(phi) * rad * .74 * bump;
    return [px + Math.cos(a) * r, py + y, pz + Math.sin(a) * r, maze > .12 ? colRidge : colGroove, fCoral];
  }, { wrapU: true });
}

// 辅助：海葵肉质垂挂触须丛
function addAnemoneCluster(k, pos, scale, colBase, colTip, fCoral, fGlow, seed = 0, hang = false) {
  const [px, py, pz] = pos;
  const sgn = hang ? -1 : 1;
  k.ball([px, py, pz], [scale * .62, scale * .34, scale * .62], colBase, fCoral, 8, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed;
    const r = scale * (.42 + (i % 2) * .28);
    const h = scale * (.95 + (i % 3) * .28);
    const p1 = [px + Math.cos(a) * r * .55, py + sgn * h * .45, pz + Math.sin(a) * r * .55];
    const p2 = [px + Math.cos(a + .35) * r * 1.15, py + sgn * h, pz + Math.sin(a + .35) * r * 1.15];
    k.tube([[px + Math.cos(a) * scale * .24, py, pz + Math.sin(a) * scale * .24], p1, p2], [scale * .14, scale * .10, scale * .065], colBase, 5, fCoral);
    k.ball(p2, scale * .085, colTip, fGlow, 6, 4);
  }
}

// --- CORAL REEF: 多孔分层石灰岩拱门 + 桌珊瑚/脑珊瑚/粗壮多级鹿角珊瑚 + 悬垂发光海葵！ ---
export function buildCoralArch(matteMat, span = 29, seed = 1, organicMat = matteMat) {
  const g = new THREE.Group();
  const kRock = createMeshKit();
  const kOrg = createMeshKit();
  const F_ROCK = [.94, .02, 0], F_CORAL = [.66, .08, 0], F_TIP = [.22, .16, .95], F_GLOW = [.14, .12, 1.85];
  const half = span * .5;
  const palettes = [
    ['#d64d68', '#f59862', '#ffd27a', '#3cd4b8'],
    ['#c8427a', '#f282a8', '#ffb06c', '#58e4d4'],
    ['#9842b8', '#e66c9c', '#ffbc66', '#44e6c0'],
  ];
  const [cBase, cMid, cTip, cTeal] = palettes[Math.abs(Math.floor(seed)) % palettes.length];
  const pts = Array.from({ length: 21 }, (_, i) => {
    const u = i / 20, a = u * Math.PI;
    return [
      Math.cos(a) * half * (1 + .07 * Math.sin(a * 5 + seed)),
      -.8 + Math.pow(Math.sin(a), .78) * 14.8 + Math.sin(a * 4 + seed) * .85,
      Math.sin(u * Math.PI * 2.5 + seed) * 1.4,
    ];
  });
  // 1) 多孔分层石灰岩拱桥本体（哑光 matteMat，彻底消除塑料光滑感与泥巴桥！）
  kRock.grid(32, 14, (u, v) => {
    const a = u * Math.PI, phi = v * Math.PI * 2;
    const cx = Math.cos(a) * half * (1 + .07 * Math.sin(a * 5 + seed));
    const cy = -.8 + Math.pow(Math.sin(a), .78) * 14.8 + Math.sin(a * 4 + seed) * .85;
    const cz = Math.sin(u * Math.PI * 2.5 + seed) * 1.4;
    const strata = .18 * Math.sin(cy * 1.8 + a * 3) + .22 * Math.sin(a * 11 + phi * 3 + seed) + .14 * Math.cos(phi * 5 - a * 9);
    const taper = 1.65 - .82 * Math.pow(Math.sin(a), .75);
    const rad = (2.15 * taper) * (1 + strata);
    const nx = Math.cos(a), ny = Math.sin(a);
    const px = cx + nx * Math.cos(phi) * rad;
    const py = cy + ny * Math.cos(phi) * rad;
    const pz = cz + Math.sin(phi) * rad * 1.38;
    const topSun = ny * Math.cos(phi);
    const col = topSun > .38 ? '#d6c8ad' : (topSun < -.22 ? '#6e6456' : (Math.sin(cy * 2.6 + phi * 4) > .2 ? '#b6a58a' : '#8e806a'));
    return [px, py, pz, col, F_ROCK];
  }, { wrapV: true });
  // 底部礁石基座与海蚀石块
  for (const s of [-1, 1]) {
    const bx = s * (half + .6);
    kRock.grid(16, 8, (u, v) => {
      const a = u * Math.PI * 2, r = (5.4 - v * 2.4) * (1 + .24 * Math.sin(a * 5 + seed) + .12 * Math.cos(a * 9));
      const y = -.6 + v * 5.2 + Math.sin(a * 7) * .28;
      return [bx + Math.cos(a) * r, y, Math.sin(a) * r * 1.15, v > .72 ? '#cabca0' : (v < .28 ? '#6e6656' : '#9c8f78'), F_ROCK];
    }, { wrapU: true });
    // 礁石侧翼小岩台
    kRock.ball([s * (half + 3.2), 1.4, -2.4], [2.8, 2.1, 2.6], '#8f826c', F_ROCK, 10, 6);
    kRock.ball([s * (half - 1.2), 1.1, 2.8], [2.4, 1.8, 2.2], '#b4a68c', F_ROCK, 9, 6);
    // 悬垂钟乳石牙在拱腹两侧
    for (let d = 0; d < 4; d++) {
      const idx = s < 0 ? 4 + d : 16 - d;
      const p = pts[idx];
      kRock.rod([p[0], p[1] - 1.6, p[2] + (d % 2 ? .9 : -.9)], [p[0], p[1] - 3.6 - (d % 2) * .9, p[2] + (d % 2 ? .9 : -.9)], .48, .12, '#7d7262', 6, F_ROCK);
    }
  }
  // 2) 有机活珊瑚群落（正面前缘 -Z、拱脊与拱腹全面丰满绽放，绝无秃灰石头桥！）
  for (const s of [-1, 1]) {
    addTableCoral(kOrg, [s * (half - 1.2), 4.4, -2.5], 3.1, -.36, s * .22, cBase, cTip, F_CORAL, seed + s);
    addTableCoral(kOrg, [s * (half - .8), 7.4, -2.0], 2.7, -.42, s * .25, cTeal, '#aaf8ec', F_CORAL, seed + s * 3);
    addTableCoral(kOrg, [s * (half + 1.0), 2.5, -2.6], 2.8, -.28, -s * .12, cMid, cTip, F_CORAL, seed + s * 5);
    addBrainCoral(kOrg, [s * (half - 1.4), 2.2, -3.2], 1.95, cTip, '#7d344a', F_CORAL, seed + s);
    addBrainCoral(kOrg, [s * (half + 1.8), 3.6, -2.1], 1.8, '#f4c06c', '#7c4c24', F_CORAL, seed + 2 * s);
    addStaghornBranch(kOrg, [s * (half - 1.4), 4.4, -1.8], [-s * .42, .72, -.52], 3.8, .54, cBase, cTip, F_CORAL, F_TIP, 1, seed + s * 4);
    addStaghornBranch(kOrg, [s * (half + .6), 5.6, -1.6], [s * .28, .85, -.42], 3.2, .46, cMid, '#ffe48e', F_CORAL, F_TIP, 1, seed + s * 6);
    addAnemoneCluster(kOrg, [s * (half - 3.6), 7.8, -.8], 1.35, '#e8528a', '#ffd878', F_CORAL, F_GLOW, seed + s, true);
  }
  // 拱桥脊顶及正面 -Z 缘：密集交错布满厚盘桌珊瑚、脑珊瑚与朝前盛开的粗壮多级鹿角珊瑚冠！
  for (let i = 3; i <= 17; i += 2) {
    const p = pts[i];
    const sideZ = (i % 4 === 1 ? -1.1 : -1.55);
    // 面向相机的立体厚盘桌珊瑚（倾角朝下朝前，完整展现绚丽盘面！）
    addTableCoral(kOrg, [p[0], p[1] + .35, p[2] + sideZ * .95], 2.2 + (i === 9 || i === 11 ? .7 : 0), -.65, -.12 * Math.cos((i / 20) * Math.PI), i % 4 === 3 ? cBase : cTeal, cTip, F_CORAL, seed + i);
    // 脑珊瑚紧嵌拱门正面额壁
    addBrainCoral(kOrg, [p[0] + (i % 4 === 1 ? -.7 : .7), p[1] - .15, p[2] - 1.85], 1.35, i % 4 === 1 ? cMid : '#f5b858', '#682442', F_CORAL, seed + i * 1.4);
    // 粗壮鲜艳双分叉鹿角珊瑚冠从拱顶与前缘向外绽放
    addStaghornBranch(kOrg, [p[0], p[1] + .85, p[2] - .4], [Math.sin(i * 1.2) * .38, .88, -.38], 3.5 + (i === 9 ? .9 : 0), .50, i % 3 ? cBase : cMid, cTip, F_CORAL, F_TIP, 1, seed + i * 1.7);
    if (i % 4 === 1) {
      addStaghornBranch(kOrg, [p[0] + .5, p[1] + .15, p[2] - 1.4], [-Math.sin(i * .9) * .35, .52, -.72], 2.9, .44, cTeal, '#b4ffee', F_CORAL, F_TIP, 1, seed + i * 2.1);
    }
    // 拱腹悬垂发光海葵丛
    if (i >= 5 && i <= 15 && i % 2 === 1) {
      addAnemoneCluster(kOrg, [p[0], p[1] - 1.35, p[2] + (i % 4 === 1 ? .4 : -.9)], 1.22, i % 3 ? '#ff5888' : '#32d8b8', '#ffe896', F_CORAL, F_GLOW, seed + i, true);
    }
  }
  const rockMesh = new THREE.Mesh(kRock.build(), matteMat);
  rockMesh.castShadow = true; rockMesh.receiveShadow = true;
  const orgMesh = new THREE.Mesh(kOrg.build(), organicMat);
  orgMesh.castShadow = true; orgMesh.receiveShadow = true;
  g.add(rockMesh, orgMesh);
  return g;
}

// --- CORAL REEF: 真实热带白沙环礁岛（风蚀沙脊+10节环纹椰干+9片羽状锯齿椰叶+礁石贝壳珊瑚丛！） ---
export function buildCoralAtollIsland(matteMat, radius = 9.5, seed = 1, organicMat = matteMat) {
  const g = new THREE.Group();
  const kRock = createMeshKit();
  const kOrg = createMeshKit();
  const F_SAND = [.95, .01, 0], F_ROCK = [.92, .03, 0], F_WOOD = [.84, .04, 0], F_LEAF = [.52, .10, 0], F_CORAL = [.64, .08, 0];
  // 不对称风蚀白沙脊 + 浅滩泡沫环
  kRock.grid(26, 10, (u, v) => {
    const a = u * Math.PI * 2;
    const warp = 1 + .18 * Math.sin(a * 3 + seed) + .10 * Math.cos(a * 5 - seed * 1.4);
    const r = radius * v * warp;
    const ridge = Math.sin(a + seed) * .42 * (1 - v) * v * 4;
    const y = (1 - v * v) * (2.5 + .55 * Math.sin(seed * 1.7)) + ridge - .35;
    const col = v > .88 ? '#a4f2ee' : (v > .72 ? '#e0d3b6' : (v > .35 ? '#f5eed8' : '#fcf6e8'));
    return [Math.cos(a) * r, y, Math.sin(a) * r, col, F_SAND];
  }, { wrapU: true });
  // 岸边多孔石灰岩块与潮间礁石
  for (let i = 0; i < 6; i++) {
    const ra = i * 1.05 + seed * .8;
    const rx = Math.cos(ra) * radius * (.66 + (i % 2) * .12), rz = Math.sin(ra) * radius * (.66 + (i % 2) * .12);
    kRock.grid(10, 6, (u, v) => {
      const a = u * Math.PI * 2, rad = (1.1 + (i % 3) * .35) * Math.sin(v * Math.PI * .78) * (1 + .22 * Math.sin(a * 5 + i));
      return [rx + Math.cos(a) * rad, -.1 + Math.cos(v * Math.PI * .78) * -.9 + 1.0, rz + Math.sin(a) * rad, v > .65 ? '#b4a58a' : '#786d5c', F_ROCK];
    }, { wrapU: true });
  }
  // 2 棵 14 节环纹弯干、5 颗椰果与 12 片锯齿羽状下垂椰叶的电影级椰子树！
  for (let p = 0; p < 2; p++) {
    const px = (p ? 1 : -1) * radius * .22;
    const pz = p ? -.9 : 1.0;
    const h = 8.6 + p * 2.0;
    const leanX = (p ? -1 : 1) * 2.65;
    const leanZ = Math.sin(seed + p * 2.1) * 1.45;
    const segs = 14;
    const trunkPts = [];
    const trunkRads = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      trunkPts.push([px + leanX * Math.pow(t, 1.5), 1.25 + h * t, pz + leanZ * Math.pow(t, 1.5)]);
      const rootFlare = i === 0 ? .34 : (i === 1 ? .18 : (i === 2 ? .07 : 0));
      const ringBulge = (i % 2 === 0 ? .048 : -.018);
      trunkRads.push(.42 * (1 - t * .46) + rootFlare + ringBulge);
    }
    kRock.tube(trunkPts, trunkRads, '#7e5a37', 9, F_WOOD);
    for (let i = 1; i < segs; i++) {
      const pt = trunkPts[i];
      kRock.ring(pt, [leanX * .18, 1, leanZ * .18], trunkRads[i] + .035, trunkRads[i] + .035, .06, '#52371d', 9, 4, F_WOOD);
    }
    const top = trunkPts[segs];
    for (let c = 0; c < 5; c++) {
      const ca = (c / 5) * Math.PI * 2;
      kOrg.ball([top[0] + Math.cos(ca) * .42, top[1] - .28 - (c % 2) * .12, top[2] + Math.sin(ca) * .42], [.23, .27, .23], c % 2 ? '#5d4a1e' : '#765624', F_WOOD, 8, 6);
    }
    for (let f = 0; f < 12; f++) {
      const fa = (f / 12) * Math.PI * 2 + seed * .4 + p * .6;
      const fx = Math.cos(fa), fz = Math.sin(fa);
      const rx = -fz, rz = fx;
      const tier = f % 3;
      const flen = (tier === 0 ? 4.9 : (tier === 1 ? 4.3 : 3.6)) + Math.sin(f * 1.9) * .35;
      const lift = tier === 0 ? 1.55 : (tier === 1 ? .95 : .35);
      const droop = tier === 0 ? 2.15 : (tier === 1 ? 2.45 : 2.65);
      const spine = Array.from({ length: 7 }, (_, j) => {
        const u = j / 6;
        return [top[0] + fx * flen * u, top[1] + Math.sin(u * Math.PI * .72) * lift - u * u * droop, top[2] + fz * flen * u];
      });
      kOrg.tube(spine, [.095, .08, .065, .052, .04, .028, .015], '#588532', 5, F_LEAF);
      for (let j = 1; j <= 10; j++) {
        const u = j / 11;
        const bx = top[0] + fx * flen * u;
        const by = top[1] + Math.sin(u * Math.PI * .72) * lift - u * u * droop;
        const bz = top[2] + fz * flen * u;
        const leafLen = 1.24 * Math.sin(Math.pow(u, .64) * Math.PI) + .24;
        const leafCol = j > 7 ? '#6ec44c' : (j % 2 ? '#348c3c' : '#246c32');
        for (const s of [-1, 1]) {
          const ex = bx + rx * s * leafLen * .88 + fx * leafLen * .40;
          const ey = by - leafLen * .48;
          const ez = bz + rz * s * leafLen * .88 + fz * leafLen * .40;
          kOrg.grid(3, 2, (lu, lv) => {
            const p0x = lerp(bx, ex, lu), p0y = lerp(by, ey, lu) + Math.sin(lu * Math.PI) * .11, p0z = lerp(bz, ez, lu);
            const wOff = (lv - .5) * .20 * Math.sin(Math.max(.08, lu) * Math.PI);
            return [p0x + fx * wOff, p0y - Math.abs(lv - .5) * .05, p0z + fz * wOff, leafCol, F_LEAF];
          });
        }
      }
    }
  }
  // 岸边珊瑚灌木 + 立体五角海星 + 巨蛤贝壳 + 风化漂流木
  const cCols = [['#e65884', '#ffc072'], ['#f08c38', '#ffe48e'], ['#38d4b8', '#b8fff0'], ['#b658d8', '#ffc4f4']];
  for (let c = 0; c < 6; c++) {
    const ca = c * 1.04 + seed;
    const cx = Math.cos(ca) * radius * .56, cz = Math.sin(ca) * radius * .56;
    const [c1, c2] = cCols[c % cCols.length];
    if (c % 3 === 0) addTableCoral(kOrg, [cx, .95, cz], 1.55, .1, -.08, c1, c2, F_CORAL, seed + c);
    else if (c % 3 === 1) addBrainCoral(kOrg, [cx, .62, cz], 1.15, c2, c1, F_CORAL, seed + c);
    else addStaghornBranch(kOrg, [cx, .45, cz], [Math.cos(ca) * .3, .95, Math.sin(ca) * .3], 2.2, .26, c1, c2, F_CORAL, [.22, .16, .9], 1, seed + c);
  }
  for (let sh = 0; sh < 4; sh++) {
    const sa = sh * 1.6 + seed * 1.3;
    const sx = Math.cos(sa) * radius * .44, sz = Math.sin(sa) * radius * .44;
    if (sh % 2 === 0) {
      // 立体开合扇贝/巨蛤壳
      kOrg.grid(9, 4, (u, v) => {
        const a = (u - .5) * Math.PI * 1.1, r = v * .78;
        const rib = Math.sin(u * Math.PI * 9) * .08 * v;
        return [sx + Math.sin(a) * r, 1.38 + rib + (1 - v) * .20, sz + Math.cos(a) * r, v > .6 ? '#ffd8d0' : '#f8f2e8', F_CORAL];
      });
    } else {
      // 立体五角珊瑚海星
      for (let arm = 0; arm < 5; arm++) {
        const aa = (arm / 5) * Math.PI * 2 + seed;
        kOrg.rod([sx, 1.48, sz], [sx + Math.cos(aa) * .68, 1.38, sz + Math.sin(aa) * .68], .14, .035, sh === 1 ? '#f26842' : '#e64278', 5, F_CORAL);
      }
    }
  }
  // 风化漂流木
  kRock.tube([[radius * .12, 1.35, radius * .48], [radius * .35, 1.28, radius * .42], [radius * .52, 1.16, radius * .36]], [.24, .19, .13], '#8c745a', 7, F_WOOD);
  const mRock = new THREE.Mesh(kRock.build(), matteMat);
  mRock.castShadow = true; mRock.receiveShadow = true;
  const mOrg = new THREE.Mesh(kOrg.build(), organicMat);
  mOrg.castShadow = true; mOrg.receiveShadow = true;
  g.add(mRock, mOrg);
  return g;
}

// --- CORAL REEF: 远景陡峭分层喀斯特海蚀石山（纵向侵蚀沟壑+海蚀洞暗影+12簇错落树冠！） ---
function buildTropicalKarstIsland(matteMat, w, d, h, seed, organicMat = matteMat) {
  const g = new THREE.Group();
  const kRock = createMeshKit();
  const kVeg = createMeshKit();
  const F_ROCK = [.94, .02, 0], F_VEG = [.80, .02, 0];
  kRock.grid(28, 14, (u, v) => {
    const a = u * Math.PI * 2;
    const flute = .22 * Math.sin(a * 7 + seed) + .14 * Math.cos(a * 13 - seed * 1.2) + .08 * Math.sin(v * 14 + a * 3);
    const overhang = v < .24 ? (.92 + .18 * Math.sin(v * Math.PI * 4)) : (1.06 - Math.pow(v, 1.18) * .56);
    const rx = w * .5 * (1 + flute) * overhang;
    const rz = d * .5 * (1 + flute) * overhang;
    const y = -1.4 + v * h * (.90 + .14 * Math.sin(a * 3 + seed));
    // 海蚀洞暗影凹槽
    const cave = v < .26 && Math.sin(a * 2 + seed) > .55;
    const rScale = cave ? .72 : 1.0;
    const col = cave ? '#2a2826' : (v < .12 ? '#cbb892' : (Math.sin(a * 11 + v * 9) > .15 ? '#7e7565' : '#4e483f'));
    return [Math.cos(a) * rx * rScale, y, Math.sin(a) * rz * rScale, col, F_ROCK];
  }, { wrapU: true });
  // 12 簇深浅错落的雨林树冠群落（严丝合缝包裹喀斯特岩顶，绝无悬空缝隙！）
  const treeCols = ['#20582e', '#2e7036', '#408840', '#549644'];
  for (let c = 0; c < 12; c++) {
    const ca = (c / 12) * Math.PI * 2 + seed;
    const ring = c < 5 ? .07 : .22;
    const ch = h - 6.8 + (c < 5 ? 1.6 : -1.2) + (c % 3) * 1.0;
    const cr = w * (c < 5 ? .18 : .14) + (c % 2) * 1.2;
    kVeg.grid(10, 6, (u, v) => {
      const a = u * Math.PI * 2, phi = v * Math.PI * .90;
      const puff = 1 + .22 * Math.sin(a * 5 + c) * Math.sin(phi * 3);
      return [
        Math.cos(ca) * w * ring + Math.cos(a) * Math.sin(phi) * cr * puff,
        ch + Math.cos(phi) * (3.6 + (c % 3) * .9) * puff,
        Math.sin(ca) * d * ring + Math.sin(a) * Math.sin(phi) * cr * puff,
        treeCols[(c + (v < .4 ? 2 : 0)) % treeCols.length], F_VEG,
      ];
    }, { wrapU: true });
  }
  g.add(new THREE.Mesh(kRock.build(), matteMat), new THREE.Mesh(kVeg.build(), organicMat));
  return g;
}

// --- CORAL REEF: 双层 Fresnel 伞盖 + 波浪垂裙 + 4 瓣褶皱口腕 + 8 条细腻波浪触须发光水母！ ---
function buildGlowingJellyfish(bellMat, innerMat, bellGeo, innerGeo, skirtGeo, tentGeo, kitMat) {
  const g = new THREE.Group();
  const bell = new THREE.Mesh(bellGeo, bellMat);
  const inner = new THREE.Mesh(innerGeo, innerMat); inner.position.y = .14; inner.scale.set(.68, .66, .68);
  const skirt = new THREE.Mesh(skirtGeo, bellMat); skirt.position.y = -.04;
  const tent = new THREE.Mesh(tentGeo, kitMat);
  g.add(bell, inner, skirt, tent);
  return g;
}

// --- KELP FOREST: 28-36m 黄金巨藻柱（抓地盘根+3根螺旋主藤+26片8段波浪宽叶+顶冠华盖！） ---
export function buildGiantKelpPillar(organicMat, height = 30, seed = 1, matteMat = organicMat) {
  const g = new THREE.Group();
  const kRoot = createMeshKit();
  const kKelp = createMeshKit();
  const F_ROOT = [.88, .04, 0], F_KELP = [.52, .12, .05], F_FLOAT = [.26, .20, .82];
  // 1) 海底盘根抓地团（Holdfast，8 条弯曲粗根牢牢抱住海底礁岩）
  kRoot.ball([0, -.5, 0], [2.4, 1.4, 2.2], '#3f3d32', F_ROOT, 9, 5);
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2 + seed;
    kRoot.tube([
      [Math.cos(a) * .4, 1.2, Math.sin(a) * .4],
      [Math.cos(a + .2) * 1.45, .3, Math.sin(a + .2) * 1.45],
      [Math.cos(a - .15) * 2.55, -.85, Math.sin(a - .15) * 2.55],
    ], [.32, .22, .10], '#3e4a28', 6, F_ROOT);
  }
  // 2) 3 根粗细交织螺旋攀升茎藤
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push([Math.sin(t * Math.PI * 2.3 + seed) * (1.2 + t * 2.0), -.6 + t * height, Math.cos(t * Math.PI * 1.9 + seed) * 1.2]);
  }
  kKelp.tube(pts, pts.map((_, i) => .52 * (1 - (i / 14) * .42)), '#1e522e', 7, F_KELP);
  for (const [phase, rad] of [[2.1, .28], [4.2, .22]]) {
    const braid = pts.map((p, i) => [p[0] + Math.cos(i * .9 + seed + phase) * .56, p[1], p[2] + Math.sin(i * .9 + seed + phase) * .56]);
    kKelp.tube(braid, braid.map((_, i) => rad * (1 - (i / 14) * .35)), phase < 3 ? '#2c6d36' : '#56782a', 5, F_KELP);
  }
  // 3) 26-30 片 8 段曲面波浪褶皱丝带状柔美垂坠藻叶 + 椭球琥珀浮囊！
  for (let i = 2; i <= 14; i++) {
    const p = pts[i];
    const perNode = i >= 12 ? 3 : 2;
    for (let s = 0; s < perNode; s++) {
      const a = i * 1.78 + (s / perNode) * Math.PI * 2 + seed;
      const dx = Math.cos(a), dz = Math.sin(a);
      const isCrown = i >= 12;
      const frondLen = isCrown ? (6.8 + (i % 2) * 1.8) : (4.8 + (i % 3) * 1.6);
      // 椭球琥珀浮囊（斜向附着于叶柄根部）
      kKelp.pill([p[0] + dx * .54, p[1] + .16, p[2] + dz * .54], [.36, .22, .22], '#d6a02c', F_FLOAT, { rot: [0, -a, .22] });
      kKelp.grid(8, 3, (u, v) => {
        const dist = .58 + u * frondLen;
        const droop = isCrown
          ? Math.sin(u * Math.PI * .7) * 1.15 - u * u * 1.15
          : Math.sin(u * Math.PI * .65) * .95 - u * u * 2.55;
        const ruffle = Math.sin(u * 14.0 + i * 2.0 + s) * .34 * Math.abs(v - .5) * 2.0;
        const twist = Math.sin(u * 4.5 + seed) * .45;
        const widthEnv = Math.sin(Math.pow(u, .58) * Math.PI) * (isCrown ? 1.55 : 1.72) + .12;
        const w = (v - .5) * widthEnv;
        const sway = Math.sin(u * 6.5 + i) * .38;
        const col = (i + s) % 3 === 0 ? (u > .62 ? '#d6a432' : '#9c7822') : (u > .58 ? '#4fa042' : '#1f6434');
        return [
          p[0] + dx * dist - dz * (w * Math.cos(twist)) + sway * -dz,
          p[1] + droop + ruffle + w * Math.sin(twist) * .35,
          p[2] + dz * dist + dx * (w * Math.cos(twist)) + sway * dx,
          col, F_KELP,
        ];
      });
    }
  }
  g.add(new THREE.Mesh(kRoot.build(), matteMat), new THREE.Mesh(kKelp.build(), organicMat));
  return g;
}

// --- KELP FOREST: 老海港木桁架牌楼（石砌基座+生锈铁箍+飞檐木檩条+斜撑桁架+铁笼提灯+编织网眼翡翠幽灵渔网！） ---
export function buildKelpWoodenToriiArch(matteMat, span = 27, metalMat = matteMat) {
  const g = new THREE.Group();
  const kWood = createMeshKit();
  const kMet = createMeshKit();
  const F_STONE = [.92, .03, 0], F_WOOD = [.88, .04, 0], F_IRON = [.46, .74, 0], F_LAMP = [.12, .08, 2.2], F_NET = [.12, .14, 1.5];
  const half = span * .5;
  for (const s of [-1, 1]) {
    // 多边形凿刻礁石底座 + 抱鼓石
    kWood.bevelBox([s * half, .85, 0], [3.6, 2.2, 3.8], .32, '#5c5a52', F_STONE);
    kWood.bevelBox([s * half, 2.15, 0], [2.9, .65, 3.0], .18, '#6f6c62', F_STONE);
    kWood.ball([s * (half - 1.55), 2.55, -1.2], [.55, .82, .68], '#6e6a60', F_STONE, 8, 6);
    kWood.ball([s * (half - 1.55), 2.55, 1.2], [.55, .82, .68], '#6e6a60', F_STONE, 8, 6);
    // 倾斜厚实原木主立柱 + 侧扶手斜撑木柱
    kWood.rod([s * half, 2.1, 0], [s * (half - 1.4), 15.2, 0], 1.15, .86, '#4d301c', 9, F_WOOD);
    kWood.rod([s * (half + 2.2), 1.8, -2.2], [s * (half - .2), 13.0, -.45], .56, .42, '#3c2414', 8, F_WOOD);
    kWood.rod([s * (half + 2.2), 1.8, 2.2], [s * (half - .2), 13.0, .45], .56, .42, '#3c2414', 8, F_WOOD);
    // 斗拱三层出挑木方 + 镂空雕花窗棂
    for (let dg = 0; dg < 3; dg++) {
      kWood.bevelBox([s * (half - 1.4 - dg * .28), 12.6 + dg * .42, 0], [1.4 + dg * .55, .32, 1.6 + dg * .42], .05, dg % 2 ? '#683f24' : '#4a2c18', F_WOOD);
    }
    kWood.beam([s * (half - .6), 9.6, 0], [s * (half - 3.6), 12.0, 0], .26, .26, '#583720', F_WOOD);
    kWood.beam([s * (half - 1.1), 11.4, -1.6], [s * (half - 1.1), 11.4, 1.6], .34, .34, '#5a3820', F_WOOD);
    for (const ry of [3.4, 7.6, 11.8]) {
      const rx = s * lerp(half, half - 1.4, (ry - 2.1) / 13.1);
      kMet.ring([rx, ry, 0], [s * -.1, 1, 0], lerp(1.12, .88, (ry - 2.1) / 13.1) + .06, lerp(1.12, .88, (ry - 2.1) / 13.1) + .06, .13, '#4e3c30', 10, 4, F_IRON);
    }
    // 铁链悬吊六角雕花暖金宫灯！
    const lx = s * (half - 3.25);
    kMet.chain([lx, 11.6, 0], [lx, 9.75, 0], 4, .18, '#2d241c');
    kMet.lathe([[9.45, .96], [9.85, .38], [10.0, .08]], 6, '#2b221c', F_IRON, { center: [lx, 0, 0] });
    kMet.lathe([[7.85, .08], [8.05, .42], [8.25, .86]], 6, '#2b221c', F_IRON, { center: [lx, 0, 0] });
    kMet.rod([lx, 8.28, 0], [lx, 9.42, 0], .58, .66, '#ffc24e', 6, F_LAMP);
    for (let c = 0; c < 6; c++) {
      const ca = (c / 6) * Math.PI * 2;
      kMet.rod([lx + Math.cos(ca) * .64, 8.25, Math.sin(ca) * .64], [lx + Math.cos(ca) * .72, 9.45, Math.sin(ca) * .72], .042, .042, '#3a2c22', 4, F_IRON);
    }
    kWood.tube([[s * (half - .5), 6.2, -1.1], [s * (half - .7), 4.0, -1.25], [s * (half - .3), 2.4, -1.05]], .18, '#366838', 6, F_WOOD);
  }
  // 主横梁 + 中央镂空木格棂额枋 + 双层歇山翘角飞檐！
  kWood.bevelBox([0, 12.1, 0], [span + 3.2, 1.05, 1.45], .12, '#543520', F_WOOD);
  for (let gx = -9; gx <= 9; gx += 1.5) {
    kWood.rod([gx, 12.6, -.1], [gx, 13.75, -.1], .08, .08, '#6e4528', 4, F_WOOD);
  }
  kWood.bevelBox([0, 14.3, 0], [span + 5.8, 1.15, 2.35], .14, '#3e2616', F_WOOD);
  for (let p = -4; p <= 4; p++) {
    kWood.rod([p * 3.1, 14.6, -1.95], [p * 3.1, 14.6, 1.95], .17, .17, '#624026', 6, F_WOOD);
  }
  for (const s of [-1, 1]) {
    kWood.bevelBox([s * (half * .5 + .6), 15.55, -1.15], [half + 1.6, .32, 2.15], .06, '#2b1b11', F_WOOD, [.36, 0, 0]);
    kWood.bevelBox([s * (half * .5 + .6), 15.55, 1.15], [half + 1.6, .32, 2.15], .06, '#2b1b11', F_WOOD, [-.36, 0, 0]);
    kWood.bevelBox([s * (half + 2.8), 15.65, 0], [4.2, .56, 2.75], .10, '#3a2415', F_WOOD, [0, 0, s * .38]);
    // 翘角飞檐龙头脊饰
    kWood.rod([s * (half + 4.3), 16.25, 0], [s * (half + 5.2), 17.5, 0], .26, .06, '#5c3c24', 5, F_WOOD);
  }
  kWood.bevelBox([0, 16.35, 0], [span + 6.8, .48, .55], .08, '#4a2e1a', F_WOOD);
  kWood.bevelBox([0, 16.95, 0], [span * .52, .55, 1.55], .10, '#3a2416', F_WOOD);
  kWood.bevelBox([0, 17.55, 0], [span * .60, .28, .48], .06, '#5a3a22', F_WOOD);
  // 真正交叉编织菱形网眼的发光翡翠幽灵渔网 + 4 枚 8 棱浮标！
  const netSpan = span - 9.0, netRows = 4, netCols = 11;
  for (let r = 0; r <= netRows; r++) {
    const sagPts = Array.from({ length: netCols + 1 }, (_, c) => {
      const u = c / netCols, x = lerp(-netSpan * .5, netSpan * .5, u);
      const drop = 11.6 - r * .72 - Math.sin(u * Math.PI) * (1.25 + r * .34);
      return [x, drop, .24 + Math.sin(u * 9 + r) * .12];
    });
    kMet.tube(sagPts, .042, '#4ee8a8', 5, F_NET);
  }
  for (let c = 0; c < netCols; c++) {
    const u0 = c / netCols, u1 = (c + 1) / netCols;
    const x0 = lerp(-netSpan * .5, netSpan * .5, u0), x1 = lerp(-netSpan * .5, netSpan * .5, u1);
    for (let r = 0; r < netRows; r++) {
      const y00 = 11.6 - r * .72 - Math.sin(u0 * Math.PI) * (1.25 + r * .34);
      const y11 = 11.6 - (r + 1) * .72 - Math.sin(u1 * Math.PI) * (1.25 + (r + 1) * .34);
      const y01 = 11.6 - (r + 1) * .72 - Math.sin(u0 * Math.PI) * (1.25 + (r + 1) * .34);
      const y10 = 11.6 - r * .72 - Math.sin(u1 * Math.PI) * (1.25 + r * .34);
      kMet.rod([x0, y00, .24], [x1, y11, .26], .032, .032, '#46e2a2', 4, F_NET, false);
      kMet.rod([x0, y01, .26], [x1, y10, .24], .032, .032, '#46e2a2', 4, F_NET, false);
    }
  }
  for (const fx of [-6.4, -2.2, 2.2, 6.4]) {
    const u = (fx + netSpan * .5) / netSpan;
    const fy = 11.6 - Math.sin(u * Math.PI) * 1.25;
    kWood.rod([fx - .28, fy, .24], [fx + .28, fy, .24], .22, .22, '#c87e3c', 8, F_WOOD);
  }
  const mWood = new THREE.Mesh(kWood.build(), matteMat); mWood.castShadow = true; mWood.receiveShadow = true;
  const mMet = new THREE.Mesh(kMet.build(), metalMat); mMet.castShadow = true;
  g.add(mWood, mMet);
  return g;
}

// --- KELP FOREST: 远景平顶锯齿海礁群岛与半沉斜倾木船龙骨（告别三角形金字塔剪影！） ---
function buildKelpSeaSilhouette(matteMat, w, h, seed, wreck = false) {
  const k = createMeshKit();
  const F_ROCK = [.94, .02, 0], F_WOOD = [.88, .04, 0];
  // 主海礁岩脊（平顶多峰锯齿海岸线）
  for (let r = -1; r <= 1; r++) {
    const ox = r * w * .28;
    const rw = w * (r === 0 ? .58 : .38);
    const rh = h * (r === 0 ? .95 : (.62 + Math.abs(Math.sin(seed + r)) * .28));
    k.grid(18, 8, (u, v) => {
      const a = u * Math.PI * 2;
      const crag = 1 + .24 * Math.sin(a * 5 + seed + r) + .14 * Math.cos(a * 9 - seed);
      const mesa = v < .75 ? (1.0 - v * .38) : (1.0 - .285 - Math.pow((v - .75) / .25, 1.8) * .45);
      const rx = rw * .5 * crag * mesa;
      const y = -1.5 + v * rh + Math.sin(a * 4 + seed) * 1.1;
      return [ox + Math.cos(a) * rx, y, Math.sin(a) * rx * .8, v > .68 ? '#234232' : '#192928', F_ROCK];
    }, { wrapU: true });
  }
  if (wreck) {
    k.bevelBox([0, 2.2, 0], [3.6, 2.4, 15.0], .3, '#3c2618', F_WOOD, [.18, .35, .28]);
    for (let i = -3; i <= 3; i++) {
      k.rod([-1.6, 2.5, i * 2.0], [2.4, 6.2, i * 2.0], .22, .12, '#4a321f', 6, F_WOOD);
    }
    k.rod([.2, 3.2, 1.5], [1.6, 13.5, 2.4], .34, .18, '#3d281a', 7, F_WOOD);
  }
  return new THREE.Mesh(k.build(), matteMat);
}

// --- KELP FOREST: Retro Red-and-White Coastal Maritime Lighthouse with Feathered Golden Beam! ---
function buildRetroLighthouse(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STONE = [.88, .04, 0], F_RED = [.44, .12, 0], F_WHITE = [.52, .06, 0], F_STEEL = [.28, .80, 0], F_GLOW = [.12, .08, 2.6];
  k.ball([0, -.4, 0], [6.8, 2.8, 6.8], '#3c4640', F_STONE, 14, 7);
  k.lathe([[1.6, 3.3], [6.5, 2.9], [11.5, 2.45], [16.5, 2.05], [20.5, 1.85]], 20,
    (u, v) => (Math.floor(v * 5) % 2 ? '#d94230' : '#ebe4d6'),
    (u, v) => (Math.floor(v * 5) % 2 ? F_RED : F_WHITE));
  k.bevelBox([0, 20.8, 0], [4.5, .55, 4.5], .12, '#1d2d36', F_STEEL);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    k.rod([Math.cos(a) * 2.1, 21.0, Math.sin(a) * 2.1], [Math.cos(a) * 2.1, 22.0, Math.sin(a) * 2.1], .06, .06, '#2e3e46', 5, F_STEEL);
  }
  k.rod([0, 21.1, 0], [0, 23.6, 0], 1.55, 1.55, '#ffe89c', 12, F_GLOW);
  k.lathe([[23.5, 1.9], [25.6, .08]], 14, '#b83224', F_RED);
  g.add(new THREE.Mesh(k.build(), kitMat));

  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffde7e') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; varying vec3 vN, vV; void main(){ float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0); float edge = pow(ndv, 1.55); float uy = clamp(vUv.y, 0.0001, 1.0); float fade = pow(uy, 1.65) * smoothstep(0.0, 0.2, 1.0 - uy) * smoothstep(0.0, 0.16, uy); gl_FragColor = vec4(uColor, edge * fade * 0.26); }`,
  });
  const beamGeo = new THREE.ConeGeometry(2.6, 24.0, 16, 1, true);
  beamGeo.translate(0, -12.0, 0);
  beamGeo.rotateX(Math.PI / 2);
  const pivot = new THREE.Group(); pivot.position.set(0, 22.4, 0);
  const b1 = new THREE.Mesh(beamGeo, beamMat);
  const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.y = Math.PI;
  pivot.add(b1, b2); g.add(pivot);
  return { root: g, spinner: pivot, disposeExtra: () => { beamGeo.dispose(); beamMat.dispose(); } };
}

// --- ABYSSAL CITY: 工业精雕级深海采矿管道拱廊（钢塔+螺栓法兰古铜弯管+6辐红阀+铆钉舷窗+钢格栅走道+真环扣铁链！） ---
export function buildAbyssMiningArch(metalMat, span = 29, matteMat = metalMat) {
  const g = new THREE.Group();
  const kMet = createMeshKit();
  const kBase = createMeshKit();
  const F_DARK = [.32, .84, 0], F_BRASS = [.28, .88, .08], F_CYAN = [.10, .12, 2.5], F_PINK = [.10, .12, 2.4], F_ROCK = [.94, .02, 0];
  const half = span * .5;
  for (const s of [-1, 1]) {
    // 锚定玄武岩与重钢底座
    kBase.bevelBox([s * half, .85, 0], [4.6, 2.4, 5.2], .32, '#1f222a', F_ROCK);
    kMet.bevelBox([s * half, 2.15, 0], [3.6, .68, 4.0], .14, '#1a2634', F_DARK);
    // 重型 X 桁架双钢塔
    kMet.rod([s * (half - .55), 2.1, -1.15], [s * (half - 2.3), 15.2, -.7], .52, .38, '#1f2e3e', 8, F_DARK);
    kMet.rod([s * (half + .65), 2.1, 1.15], [s * (half - 1.1), 15.2, .7], .52, .38, '#283848', 8, F_DARK);
    for (let lv = 0; lv < 4; lv++) {
      const y0 = 2.6 + lv * 3.0, y1 = y0 + 2.85;
      const x0 = s * (half - .55 - lv * .44), x1 = s * (half + .55 - lv * .44);
      kMet.rod([x0, y0, -1.0], [x1, y1, 1.0], .15, .15, '#3b4e60', 6, F_DARK);
      kMet.rod([x1, y0, 1.0], [x0, y1, -1.0], .15, .15, '#c6963c', 6, F_BRASS);
      kMet.ring([s * (half - .7 - lv * .42), y0 + .2, 0], [0, 1, 0], 1.12, 1.12, .12, '#182430', 6, 4, F_DARK);
    }
    // 带防护笼的充能电容柱 + 铆钉发光舷窗 + 6 辐工业阀门
    kMet.rod([s * (half - 2.15), 2.8, -1.3], [s * (half - 2.15), 11.4, -1.3], .34, .34, '#2ceeff', 8, F_CYAN);
    for (let cr = 0; cr < 5; cr++) {
      kMet.ring([s * (half - 2.15), 3.6 + cr * 1.75, -1.3], [0, 1, 0], .48, .48, .08, '#1a2836', 8, 4, F_DARK);
    }
    kMet.porthole([s * (half - .95), 7.8, -1.45], [0, 0, -1], .68, '#c89a3e', '#58f0ff', 1.8, 12);
    kMet.valve([s * (half - 2.1), 5.6, -1.78], [0, 0, -1], .68, '#d43c2c');
    // 两侧悬垂真实金属锁链 + 底部重型深海锚钩声呐浮球（告别半空断链！）
    kMet.chain([s * (half - 4.8), 14.3, -.4], [s * (half - 5.2), 10.2, -.4], 8, .28, '#4a5662');
    kMet.ball([s * (half - 5.2), 9.6, -.4], [.44, .56, .44], '#263442', F_DARK, 8, 6);
    kMet.ring([s * (half - 5.2), 9.6, -.4], [0, 1, 0], .52, .52, .08, '#3ceeff', 10, 4, F_CYAN);
    kMet.rod([s * (half - 5.2), 9.1, -.4], [s * (half - 5.2), 8.2, -.4], .12, .04, '#c8983c', 6, F_BRASS);
    // 竖向输油拉丝古铜弯管 + 法兰盘
    const pPts = [[s * (half - .2), 1.8, 1.2], [s * (half - .8), 8.2, 1.2], [s * (half - 1.9), 13.8, 1.2]];
    kMet.tube(pPts, .42, '#c8963c', 9, F_BRASS);
    kMet.ring([s * (half - .5), 5.2, 1.2], [0, 1, 0], .58, .58, .12, '#62481e', 10, 5, F_BRASS);
    kMet.ring([s * (half - 1.3), 11.2, 1.2], [0, 1, 0], .58, .58, .12, '#62481e', 10, 5, F_BRASS);
  }
  // 顶部横梁钢格栅走道 + 安全栏杆 + 带法兰盘主输气古铜管
  kMet.bevelBox([0, 15.1, 0], [span - 1.2, 1.55, 2.55], .16, '#182432', F_DARK);
  for (let gx = -10; gx <= 10; gx += 2) {
    kMet.rod([gx, 16.0, -1.15], [gx, 17.0, -1.15], .06, .06, '#b8c6d0', 5, F_DARK);
  }
  kMet.rod([-11.0, 16.95, -1.15], [11.0, 16.95, -1.15], .06, .06, '#dce6ec', 5, F_DARK);
  kMet.rod([-11.0, 16.50, -1.15], [11.0, 16.50, -1.15], .05, .05, '#c6983c', 5, F_BRASS);
  kMet.tube([[-half + 1.9, 13.8, 1.15], [-half * .42, 17.1, 1.15], [half * .42, 17.1, 1.15], [half - 1.9, 13.8, 1.15]], .48, '#c8963c', 10, F_BRASS);
  for (const fx of [-6.0, 0, 6.0]) {
    kMet.ring([fx, fx === 0 ? 17.1 : 16.5, 1.15], [1, 0, 0], .68, .68, .14, '#6e5022', 12, 5, F_BRASS);
  }
  // 中央品红能量核心反应环 + 钛合金三翼散热护环 + 斜拉钢缆
  kMet.ring([0, 15.0, -1.35], [0, 0, -1], 1.72, 1.72, .26, '#283848', 14, 5, F_DARK);
  kMet.ring([0, 15.0, -1.48], [0, 0, -1], 2.18, 2.18, .12, '#c8963c', 16, 4, F_BRASS);
  kMet.ball([0, 15.0, -1.35], 1.12, '#ff48b0', F_PINK, 10, 8);
  kMet.rod([-1.6, 15.0, -1.58], [1.6, 15.0, -1.58], .09, .09, '#1a2634', 5, F_DARK);
  kMet.rod([0, 13.4, -1.58], [0, 16.6, -1.58], .09, .09, '#1a2634', 5, F_DARK);
  for (const s of [-1, 1]) {
    kMet.rod([s * 2.15, 15.0, -1.3], [s * 5.6, 14.3, -1.3], .09, .09, '#5e6f7d', 5, F_DARK);
    kMet.ball([s * 5.8, 14.3, -1.3], .36, '#3ceeff', F_CYAN, 8, 6);
    // 交叉悬垂高压电缆束与压力仪表盘
    kMet.tube([[s * (half - 1.5), 11.2, -.5], [s * (half - 4.4), 9.6, -1.2], [s * 3.8, 13.8, -1.1]], .11, '#1a2028', 6, F_DARK);
    kMet.porthole([s * (half - 1.1), 10.6, -1.42], [0, 0, -1], .44, '#c89a3e', '#ffbe48', 1.4, 10);
  }
  // 拱心正下方悬吊黄铜深潜观察球舱（带发光圆窗！）
  kMet.chain([0, 14.2, 0], [0, 11.8, 0], 5, .20, '#3c4856');
  kMet.ball([0, 10.6, 0], [1.22, 1.18, 1.22], '#2c3d4c', F_DARK, 12, 10);
  kMet.ring([0, 10.6, 0], [0, 1, 0], 1.26, 1.26, .12, '#c8963c', 14, 5, F_BRASS);
  kMet.porthole([0, 10.55, -1.16], [0, 0, -1], .54, '#c89a3e', '#62f6ff', 2.2, 10);
  kMet.porthole([0, 10.55, 1.16], [0, 0, 1], .54, '#c89a3e', '#62f6ff', 2.2, 10);

  const mBase = new THREE.Mesh(kBase.build(), matteMat);
  const mMet = new THREE.Mesh(kMet.build(), metalMat);
  mMet.castShadow = true;
  g.add(mBase, mMet);
  return g;
}

// --- ABYSSAL CITY: 六棱玄武岩柱黑烟囱（细锐熔岩缝 + 翻滚体积烟雾 Shader + 飘散熔金火星！） ---
export function buildBlackSmokerChimney(matteMat, h = 18, seed = 1) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_ROCK = [.95, .02, 0], F_MOLTEN = [.12, .12, 2.2];
  // 1) 六棱玄武岩柱阶梯簇基座（锐利几何矿石感）
  for (let b = 0; b < 7; b++) {
    const ba = (b / 7) * Math.PI * 2 + seed;
    const dist = 3.2 + (b % 2) * 1.4;
    const bh = 2.6 + (b % 3) * 1.5;
    k.rod([Math.cos(ba) * dist, -1.2, Math.sin(ba) * dist], [Math.cos(ba) * dist * .94, bh, Math.sin(ba) * dist * .94], 1.35 + (b % 2) * .35, 1.15, b % 2 ? '#1e2128' : '#26242a', 6, F_ROCK);
  }
  // 2) 主火山矿渣岩塔（细锐深藏熔岩缝，彻底告别糊一大块橙泥！）
  k.grid(16, 12, (u, v) => {
    const a = u * Math.PI * 2;
    const ledge = 1 + .18 * Math.sin(v * Math.PI * 7 + seed) + .14 * Math.sin(a * 5 + v * 4);
    const r = lerp(4.2, 1.08, Math.pow(v, .80)) * ledge;
    const y = -1.2 + v * h;
    const narrowCrack = (Math.sin(a * 6 + Math.sin(v * 9) * 1.5 + seed) > .91 && v < .55) || v > .955;
    const col = v > .955 ? '#ff7c24' : (narrowCrack ? '#d94810' : (v > .55 ? '#1b1d24' : '#262328'));
    return [Math.cos(a) * r, y, Math.sin(a) * r, col, narrowCrack ? F_MOLTEN : F_ROCK];
  }, { wrapU: true });
  // 侧生副喷口烟囱
  for (const s of [-1, 1]) {
    const sh = h * (s > 0 ? .58 : .42);
    k.rod([s * 2.5, -.8, s * 1.2], [s * 2.2, sh, s * 1.0], 1.35, .62, '#222128', 7, F_ROCK);
    k.ball([s * 2.2, sh, s * 1.0], [.52, .22, .52], '#ff7a22', F_MOLTEN, 6, 4);
  }
  // 顶部喷口隐现熔金火山心
  k.ring([0, h - 1.2, 0], [0, 1, 0], 1.18, 1.18, .22, '#241e22', 10, 4, F_ROCK);
  k.ball([0, h - 1.3, 0], [.92, .32, .92], '#ff8c28', F_MOLTEN, 8, 5);
  g.add(new THREE.Mesh(k.build(), matteMat));

  // 3) 自定义 GLSL 翻滚上升柔和体积黑烟柱（彻底删除 3 个静态黑球！）
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: smokerTimeUni, uSeed: { value: seed } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uSeed; varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float width = 0.25 + vUv.y * 0.68;
        float sway = sin(vUv.y * 5.0 - uTime * 1.6 + uSeed) * 0.16 * vUv.y;
        float edge = 1.0 - smoothstep(0.0, width, abs(x - sway));
        float billow = 0.55 + 0.45 * sin(vUv.y * 14.0 - uTime * 3.4 + sin(x * 6.0 + uSeed) * 2.2);
        float vert = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float a = clamp(edge * billow * vert * 0.62, 0.0, 0.68);
        vec3 baseCol = mix(vec3(0.32, 0.16, 0.08), vec3(0.09, 0.11, 0.16), smoothstep(0.0, 0.34, vUv.y));
        gl_FragColor = vec4(baseCol, a);
      }`,
  });
  const smokeGeo = new THREE.PlaneGeometry(7.2, 17.5);
  smokeGeo.translate(0, 8.75, 0);
  const s1 = new THREE.Mesh(smokeGeo, smokeMat); s1.position.y = h - 1.5;
  const s2 = new THREE.Mesh(smokeGeo, smokeMat); s2.position.y = h - 1.5; s2.rotation.y = Math.PI * .5;
  g.add(s1, s2);

  // 4) 实时飘散上升熔金火星粒子
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#ffae38', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparkGeo = new THREE.OctahedronGeometry(.14, 0);
  const sparks = Array.from({ length: 6 }, (_, i) => {
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    sp.userData = { ph: i * .62 + seed, baseH: h - 1.0, r: .55 + (i % 3) * .42 };
    sp.position.set(Math.cos(i) * .6, h + i * 1.4, Math.sin(i) * .6);
    g.add(sp);
    return sp;
  });
  return { root: g, plumes: sparks, disposeExtra: () => { smokeGeo.dispose(); smokeMat.dispose(); sparkGeo.dispose(); sparkMat.dispose(); } };
}

// --- ABYSSAL CITY: 多孔矿渣盘 + 横环纹苍白管虫壳 + 羽状品红发光鳃冠 + 六棱电蓝晶簇 + 锈铁采矿架！ ---
export function buildAbyssTubeWormCluster(matteMat, seed = 1, metalMat = matteMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const kM = createMeshKit();
  const F_DARK = [.92, .04, 0], F_SHELL = [.76, .08, 0], F_GILL = [.14, .14, 2.25], F_CYAN = [.12, .20, 2.4], F_IRON = [.46, .74, 0];
  // 多孔深海矿渣基座
  k.grid(16, 6, (u, v) => {
    const a = u * Math.PI * 2, r = (2.8 - v * 1.1) * (1 + .22 * Math.sin(a * 5 + seed));
    return [Math.cos(a) * r, -.5 + v * 1.7, Math.sin(a) * r * .92, v > .6 ? '#2a2b34' : '#181a22', F_DARK];
  }, { wrapU: true });
  // 8 根弯曲带钙质横环纹的苍白管虫壳 + 多瓣羽状品红发光鳃冠！
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed;
    const h = 3.2 + (i % 3) * 1.65;
    const lean = .95 + (i % 2) * .65;
    const bx = Math.cos(a) * 1.05, bz = Math.sin(a) * 1.05;
    if (i % 3 !== 0) {
      const p0 = [bx, .2, bz];
      const p1 = [bx + Math.cos(a + .25) * lean * .55, h * .55, bz + Math.sin(a + .25) * lean * .55];
      const p2 = [bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean];
      k.tube([p0, p1, p2], [.30, .25, .21], '#d2ccb8', 7, F_SHELL);
      // 钙质生长横环纹
      for (let rg = 1; rg <= 4; rg++) {
        const u = rg / 5;
        const rx = lerp(p0[0], p2[0], u), ry = lerp(p0[1], p2[1], u), rz = lerp(p0[2], p2[2], u);
        k.ring([rx, ry, rz], [Math.cos(a) * .2, 1, Math.sin(a) * .2], .29 - u * .05, .29 - u * .05, .055, '#9d9684', 8, 4, F_SHELL);
      }
      // 顶部双层 10 瓣放射柔美羽状品红发光鳃丝（彻底告别硬纸杯！）
      for (let tier = 0; tier < 2; tier++) {
        const count = tier === 0 ? 10 : 6;
        for (let p = 0; p < count; p++) {
          const pa = (p / count) * Math.PI * 2 + i + tier * .32;
          const dx = Math.cos(pa), dz = Math.sin(pa);
          const spanR = tier === 0 ? .78 : .44;
          const hTip = tier === 0 ? .72 : 1.05;
          const pCol = tier === 0 ? (p % 2 ? '#ff3ca8' : '#ff7ad2') : '#ffc0ee';
          const plumePts = [
            p2,
            [p2[0] + dx * spanR * .45, p2[1] + hTip * .65, p2[2] + dz * spanR * .45],
            [p2[0] + dx * spanR, p2[1] + hTip * .92, p2[2] + dz * spanR],
          ];
          k.tube(plumePts, [.08, .055, .016], pCol, 5, F_GILL);
        }
      }
    } else {
      // 斜切尖端六棱电蓝晶簇
      kM.rod([bx, .1, bz], [bx + Math.cos(a) * lean * .9, h * 1.15, bz + Math.sin(a) * lean * .9], .48, .08, '#38eaff', 6, F_CYAN);
      kM.rod([bx + .3, .1, bz - .2], [bx + .3 + Math.cos(a + .5) * .9, h * .78, bz - .2 + Math.sin(a + .5) * .9], .34, .06, '#7af6ff', 6, F_CYAN);
    }
  }
  // 锈蚀小型采矿钢架支撑点缀
  kM.rod([-1.6, 0, -1.2], [-1.3, 3.2, -.8], .08, .08, '#4e3b2e', 5, F_IRON);
  kM.rod([-1.6, 0, .8], [-1.3, 3.2, .4], .08, .08, '#4e3b2e', 5, F_IRON);
  kM.rod([-1.3, 3.1, -.8], [-1.3, 3.1, .4], .07, .07, '#c8983c', 5, F_IRON);

  g.add(new THREE.Mesh(k.build(), matteMat), new THREE.Mesh(kM.build(), metalMat));
  return g;
}

// --- ABYSSAL CITY: 参差斜倾阶梯状深渊海沟断崖山群 + 裂谷熔岩光脉（彻底告别直筒黑烟囱墙！） ---
function buildAbyssTrenchCliff(matteMat, w, h, seed) {
  const k = createMeshKit();
  const F_ROCK = [.95, .02, 0], F_LAVA = [.14, .12, 2.0];
  // 宽厚陡峭裂谷山坡底盘
  k.grid(18, 9, (u, v) => {
    const a = u * Math.PI * 2;
    const ridge = 1 + .28 * Math.sin(a * 4 + seed) + .16 * Math.cos(a * 7 - seed * 1.4);
    const rx = w * .52 * ridge * (1.08 - Math.pow(v, .9) * .72);
    const rz = w * .34 * ridge * (1.04 - v * .62);
    const peak = Math.abs(Math.sin(a * 2 + seed)) * .35 + .65;
    const y = -2.0 + v * h * peak;
    return [Math.cos(a) * rx, y, Math.sin(a) * rz, v > .72 ? '#12151e' : '#1b1d28', F_ROCK];
  }, { wrapU: true });
  // 3 根高低剧烈错落、轻微外倾的六棱玄武岩尖峰
  for (let i = -1; i <= 1; i++) {
    const ox = i * w * .22;
    const ch = h * (i === 0 ? 1.18 : (i < 0 ? .72 : .48));
    k.rod([ox, -1.5, i * 2.5], [ox + i * 3.8, ch, i * 1.8], 4.2, 1.4, i % 2 ? '#10131c' : '#191b24', 6, F_ROCK);
  }
  k.rod([-w * .55, .4, 0], [w * .55, .4, 0], .24, .24, '#c84212', 5, F_LAVA);
  return new THREE.Mesh(k.build(), matteMat);
}

// =========================================================================
// MILESTONE B: CRIMSON TIDE SCRAP PORT (绯红潮汐废港) & STORMY CAPE (风暴好望角)
// =========================================================================

// --- SCRAP PORT: 港口重工双排 A 字桁架龙门吊（双轨滑车/4股钢索/配重钢箱/外挂维护梯/扭锁瓦楞吊箱！） ---
export function buildScrapGantryCrane(metalMat, span = 29, matteMat = metalMat) {
  const g = new THREE.Group();
  const kM = createMeshKit();
  const kB = createMeshKit();
  const F_CONC = [.92, .03, 0], F_RUST = [.68, .34, 0], F_YELL = [.48, .56, 0], F_GLOW = [.12, .10, 2.4], F_STEEL = [.34, .78, 0];
  const half = span * .5;
  for (const s of [-1, 1]) {
    // 阶梯混凝土承台 + 钢轨轨枕底座
    kB.bevelBox([s * half, .85, 0], [5.8, 2.2, 8.2], .22, '#5a5049', F_CONC);
    kM.bevelBox([s * half, 2.02, 0], [4.9, .26, 7.2], .04, '#363230', F_STEEL);
    // 4 腿重型双 A 桁架塔架 + 外侧配重钢箱 + 爬梯
    const legs = [
      [[s * (half - .5), 2.1, -2.6], [s * (half - 1.3), 16.2, -.95]],
      [[s * (half - .5), 2.1, 2.6],  [s * (half - 1.3), 16.2, .95]],
      [[s * (half + 1.3), 2.1, -2.6],[s * (half + .3), 16.2, -.95]],
      [[s * (half + 1.3), 2.1, 2.6], [s * (half + .3), 16.2, .95]],
    ];
    for (const [p0, p1] of legs) kM.beam(p0, p1, .54, .54, '#b27a24', F_YELL);
    for (let lv = 0; lv < 4; lv++) {
      const t0 = lv / 4, t1 = (lv + 1) / 4;
      const y0 = lerp(2.6, 15.8, t0), y1 = lerp(2.6, 15.8, t1);
      const z0 = lerp(2.5, 1.0, t0), z1 = lerp(2.5, 1.0, t1);
      const xf0 = s * lerp(half - .5, half - 1.3, t0), xf1 = s * lerp(half - .5, half - 1.3, t1);
      const xb0 = s * lerp(half + 1.3, half + .3, t0), xb1 = s * lerp(half + 1.3, half + .3, t1);
      kM.beam([xf0, y0, -z0], [xf1, y1, z1], .20, .20, '#8f5d1f', F_RUST);
      kM.beam([xf0, y0, z0],  [xf1, y1, -z1], .20, .20, '#784824', F_RUST);
      kM.beam([xb0, y0, -z0], [xb1, y1, z1], .18, .18, '#6e4220', F_RUST);
      kM.beam([xb0, y0, z0],  [xb1, y1, -z1], .18, .18, '#6e4220', F_RUST);
      kM.beam([xf1, y1, -z1], [xb1, y1, -z1], .22, .22, '#9e6b22', F_YELL);
      kM.beam([xf1, y1, z1],  [xb1, y1, z1], .22, .22, '#9e6b22', F_YELL);
    }
    // 内侧爬梯护笼
    for (let st = 0; st < 12; st++) {
      const sy = 2.8 + st * 1.05;
      kM.rod([s * (half - .85), sy, -1.55], [s * (half - .85), sy, -.95], .045, .045, '#cfd6da', 4, F_STEEL);
    }
    // 配重钢箱 & 顶部斜拉稳固钢索
    kB.bevelBox([s * (half + 2.8), 16.9, 0], [2.4, 2.1, 2.6], .08, '#4e4642', F_CONC);
    kM.rod([s * (half - .5), 18.6, 0], [s * (half - .5), 22.8, 0], .18, .12, '#b27a24', 6, F_YELL);
    kM.rod([s * (half - .5), 22.5, 0], [s * (half - 7.5), 18.4, 0], .065, .065, '#3c4248', 5, F_STEEL);
    kM.rod([s * (half - .5), 22.5, 0], [s * (half + 3.2), 18.4, 0], .065, .065, '#3c4248', 5, F_STEEL);
    kM.beam([s * (half - 1.0), 12.6, 0], [s * (half - 5.2), 16.0, 0], .42, .42, '#9a6420', F_YELL);
    kM.ball([s * (half - .5), 23.0, 0], .40, '#ff4e24', F_GLOW, 8, 6);
  }
  const gHalf = half + 3.6;
  for (const cz of [-1.05, 1.05]) {
    kM.beam([-gHalf, 16.1, cz], [gHalf, 16.1, cz], .52, .48, '#b87d22', F_YELL);
    kM.beam([-gHalf, 18.5, cz], [gHalf, 18.5, cz], .44, .38, '#8a581e', F_RUST);
    // 顶部双轨滑车导轨
    kM.bevelBox([0, 15.82, cz], [gHalf * 2, .14, .22], .02, '#2d3238', F_STEEL);
  }
  const bays = 12;
  for (let i = 0; i < bays; i++) {
    const x0 = lerp(-gHalf, gHalf, i / bays), x1 = lerp(-gHalf, gHalf, (i + 1) / bays);
    for (const cz of [-1.05, 1.05]) {
      kM.beam([x0, 16.1, cz], [x1, 18.5, cz], .18, .18, '#a46c22', F_YELL);
      kM.beam([x1, 16.1, cz], [x0, 18.5, cz], .16, .16, '#7a4822', F_RUST);
      kM.beam([x0, 16.1, cz], [x0, 18.5, cz], .20, .20, '#8c561f', F_RUST);
    }
    kM.beam([x0, 16.1, -1.05], [x0, 16.1, 1.05], .20, .20, '#5a3a28', F_RUST);
    kM.beam([x0, 18.5, -1.05], [x0, 18.5, 1.05], .16, .16, '#5a3a28', F_RUST);
  }
  // 驾驶室 + 外挂平台护栏 + 顶置暖光探照灯
  kM.bevelBox([-half * .36, 14.7, -1.55], [3.2, 2.2, 2.3], .10, '#a83424', F_RUST);
  kM.bevelBox([-half * .36, 15.68, -1.55], [3.34, .34, 2.44], .04, '#d8d4cc', F_CONC);
  kM.bevelBox([-half * .36, 14.72, -2.72], [2.35, 1.05, .08], .02, '#ffe092', F_GLOW);
  kM.bevelBox([-half * .36, 13.55, -2.05], [3.4, .16, 1.3], .03, '#3c4046', F_STEEL);
  kM.ball([-half * .36 + 1.25, 13.6, -2.65], .24, '#fff0b2', F_GLOW, 8, 6);
  // 4 组滑轮滑车 + 4 股垂直钢丝绳 + 警示灯吊具
  kM.bevelBox([0, 15.55, 0], [6.2, .76, 2.65], .08, '#32373e', F_STEEL);
  for (const cx of [-2.45, 2.45]) for (const cz of [-.65, .65]) {
    kM.ring([cx, 15.1, cz], [1, 0, 0], .34, .34, .09, '#d8a224', 10, 4, F_YELL);
    kM.rod([cx, 15.0, cz], [cx, 12.6, cz * .85 + .2], .075, .075, '#252a30', 5, F_STEEL);
  }
  kM.bevelBox([0, 12.45, .2], [6.6, .46, 2.9], .06, '#d8a224', F_YELL, [0, .05, -.05]);
  for (const cx of [-3.1, 3.1]) kM.ball([cx, 12.65, -1.1], .18, '#ff9828', F_GLOW, 6, 4);
  kM.bevelBox([0, 11.05, .2], [6.3, 2.5, 2.65], .08, '#b84928', F_RUST, [0, .05, -.05]);
  for (const cx of [-3.06, 3.06]) for (const cz of [-1.06, 1.46]) for (const cy of [9.9, 12.25]) {
    kM.bevelBox([cx, cy, cz], [.34, .34, .34], .03, '#282424', F_STEEL);
  }
  for (let rx = -2.6; rx <= 2.6; rx += .40) {
    kM.bevelBox([rx, 11.05, -1.16], [.14, 2.2, .12], .02, '#7a2c1a', F_RUST, [0, .05, -.05]);
    kM.bevelBox([rx, 11.05, 1.56],  [.14, 2.2, .12], .02, '#7a2c1a', F_RUST, [0, .05, -.05]);
  }
  // 集装箱端面双开门竖向锁杆
  for (const lz of [-.35, .15, .65]) {
    kM.rod([3.18, 10.0, lz], [3.18, 12.1, lz], .045, .045, '#cfd8de', 5, F_STEEL);
  }
  const mB = new THREE.Mesh(kB.build(), matteMat);
  const mM = new THREE.Mesh(kM.build(), metalMat); mM.castShadow = true;
  g.add(mB, mM);
  return g;
}

// --- SCRAP PORT: 错落堆叠精雕瓦楞集装箱（扭锁角件/门锁杆/斜靠钢梯/托盘油桶/防爆灯！） ---
export function buildScrapContainerStack(matteMat, seed = 1, metalMat = matteMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const kM = createMeshKit();
  const F_CONC = [.92, .03, 0], F_BOX = [.76, .22, 0], F_RUB = [.94, .02, 0], F_STEEL = [.34, .78, 0], F_GLOW = [.12, .10, 2.2];
  k.bevelBox([0, .4, 0], [9.8, 1.4, 11.8], .22, '#524640', F_CONC);
  const cols = ['#8c3624', '#2c4c60', '#966b28', '#5e2c2a'];
  const stacks = [
    [-1.7, 2.35, -1.2, 3.4, 2.6, 7.6, .08, cols[Math.abs(Math.floor(seed)) % 4]],
    [2.1, 2.35, .8, 3.2, 2.6, 7.2, -.12, cols[(Math.abs(Math.floor(seed)) + 1) % 4]],
    [-.4, 5.0, -.2, 3.3, 2.5, 6.8, .18, cols[(Math.abs(Math.floor(seed)) + 2) % 4]],
  ];
  for (const [bx, by, bz, sx, sy, sz, ry, c] of stacks) {
    kM.bevelBox([bx, by, bz], [sx, sy, sz], .06, c, F_BOX, [0, ry, 0]);
    for (let r = -4; r <= 4; r++) {
      kM.bevelBox([bx + Math.sin(ry) * r * .76, by, bz + Math.cos(ry) * r * .76], [sx + .16, sy * .84, .16], .02, '#281814', F_BOX, [0, ry, 0]);
    }
    kM.bevelBox([bx, by + sy * .48, bz], [sx + .10, .18, sz + .10], .02, '#9a8c82', F_STEEL, [0, ry, 0]);
    // 端门竖向锁杆与铸铁扭锁角件
    const doorZ = bz - sz * .5 * Math.cos(ry), doorX = bx - sz * .5 * Math.sin(ry);
    for (const lo of [-.7, -.2, .2, .7]) {
      kM.rod([doorX + Math.cos(ry) * lo, by - sy * .44, doorZ - Math.sin(ry) * lo], [doorX + Math.cos(ry) * lo, by + sy * .44, doorZ - Math.sin(ry) * lo], .04, .04, '#cbd4dc', 5, F_STEEL);
    }
  }
  // 斜靠维护钢梯 + 托盘油桶堆 + 防爆橙灯
  kM.rod([-.2, 1.0, -5.2], [-.2, 6.1, -3.6], .06, .06, '#b8c4cc', 5, F_STEEL);
  kM.rod([.6, 1.0, -5.2], [.6, 6.1, -3.6], .06, .06, '#b8c4cc', 5, F_STEEL);
  for (let i = 0; i < 6; i++) {
    const f = i / 5;
    kM.rod([-.2, lerp(1.5, 5.6, f), lerp(-5.05, -3.75, f)], [.6, lerp(1.5, 5.6, f), lerp(-5.05, -3.75, f)], .04, .04, '#b8c4cc', 4, F_STEEL);
  }
  for (let i = 0; i < 3; i++) k.ring([4.0, 1.2 + i * .52, -3.4], [0, 1, 0], .62, .62, .22, '#1a191c', 10, 5, F_RUB);
  kM.rod([3.9, 1.05, 4.1], [3.9, 2.55, 4.1], .54, .54, '#a63428', 10, F_BOX);
  kM.rod([2.7, 1.05, 4.6], [2.7, 2.55, 4.6], .54, .54, '#c89228', 10, F_BOX);
  kM.ball([-3.4, 3.85, -4.4], .18, '#ff9c2c', F_GLOW, 6, 4);
  g.add(new THREE.Mesh(k.build(), matteMat), new THREE.Mesh(kM.build(), metalMat));
  return g;
}

// --- SCRAP PORT: 重雕弧形破冰船首巨型半沉废货轮（球鼻艏/外露肋骨/三层阶梯舰桥/十字雷达/双烟囱/锚链！） ---
export function buildRustedFreighterWreck(metalMat, matteMat = metalMat) {
  const g = new THREE.Group();
  const kM = createMeshKit();
  const kB = createMeshKit();
  const F_RUST = [.72, .30, 0], F_DARK = [.42, .72, 0], F_STEEL = [.30, .82, 0], F_GLOW = [.12, .08, 2.2];
  // 真实流体力学外倾船壳（-Z 弧形尖锐船首，+Z 平直船尾）
  kM.grid(20, 14, (u, v) => {
    const z = lerp(-18.5, 17.5, v);
    const bowT = Math.min(1, v / .38);
    const sternT = Math.min(1, (1 - v) / .18);
    const widthProfile = Math.pow(bowT, .62) * (0.72 + 0.28 * Math.pow(sternT, .5)) * 4.9;
    const flare = 1 + (u > .5 ? (u - .5) * .35 : 0);
    const a = (u - .5) * Math.PI * 1.15;
    const x = Math.sin(a) * widthProfile * flare;
    const y = -1.2 + Math.abs(Math.cos(a * .5)) * 6.4 - (v < .2 ? (1 - v / .2) * -.9 : 0);
    const tilt = x * -.14 + (z * .04);
    const col = y < 1.6 ? '#6a221c' : (y > 4.8 ? '#2c2628' : '#7e3024');
    return [x, y + tilt, z, col, F_RUST];
  });
  // 红色球鼻艏
  kM.ball([0, .4, -18.6], [1.45, 1.35, 3.2], '#8e281e', F_RUST, 12, 8);
  // 船舷外露弧形锈钢肋骨（呈现搁浅撕裂感！）
  for (let r = 0; r < 6; r++) {
    const rz = -9.5 + r * 2.2;
    kM.tube([[-4.9, 1.8, rz], [-5.2, 4.4, rz], [-4.5, 6.2, rz]], .18, '#382a26', 6, F_DARK);
  }
  // 三层阶梯式朽烂舰桥 + 左右外挑翼桥平台 + 围栏 + 探照灯 + 发光圆舷窗
  kB.bevelBox([-.4, 7.6, 5.2], [7.2, 3.4, 9.6], .18, '#924c34', F_RUST, [.04, 0, -.16]);
  kB.bevelBox([-.7, 10.6, 4.8], [6.0, 2.6, 6.8], .16, '#b8825a', F_RUST, [.04, 0, -.16]);
  kB.bevelBox([-1.0, 12.8, 4.4], [6.8, 1.9, 3.8], .14, '#cfc2ae', [.78, .08, 0], [.04, 0, -.16]);
  // 左右外挑翼桥平台（wing bridges）与底部斜撑
  for (const s of [-1, 1]) {
    kM.bevelBox([-1.0 + s * 4.5, 12.1, 4.4], [2.4, .28, 2.6], .04, '#5a3a30', F_DARK, [.04, 0, -.16]);
    kM.beam([-1.0 + s * 3.3, 10.8, 4.4], [-1.0 + s * 5.2, 12.0, 4.4], .12, .12, '#3c2e2a', F_DARK);
    // 翼桥围栏立柱与横杆
    for (const fz of [3.3, 5.5]) {
      kM.rod([-1.0 + s * 5.5, 12.2, fz], [-1.0 + s * 5.6, 13.1, fz], .055, .055, '#463832', 4, F_STEEL);
    }
    kM.rod([-1.0 + s * 5.6, 13.1, 3.3], [-1.0 + s * 5.6, 13.1, 5.5], .05, .05, '#c89228', 4, F_STEEL);
  }
  // 舰桥二层护栏与救生圈 + 顶层双探照灯
  for (let rx = -3.4; rx <= 2.2; rx += 1.4) {
    kM.rod([rx, 9.3, .5], [rx, 10.35, .5], .055, .055, '#443632', 4, F_DARK);
  }
  kM.rod([-3.4, 10.3, .5], [2.2, 10.3, .5], .05, .05, '#d49a2a', 4, F_STEEL);
  kM.ring([-3.9, 9.8, 2.2], [1, 0, 0], .46, .46, .13, '#e85a24', 10, 5, F_RUST);
  kM.ring([2.8, 9.2, 2.2], [1, 0, 0], .46, .46, .13, '#e85a24', 10, 5, F_RUST);
  kM.rod([-2.4, 13.8, 3.1], [-2.4, 14.3, 3.1], .08, .08, '#38302e', 5, F_STEEL);
  kM.ball([-2.4, 14.4, 2.95], [.28, .26, .24], '#ffe8a8', F_GLOW, 6, 5);
  kM.rod([.6, 13.7, 3.1], [.6, 14.2, 3.1], .08, .08, '#38302e', 5, F_STEEL);
  kM.ball([.6, 14.3, 2.95], [.28, .26, .24], '#ffe8a8', F_GLOW, 6, 5);
  for (const px of [-2.8, -1.2, .4, 2.0]) kM.porthole([px, 8.2, .3], [0, 0, -1], .44, '#c89a48', '#ffae54', 1.8, 8);
  for (const wx of [-2.5, -1.3, -.1, 1.1]) kM.bevelBox([wx - .3, 12.9, 2.48], [.85, .75, .08], .02, '#ffe088', F_GLOW, [.04, 0, -.16]);
  // 前甲板双柱起货吊杆（derrick masts + 斜吊索）
  kM.rod([-1.6, 5.4, -7.8], [-2.2, 14.6, -8.2], .32, .20, '#4d3a32', 7, F_STEEL);
  kM.rod([1.2, 5.4, -7.8], [.7, 14.6, -8.2], .32, .20, '#4d3a32', 7, F_STEEL);
  kM.beam([-2.1, 13.6, -8.1], [.6, 13.6, -8.1], .18, .18, '#b88228', F_STEEL);
  kM.rod([-1.6, 7.2, -7.9], [-.4, 12.8, -15.2], .18, .14, '#7a3424', 6, F_RUST);
  kM.rod([-.4, 12.8, -15.2], [-.7, 14.2, -8.1], .055, .055, '#2d2624', 4, F_DARK);
  // 倾斜十字雷达桅杆 & 双倾斜排烟烟囱（带黑铁烟帽与外挂蒸汽排气管）
  kM.rod([-1.2, 13.7, 4.4], [-2.0, 21.5, 4.2], .28, .14, '#443a38', 7, F_STEEL);
  kM.beam([-4.6, 18.8, 4.2], [1.2, 19.6, 4.2], .16, .16, '#b27a24', F_STEEL);
  kM.rod([-.6, 10.8, 9.2], [-1.8, 16.4, 9.6], 1.25, .95, '#7e2a20', 10, F_RUST);
  kM.rod([-1.8, 16.3, 9.6], [-2.0, 17.2, 9.6], .96, .88, '#1e1a1b', 10, F_DARK);
  kM.rod([-.1, 10.6, 8.2], [-1.1, 16.8, 8.5], .16, .16, '#38302e', 6, F_STEEL);
  kM.rod([-2.0, 10.6, 9.2], [-3.1, 15.6, 9.6], 1.05, .82, '#2d2626', 10, F_DARK);
  kM.rod([-3.1, 15.5, 9.6], [-3.3, 16.3, 9.6], .84, .78, '#161314', 10, F_DARK);
  // 救生艇吊架 & 垂入海面的粗铁锚链
  kM.bevelBox([-4.8, 6.9, 1.2], [1.4, 1.1, 4.4], .42, '#c85428', F_RUST, [.04, 0, -.16]);
  kM.chain([-3.8, 5.2, -14.5], [-4.8, -.5, -15.8], 8, .34, '#2a2220');
  const mM = new THREE.Mesh(kM.build(), metalMat); mM.castShadow = true;
  const mB = new THREE.Mesh(kB.build(), matteMat); mB.castShadow = true;
  g.add(mM, mB);
  return g;
}

// --- SCRAP PORT: 远景红钢港口灯塔 + 暖橙旋转光束 ---
function buildHarborNeonTower(metalMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.34, .78, 0], F_GLOW = [.12, .08, 2.5];
  k.bevelBox([0, 1.2, 0], [6.4, 3.0, 6.4], .32, '#4a3832', F_STEEL);
  for (const [cx, cz] of [[-2.0, -2.0], [2.0, -2.0], [2.0, 2.0], [-2.0, 2.0]]) {
    k.rod([cx, 2.2, cz], [cx * .45, 22.0, cz * .45], .28, .18, '#b83c2a', 7, F_STEEL);
  }
  k.bevelBox([0, 22.2, 0], [3.6, .65, 3.6], .10, '#2a2022', F_STEEL);
  k.rod([0, 22.6, 0], [0, 25.0, 0], 1.35, 1.35, '#ffbe58', 12, F_GLOW);
  k.lathe([[24.9, 1.65], [26.8, .1]], 12, '#8a2820', F_STEEL);
  g.add(new THREE.Mesh(k.build(), metalMat));
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffaa48') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; varying vec3 vN, vV; void main(){ float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0); float fade = pow(clamp(vUv.y, 0.0001, 1.0), 1.6) * smoothstep(0.0, 0.2, 1.0 - vUv.y); gl_FragColor = vec4(uColor, pow(ndv, 1.55) * fade * 0.28); }`,
  });
  const beamGeo = new THREE.ConeGeometry(2.6, 24.0, 14, 1, true);
  beamGeo.translate(0, -12.0, 0); beamGeo.rotateX(Math.PI / 2);
  const pivot = new THREE.Group(); pivot.position.set(0, 23.8, 0);
  const b1 = new THREE.Mesh(beamGeo, beamMat);
  const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.y = Math.PI;
  pivot.add(b1, b2); g.add(pivot);
  return { root: g, spinner: pivot, disposeExtra: () => { beamGeo.dispose(); beamMat.dispose(); } };
}

// --- STORMY CAPE: 高细分六棱节理湿黑玄武岩海蚀天然拱门 + 海草顶斑 + 碎石潮汐座！ ---
export function buildStormSeaStackArch(matteMat, span = 29, seed = 1) {
  const k = createMeshKit();
  const F_ROCK = [.88, .08, 0], F_FOAM = [.76, .04, 0], F_MOSS = [.92, .02, 0];
  const half = span * .5;
  k.grid(44, 18, (u, v) => {
    const a = u * Math.PI, phi = v * Math.PI * 2;
    const cx = Math.cos(a) * half * (1 + .06 * Math.sin(a * 5 + seed));
    const cy = -.8 + Math.pow(Math.sin(a), .76) * 15.8 + Math.sin(a * 4 + seed) * .9;
    const cz = Math.sin(u * Math.PI * 2 + seed) * 1.4;
    const basaltFacet = 1 + .16 * Math.sin(a * 17 + phi * 4 + seed) + .11 * Math.cos(phi * 6 - a * 11) + .06 * Math.sin(a * 31);
    const strata = 1 + .10 * Math.sin(cy * 1.85);
    const taper = 1.76 - .84 * Math.pow(Math.sin(a), .72);
    const rad = (2.18 * taper) * basaltFacet * strata;
    const px = cx + Math.cos(a) * Math.cos(phi) * rad;
    const py = cy + Math.sin(a) * Math.cos(phi) * rad;
    const pz = cz + Math.sin(phi) * rad * 1.44;
    const isTopMoss = Math.sin(a) > .35 && Math.cos(phi) > .62;
    const col = py < 1.1 ? '#58a8ae' : (isTopMoss ? '#243a2c' : (Math.sin(py * 2.5 + phi * 6) > .32 ? '#263646' : '#121b24'));
    return [px, py, pz, col, py < 1.1 ? F_FOAM : (isTopMoss ? F_MOSS : F_ROCK)];
  }, { wrapV: true });
  for (const s of [-1, 1]) {
    for (let b = 0; b < 7; b++) {
      const ox = s * (half + (b - 3) * 1.15), oz = Math.sin(b * 2.3 + seed) * 3.1;
      k.rod([ox, -1.2, oz], [ox * .98, 3.8 + (b % 3) * 2.3, oz], 1.55, .98, b % 2 ? '#1e2c3a' : '#131d28', 6, F_ROCK);
    }
    for (let d = 0; d < 4; d++) {
      const a = s < 0 ? (.25 + d * .10) * Math.PI : (.75 - d * .10) * Math.PI;
      const dx = Math.cos(a) * half, dy = Math.pow(Math.sin(a), .76) * 14.5;
      k.rod([dx, dy, (d - 1.5) * 1.1], [dx, dy - 2.8 - (d % 2) * .8, (d - 1.5) * 1.1], .54, .09, '#0f1720', 6, F_ROCK);
    }
  }
  const m = new THREE.Mesh(k.build(), matteMat); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// --- STORMY CAPE: 古老石砌灯塔（盘旋石阶/石拱门/外挂铁梯/多柱灯笼格栅 + 红瓦石砌守塔小屋！） ---
export function buildStoneCliffLighthouse(matteMat, metalMat = matteMat) {
  const g = new THREE.Group();
  const kR = createMeshKit(), kM = createMeshKit();
  const F_STONE = [.92, .03, 0], F_IRON = [.36, .80, 0], F_GLOW = [.12, .08, 2.8], F_TILE = [.82, .06, 0];
  kR.grid(20, 9, (u, v) => {
    const a = u * Math.PI * 2, r = lerp(8.4, 4.6, v) * (1 + .22 * Math.sin(a * 5));
    return [Math.cos(a) * r, -1.5 + v * 6.5, Math.sin(a) * r, v > .72 ? '#243442' : '#141e28', F_STONE];
  }, { wrapU: true });
  // 盘旋石阶
  for (let st = 0; st < 8; st++) {
    const sa = -1.2 + st * .34;
    kR.bevelBox([Math.cos(sa) * 5.2, .6 + st * .52, Math.sin(sa) * 5.2], [1.6, .32, 1.1], .05, '#585c5e', F_STONE, [0, -sa, 0]);
  }
  kR.lathe([[4.5, 3.7], [10.5, 3.15], [16.5, 2.6], [22.0, 2.18]], 20,
    (u, v) => (Math.floor(v * 6) % 2 ? '#c8c4b8' : '#787e82'), F_STONE);
  // 石砌拱门与嵌入式暖光窗
  kR.bevelBox([0, 6.1, -3.55], [1.55, 2.4, .5], .12, '#3a322e', F_STONE);
  kM.bevelBox([0, 6.0, -3.82], [1.05, 1.9, .10], .02, '#4a2e1e', F_IRON);
  for (const wy of [11.5, 16.5]) {
    kM.bevelBox([0, wy, -lerp(3.05, 2.6, (wy - 11.5) / 5)], [.72, 1.05, .2], .04, '#ffdc86', F_GLOW);
  }
  // 外挂维护铁梯
  for (let i = 0; i < 14; i++) {
    const ry = 5.5 + i * 1.18, rad = lerp(3.55, 2.30, i / 14);
    kM.rod([rad, ry, -.4], [rad, ry, .4], .045, .045, '#263440', 4, F_IRON);
  }
  kM.rod([3.55, 5.5, -.4], [2.30, 22.2, -.4], .06, .06, '#263440', 4, F_IRON);
  kM.rod([3.55, 5.5, .4],  [2.30, 22.2, .4],  .06, .06, '#263440', 4, F_IRON);
  // 铸铁护栏与多柱灯笼格栅 + 菲涅尔透镜芯
  kM.bevelBox([0, 22.4, 0], [5.1, .64, 5.1], .12, '#18242e', F_IRON);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    kM.rod([Math.cos(a) * 2.35, 22.7, Math.sin(a) * 2.35], [Math.cos(a) * 2.35, 23.75, Math.sin(a) * 2.35], .06, .06, '#263440', 5, F_IRON);
  }
  kM.ring([0, 23.75, 0], [0, 1, 0], 2.35, 2.35, .06, '#364652', 14, 4, F_IRON);
  kM.rod([0, 22.8, 0], [0, 25.8, 0], 1.68, 1.68, '#ffe896', 12, F_GLOW);
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    kM.rod([Math.cos(a) * 1.76, 22.8, Math.sin(a) * 1.76], [Math.cos(a) * 1.76, 25.8, Math.sin(a) * 1.76], .06, .06, '#1a2832', 4, F_IRON);
  }
  kM.lathe([[25.7, 2.2], [28.4, .1]], 14, '#1b2832', F_IRON);
  // 峭壁脚附建红瓦石砌守塔人小屋！
  kR.bevelBox([5.4, 6.2, .4], [4.6, 2.9, 3.8], .10, '#8a867e', F_STONE);
  kR.bevelBox([5.4, 8.15, -.45], [5.1, .36, 2.45], .06, '#7a3228', F_TILE, [.48, 0, 0]);
  kR.bevelBox([5.4, 8.15, 1.25], [5.1, .36, 2.45], .06, '#7a3228', F_TILE, [-.48, 0, 0]);
  kR.bevelBox([7.0, 8.6, -.6], [.75, 2.2, .75], .05, '#524e4a', F_STONE);
  kM.bevelBox([5.2, 6.2, -1.52], [.95, 1.05, .08], .02, '#ffe088', F_GLOW);
  g.add(new THREE.Mesh(kR.build(), matteMat), new THREE.Mesh(kM.build(), metalMat));
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffe28c') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; varying vec3 vN, vV; void main(){ float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0); float fade = pow(clamp(vUv.y, 0.0001, 1.0), 1.45) * smoothstep(0.0, 0.22, 1.0 - vUv.y); gl_FragColor = vec4(uColor * 1.25, pow(ndv, 1.4) * fade * 0.36); }`,
  });
  const beamGeo = new THREE.ConeGeometry(3.4, 34.0, 16, 1, true);
  beamGeo.translate(0, -17.0, 0); beamGeo.rotateX(Math.PI / 2);
  const pivot = new THREE.Group(); pivot.position.set(0, 24.3, 0);
  const b1 = new THREE.Mesh(beamGeo, beamMat);
  const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.y = Math.PI;
  pivot.add(b1, b2); g.add(pivot);
  return { root: g, spinner: pivot, disposeExtra: () => { beamGeo.dispose(); beamMat.dispose(); } };
}

// --- STORMY CAPE: 阶梯式六棱玄武岩海蚀岩台群 + 弧形龙骨/7对肋骨/断桅撕裂帆布真·半沉木帆船！ ---
export function buildStormCragStack(matteMat, w = 24, h = 24, seed = 1) {
  const k = createMeshKit();
  const F_ROCK = [.94, .04, 0], F_WOOD = [.88, .04, 0], F_SAIL = [.92, .02, 0];
  k.grid(22, 10, (u, v) => {
    const a = u * Math.PI * 2;
    const ridge = 1 + .24 * Math.sin(a * 4 + seed) + .16 * Math.cos(a * 7 - seed);
    const terrace = v < .38 ? 1.0 - v * .25 : (v < .72 ? .90 - (v - .38) * .68 : .66 - (v - .72) * .95);
    const rx = w * .52 * ridge * terrace;
    const peak = .72 + .28 * Math.sin(a * 3 + seed * 1.3);
    return [Math.cos(a) * rx, -1.8 + v * h * .76 * peak, Math.sin(a) * rx * .88, v < .14 ? '#387e88' : (v > .72 ? '#2c3d4c' : '#182430'), F_ROCK];
  }, { wrapU: true });
  for (let c = 0; c < 14; c++) {
    const ca = (c / 14) * Math.PI * 2 + seed * .7;
    const rad = (c % 3) * 2.5 + 1.4;
    const ch = h * (.42 + ((c * 37) % 10) / 14);
    const rCol = .95 + (c % 3) * .30;
    k.rod([Math.cos(ca) * rad, -1.5, Math.sin(ca) * rad * .8], [Math.cos(ca) * rad * .94, ch, Math.sin(ca) * rad * .76], rCol, rCol * .42, c % 2 ? '#1e2c38' : '#131d26', 6, F_ROCK);
  }
  if (Math.sin(seed) > .15) {
    // 真实半沉帆船木骨：弧形龙骨 + 7 对弯曲木肋骨 + 断斜桅杆 + 撕裂飘荡残帆！
    const wx = w * .34, wz = 2.0;
    const keelPts = Array.from({ length: 8 }, (_, i) => {
      const f = i / 7;
      return [wx + f * .4, .2 + Math.pow(f - .5, 2) * 3.2, wz - 6.0 + f * 12.0];
    });
    k.tube(keelPts, .36, '#382216', 7, F_WOOD);
    for (let r = 0; r < 7; r++) {
      const rz = wz - 4.8 + r * 1.6;
      const spread = 1.2 + Math.sin((r / 6) * Math.PI) * 1.6;
      for (const s of [-1, 1]) {
        k.tube([[wx, .6, rz], [wx + s * spread * .9, 2.2, rz], [wx + s * spread, 4.4 - Math.abs(r - 3) * .25, rz]], .16, '#462c1c', 5, F_WOOD);
      }
    }
    k.rod([wx, .8, wz + .8], [wx + 1.8, 12.2, wz + 2.2], .28, .12, '#322014', 6, F_WOOD);
    k.beam([wx - 2.2, 8.2, wz + 1.4], [wx + 4.4, 9.6, wz + 2.0], .16, .16, '#322014', F_WOOD);
    k.grid(6, 5, (su, sv) => [
      wx - 1.8 + su * 5.6,
      5.0 + sv * 3.8 - (1 - sv) * Math.abs(Math.sin(su * 12)) * .75,
      wz + 1.5 + Math.sin(su * 5 + sv * 4) * .68,
      '#9c988a', F_SAIL,
    ]);
  }
  return new THREE.Mesh(k.build(), matteMat);
}

// --- Shared God-Ray Volumetric Sun Shafts for Coral & Kelp Biomes! ---
function buildBiomeGodRays(colorHex, zSpots, opacity = .20) {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: opacity } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float across = sin(vUv.x * 3.14159);
        float softBand = 0.64 + 0.22 * sin(vUv.x * 7.5 + uTime * 0.28) + 0.14 * cos(vUv.x * 12.0 - uTime * 0.16);
        float vert = smoothstep(0.0, 0.34, vUv.y) * (1.0 - smoothstep(0.64, 1.0, vUv.y));
        gl_FragColor = vec4(uColor * 1.15, pow(max(across, 0.0001), 2.4) * softBand * vert * uOpacity * 0.82);
      }`,
  });
  const geo = new THREE.PlaneGeometry(34, 58);
  const rays = zSpots.map(([rx, rz, rot]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(rx, 21, rz);
    m.rotation.set(0, .12, rot);
    g.add(m);
    return { mesh: m, z: rz };
  });
  return { group: g, rays, mat, dispose: () => { geo.dispose(); mat.dispose(); } };
}

// --- A. Panoramic Antarctic Background Scenery Builders ---

function buildTabularIceberg(glacierMat, w, d, h, seed) {
  const k = createMeshKit();
  const F_ICE = [.24, .12, 0], F_SNOW = [.82, .03, 0];
  const segU = 22, segV = 8;
  k.grid(segU, segV, (u, v) => {
    const a = u * Math.PI * 2;
    const shelf = 1 + .12 * Math.sin(a * 3 + seed) + .08 * Math.cos(a * 5 - seed * 1.3) + .04 * Math.sin(a * 9);
    const rx = w * .5 * shelf * (1.06 - v * .10);
    const rz = d * .5 * shelf * (1.06 - v * .10);
    const y = -1.2 + v * (h + Math.sin(a * 4 + seed) * .65);
    const col = v > .84 ? '#f3fbfe' : (v > .55 ? '#9ce5fa' : (v > .22 ? '#3eaad2' : '#146d96'));
    return [Math.cos(a) * rx, y, Math.sin(a) * rz, col, v > .84 ? F_SNOW : F_ICE];
  }, { wrapU: true });
  // Flat snow-crowned plateau top
  k.ball([0, h - .25, 0], [w * .48, 1.35, d * .48], '#f5fcff', F_SNOW, 14, 6);
  const m = new THREE.Mesh(k.build(), glacierMat);
  m.receiveShadow = true;
  return m;
}

function buildWindTurbine(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_WHITE = [.36, .18, 0], F_STEEL = [.28, .80, 0], F_RED = [.32, .16, 1.4];
  k.bevelBox([0, .45, 0], [2.4, .9, 2.4], .12, '#1f3b4d', F_STEEL);
  k.rod([0, .8, 0], [0, 18.5, 0], .68, .32, '#eef7fb', 12, F_WHITE);
  k.bevelBox([0, 18.7, -.3], [1.15, 1.05, 2.55], .18, '#e8f4fa', F_WHITE);
  k.ball([0, 19.45, -1.15], .22, '#ff4848', F_RED, 8, 6);
  g.add(new THREE.Mesh(k.build(), kitMat));

  // 3-Blade Rotor Hub
  const rk = createMeshKit();
  rk.ball([0, 0, .25], [.48, .48, .75], '#f4fbfe', F_WHITE, 10, 8);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    rk.rod([ca * .35, sa * .35, .1], [ca * 6.4, sa * 6.4, .1], .32, .12, '#f4fbfe', 6, F_WHITE);
    rk.rod([ca * 6.4, sa * 6.4, .1], [ca * 8.2, sa * 8.2, .1], .12, .05, '#e84a32', 6, [.36, .12, .2]);
  }
  const rotor = new THREE.Mesh(rk.build(), kitMat);
  rotor.position.set(0, 18.7, 1.15);
  g.add(rotor);
  return { root: g, rotor };
}

function buildObservatoryVillage(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_WHITE = [.34, .16, 0], F_STEEL = [.28, .82, 0], F_GLOW = [.12, .06, 2.0];
  // Astronomical Geodesic Observatory Dome
  k.rod([0, 0, 0], [0, 2.4, 0], 4.2, 4.1, '#d8ebf4', 18, F_WHITE);
  k.ball([0, 2.4, 0], [4.05, 3.85, 4.05], '#f2fafe', F_WHITE, 18, 12);
  k.bevelBox([0, 3.8, 3.35], [1.25, 2.65, 1.65], .08, '#132738', F_STEEL, [-.32, 0, 0]);
  k.ball([0, 6.45, 0], .24, '#ff5248', F_GLOW, 8, 6);
  // Colorful Polar Research Containers on Stilts!
  const boxes = [
    [-7.2, 1.5, -2.5, 5.4, 2.4, 2.4, '#e86828'],
    [-7.2, 1.5, 1.2, 5.4, 2.4, 2.4, '#24a088'],
    [7.2, 1.5, -1.6, 5.2, 2.4, 2.4, '#2e86d8'],
    [7.2, 3.95, -1.6, 4.4, 2.2, 2.3, '#f0b832'],
  ];
  for (const [bx, by, bz, sx, sy, sz, col] of boxes) {
    k.bevelBox([bx, by, bz], [sx, sy, sz], .10, col, [.40, .14, 0]);
    for (const wx of [-1.4, 0, 1.4]) {
      k.bevelBox([bx + wx, by + .2, bz + sz * .51], [.65, .58, .06], .02, '#ffe89c', F_GLOW);
    }
    for (const sx2 of [-.42, .42]) for (const sz2 of [-.38, .38]) {
      k.rod([bx + sx2 * sx, 0, bz + sz2 * sz], [bx + sx2 * sx, by - sy * .5, bz + sz2 * sz], .12, .12, '#1f3648', 6, F_STEEL);
    }
  }
  // Comms Dish & Antenna Tower
  k.rod([10.5, 0, 2.5], [10.5, 11.2, 2.5], .22, .10, '#dcebf2', 8, F_STEEL);
  k.ball([10.5, 11.5, 2.5], .28, '#58ffd8', F_GLOW, 8, 6);
  const m = new THREE.Mesh(k.build(), kitMat);
  m.castShadow = true; g.add(m);
  return g;
}

function buildCableway(kitMat, span) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.28, .82, 0], F_RED = [.34, .14, 0], F_GLOW = [.12, .06, 2.0];
  const half = span * .5;
  for (const s of [-1, 1]) {
    k.rod([s * half, 0, -1.4], [s * (half - 1.2), 18.5, -.5], .36, .22, '#dcebf4', 8, F_STEEL);
    k.rod([s * half, 0, 1.4], [s * (half - 1.2), 18.5, .5], .36, .22, '#dcebf4', 8, F_STEEL);
    k.bevelBox([s * (half - 1.2), 18.5, 0], [1.4, .6, 4.4], .08, '#e85828', F_RED);
  }
  // Twin overhead steel cables spanning across canyon
  for (const cz of [-1.2, 1.2]) {
    const pts = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const x = lerp(-half + 1.2, half - 1.2, u);
      const sag = Math.sin(u * Math.PI) * 2.1;
      return [x, 18.5 - sag, cz];
    });
    k.tube(pts, .07, '#1d3242', 6, F_STEEL);
  }
  g.add(new THREE.Mesh(k.build(), kitMat));

  // Animated Red Polar Gondola Cabin!
  const ck = createMeshKit();
  ck.rod([0, 0, 0], [0, -2.2, 0], .08, .08, '#1b2e3d', 6, F_STEEL);
  ck.bevelBox([0, -3.55, 0], [3.1, 2.4, 2.1], .22, '#e63e28', F_RED);
  ck.bevelBox([0, -3.35, 1.07], [2.4, 1.1, .06], .02, '#ffe89c', F_GLOW);
  ck.bevelBox([0, -3.35, -1.07], [2.4, 1.1, .06], .02, '#ffe89c', F_GLOW);
  const cabin = new THREE.Mesh(ck.build(), kitMat);
  cabin.position.set(0, 17.0, 0);
  g.add(cabin);
  return { root: g, cabin, half: half - 3.5 };
}

function buildPolarHelicopter(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_RED = [.28, .18, 0], F_WHITE = [.34, .14, 0], F_GLASS = [.06, .42, 0], F_STEEL = [.26, .82, 0], F_GLOW = [.12, .06, 2.2];
  k.ball([0, 0, .5], [1.25, 1.12, 2.55], '#e83e26', F_RED, 16, 10);
  k.bevelBox([0, .1, .95], [2.15, .52, 1.55], .06, '#f4fbfe', F_WHITE);
  k.ball([0, .28, 2.35], [1.05, .75, 1.05], '#112e42', F_GLASS, 12, 8);
  k.rod([0, .18, -1.2], [0, .38, -5.8], .55, .20, '#e83e26', 10, F_RED);
  k.bevelBox([0, .95, -5.6], [.18, 1.55, .95], .05, '#f4fbfe', F_WHITE);
  // Landing skids
  for (const s of [-1, 1]) {
    k.rod([s * 1.05, -1.15, -1.5], [s * 1.05, -1.15, 2.3], .09, .09, '#223644', 6, F_STEEL);
    k.rod([s * .85, -.65, -.7], [s * 1.05, -1.15, -.7], .07, .07, '#223644', 6, F_STEEL);
    k.rod([s * .85, -.65, 1.2], [s * 1.05, -1.15, 1.2], .07, .07, '#223644', 6, F_STEEL);
  }
  k.ball([0, -1.0, 2.6], .24, '#fff2b0', F_GLOW, 8, 6);
  g.add(new THREE.Mesh(k.build(), kitMat));

  // Main Rotor
  const mk = createMeshKit();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    mk.rod([0, 0, 0], [Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4], .16, .12, '#1c2b38', 6, F_STEEL);
  }
  const mainRotor = new THREE.Mesh(mk.build(), kitMat);
  mainRotor.position.set(0, 1.48, .25);
  g.add(mainRotor);

  // Tail Rotor
  const tk = createMeshKit();
  tk.rod([0, -.95, 0], [0, .95, 0], .08, .08, '#f4fbfe', 6, F_STEEL);
  const tailRotor = new THREE.Mesh(tk.build(), kitMat);
  tailRotor.position.set(.26, .95, -5.65);
  g.add(tailRotor);
  return { root: g, mainRotor, tailRotor };
}

function buildWeatherBalloon(kitMat) {
  const k = createMeshKit();
  const F_WHITE = [.52, .06, 0], F_RED = [.36, .14, 0], F_GLOW = [.12, .06, 1.8];
  k.ball([0, 3.2, 0], [2.4, 2.65, 2.4], (u, v) => Math.floor(u * 8) % 2 ? '#f4fbfe' : '#e84c2e', F_WHITE, 16, 12);
  k.rod([0, .6, 0], [0, -.9, 0], .06, .06, '#dceaf2', 6, F_RED);
  k.bevelBox([0, -1.25, 0], [.95, .75, .95], .06, '#f2a428', F_RED);
  k.ball([0, -1.75, 0], .22, '#ffe884', F_GLOW, 8, 6);
  return new THREE.Mesh(k.build(), kitMat);
}

function buildDistantIcebreaker(kitMat) {
  const k = createMeshKit();
  const F_RED = [.34, .18, 0], F_WHITE = [.42, .12, 0], F_STEEL = [.28, .78, 0], F_GLOW = [.12, .06, 1.9];
  // Red icebreaker hull
  k.bevelBox([0, 2.0, 0], [9.5, 4.8, 36.0], .85, '#c83428', F_RED);
  k.bevelBox([0, 4.5, 0], [9.8, .65, 36.4], .12, '#1a2e3e', F_STEEL);
  // Tiered white superstructure & warm lit bridge
  k.bevelBox([0, 7.6, -2.5], [7.8, 5.4, 13.5], .22, '#f2f9fc', F_WHITE);
  k.bevelBox([0, 11.4, -1.0], [8.8, 2.4, 5.2], .18, '#eaf5fa', F_WHITE);
  k.bevelBox([0, 11.5, 1.65], [7.4, .95, .08], .02, '#ffe694', F_GLOW);
  // Red/Black funnel & radar mast
  k.rod([0, 10.2, -7.2], [0, 15.8, -8.2], 1.45, 1.15, '#d83828', 12, F_RED);
  k.rod([0, 12.6, -1.2], [0, 19.2, -1.2], .22, .10, '#dcebf2', 8, F_STEEL);
  return new THREE.Mesh(k.build(), kitMat);
}

function buildBreachingWhale(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_SKIN = [.24, .16, 0];
  k.lathe([
    [-6.5, .15, .12], [-4.2, .75, .62], [-1.5, 1.65, 1.42], [1.8, 1.85, 1.55], [4.8, 1.35, 1.12], [6.8, .55, .42], [7.6, .12, .10],
  ], 16, (u, v) => (-Math.cos(u * Math.PI * 2) > -.1 ? '#1e3244' : '#d6eaf4'), F_SKIN, { rot: [Math.PI / 2, 0, 0] });
  // Wide humpback flippers & flukes!
  for (const s of [-1, 1]) {
    k.grid(5, 4, (u, v) => [s * (1.5 + u * 4.4), -.25 - u * .45, 1.4 - u * 1.5 + (v - .5) * 1.15, '#22384c', F_SKIN], { flip: s < 0 });
    k.grid(4, 4, (u, v) => [s * (.3 + u * 3.1), (v - .5) * .22, -6.2 - u * 1.5, '#1b2e40', F_SKIN], { flip: s < 0 });
  }
  g.add(new THREE.Mesh(k.build(), kitMat));
  // Translucent White Water Spout Plume!
  const spoutMat = new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: .68, depthWrite: false, blending: THREE.AdditiveBlending });
  const spoutGeo = new THREE.ConeGeometry(1.4, 7.5, 12, 1, true);
  spoutGeo.rotateX(Math.PI);
  spoutGeo.translate(0, 4.8, 4.5);
  const spout = new THREE.Mesh(spoutGeo, spoutMat);
  g.add(spout);
  return { root: g, spout, disposeExtra: () => { spoutGeo.dispose(); spoutMat.dispose(); } };
}

function buildAntarcticVolcano(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_ROCK = [.78, .08, 0], F_SNOW = [.82, .03, 0], F_LAVA = [.14, .06, 2.4];
  // Towering Deception-Island-style snow-draped Antarctic volcanic cone with glowing magma fissures!
  k.grid(26, 12, (u, v) => {
    const a = u * Math.PI * 2;
    const ridge = 1 + .14 * Math.sin(a * 5) + .08 * Math.cos(a * 9);
    const r = lerp(38, 7.5, Math.pow(v, .88)) * ridge;
    const y = -2 + v * 52;
    const fissure = Math.sin(a * 4 + v * 3.5) > .84 && v > .25;
    const isSnow = !fissure && v > .32 && v < .86 && Math.sin(a * 6 - v * 2) > -.1;
    const col = fissure ? '#ff5818' : (v > .90 ? '#ff7c24' : (isSnow ? '#eaf5fa' : '#24222c'));
    return [Math.cos(a) * r, y, Math.sin(a) * r, col, fissure || v > .90 ? F_LAVA : (isSnow ? F_SNOW : F_ROCK)];
  }, { wrapU: true });
  k.ball([0, 49.5, 0], [6.6, 2.4, 6.6], '#ff6e20', F_LAVA, 14, 8);
  g.add(new THREE.Mesh(k.build(), kitMat));
  // Rising backlit volcanic steam plume above crater
  const plumeMat = new THREE.MeshBasicMaterial({ color: '#ffd2b2', transparent: true, opacity: .42, depthWrite: false });
  const plumeGeo = new THREE.SphereGeometry(1, 10, 8);
  const plumes = [0, 1, 2].map(i => {
    const p = new THREE.Mesh(plumeGeo, plumeMat);
    p.position.set(i * 3.2, 56 + i * 7.5, -i * 2.0);
    p.scale.set(7.5 + i * 3.2, 5.2 + i * 2.1, 7.5 + i * 3.2);
    g.add(p);
    return p;
  });
  return { root: g, plumes, disposeExtra: () => { plumeGeo.dispose(); plumeMat.dispose(); } };
}

function buildAuroraCrystalSpires(kitMat) {
  const k = createMeshKit();
  const F_CRYSTAL = [.08, .22, 1.45];
  const spires = [
    [0, 0, 2.2, 15.5, .8, -.4, '#64f6ff'],
    [2.6, 1.4, 1.4, 10.2, 1.5, .6, '#b874ff'],
    [-2.4, 1.2, 1.3, 11.4, -1.4, -.5, '#5effdc'],
    [1.2, -2.5, 1.2, 8.8, .4, -1.2, '#92e4ff'],
  ];
  for (const [bx, bz, r, h, tx, tz, col] of spires) {
    k.rod([bx, 0, bz], [bx + tx, h, bz + tz], r, .14, col, 6, F_CRYSTAL);
  }
  return new THREE.Mesh(k.build(), kitMat);
}

// Grand Spanning Natural Glacial Ice Arch Bridge (Blacktide Rift signature landmark!)
function buildNaturalIceBridge(glacierMat, kitMat, span = 28) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const half = span * .5;
  const F_ICE = [.10, .16, .18], F_SNOW = [.82, .04, 0], F_GLOW = [.08, .12, 1.45];
  const pts = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16, a = u * Math.PI;
    return [Math.cos(a) * half, 1.4 + Math.sin(a) * 11.4, Math.sin(u * Math.PI * 2) * 1.0];
  });
  k.tube(pts, pts.map((_, i) => 1.9 - Math.sin((i / 16) * Math.PI) * .62), '#8ee6ff', 7, F_ICE);
  k.tube(pts.map(p => [p[0], p[1] + 1.05, p[2]]), 1.15, '#f4fbff', 6, F_SNOW);
  // Crystalline glacier ridge spikes crowning the arch + hanging glistening icicles below!
  for (let i = 2; i <= 14; i++) {
    const p = pts[i];
    const drop = 1.7 + Math.abs(Math.sin(i * 1.9)) * 2.3;
    k.rod([p[0], p[1] - .95, p[2]], [p[0], p[1] - .95 - drop, p[2]], .28, .02, i % 2 ? '#aef6ff' : '#e6fcff', 5, F_GLOW);
    if (i >= 5 && i <= 11) {
      const spireH = 1.6 + (1 - Math.abs(i - 8) / 4) * 2.4;
      k.rod([p[0], p[1] + 1.1, p[2]], [p[0] * .96, p[1] + 1.1 + spireH, p[2]], .42, .03, '#b8f8ff', 5, F_GLOW);
    }
  }
  g.add(new THREE.Mesh(k.build(), kitMat));
  return g;
}

// Ethereal Aurora Crystal Cathedral Archway with Closed Gothic Apex & Levitating Diamond Core (Map 2 wonder!)
function buildAuroraCrystalArch(kitMat, span = 27) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const half = span * .5;
  const F_CRY = [.08, .22, 1.75], F_VIO = [.10, .24, 1.95], F_GOLD = [.12, .20, 2.2];
  for (const s of [-1, 1]) {
    k.rod([s * half, 0, 0], [s * (half - 4.0), 12.8, 0], 2.15, .82, '#5cf6ff', 6, F_CRY);
    k.rod([s * (half - 4.0), 12.8, 0], [0, 18.6, 0], .92, .34, '#c678ff', 6, F_VIO);
    k.rod([s * (half + 1.4), 0, 1.8], [s * (half - .8), 9.2, 2.2], 1.35, .18, '#5cffdc', 6, F_CRY);
    k.rod([s * (half + 1.2), 0, -2.0], [s * (half - 1.2), 8.4, -2.4], 1.25, .16, '#9e7eff', 6, F_VIO);
  }
  // Crystalline gothic keystone crown crowning the joined arch apex!
  k.rod([0, 17.8, 0], [0, 21.2, 0], .62, .06, '#ffe884', 6, F_GOLD);
  for (const s of [-1, 1]) {
    k.rod([0, 18.1, 0], [s * 1.4, 20.1, 0], .36, .04, '#88fbff', 5, F_CRY);
  }
  g.add(new THREE.Mesh(k.build(), kitMat));
  // Floating rotating aurora diamond core suspended gracefully under the closed gothic apex!
  const ck = createMeshKit();
  ck.rod([0, -1.55, 0], [0, 0, 0], .08, .96, '#78fbff', 6, F_CRY);
  ck.rod([0, 0, 0], [0, 1.55, 0], .96, .08, '#f0a6ff', 6, F_VIO);
  ck.ring([0, 0, 0], [0, 1, 0], 1.75, 1.75, .085, '#ffe878', 20, 5, F_GOLD);
  const core = new THREE.Mesh(ck.build(), kitMat);
  core.position.set(0, 14.2, 0);
  g.add(core);
  return { root: g, core };
}

// Glowing Volcanic Basalt Magma-Vent Triumphal Arch with Molten Keystone (Map 3 ice-and-fire wonder!)
function buildVolcanicBasaltArch(kitMat, span = 28) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const half = span * .5;
  const F_ROCK = [.76, .12, 0], F_LAVA = [.12, .08, 2.6];
  for (const s of [-1, 1]) {
    k.rod([s * half, -.6, 0], [s * (half - 3.6), 11.8, 0], 2.45, 1.35, '#1d1c24', 6, F_ROCK);
    k.rod([s * (half - 3.6), 11.8, 0], [0, 16.2, 0], 1.32, .88, '#2b2228', 6, F_ROCK);
    // Glowing molten magma veins slicing through the obsidian basalt pillars & upper arch!
    k.rod([s * (half - 1.1), .4, -.85], [s * (half - 3.9), 11.2, -.55], .28, .16, '#ff5c18', 5, F_LAVA);
    k.rod([s * (half - 3.6), 11.8, -.75], [s * .5, 15.8, -.5], .22, .14, '#ff7622', 5, F_LAVA);
    k.ball([s * (half - 3.6), 12.1, 0], .82, '#ff7e28', F_LAVA, 8, 6);
  }
  // Sculpted obsidian-and-magma keystone locking the arch crest!
  k.bevelBox([0, 16.2, 0], [2.4, 2.3, 2.2], .22, '#221b22', F_ROCK);
  k.ball([0, 16.0, 0], 1.05, '#ff7a22', F_LAVA, 10, 8);
  g.add(new THREE.Mesh(k.build(), kitMat));
  return g;
}

export function buildRichBackground({ scene, map, glacierMat, kitPropMat, kitMatteMat = kitPropMat, kitOrganicMat = kitPropMat }) {
  const root = new THREE.Group();
  scene.add(root);
  const rotors = [];
  const cableways = [];
  const balloons = [];
  const whales = [];
  const volcanicPlumes = [];
  const auroraCores = [];
  const zCullItems = [];
  const addCulled = (obj, z, range = 290) => { root.add(obj); zCullItems.push({ obj, z, range }); };
  const owned = [];
  const style = map.landmarkStyle || 'rift';
  const maxBgZ = (map.bossStart || 1800) + 80;

  // =========================================================================
  // GLOBAL NON-POLAR BIOME BACKGROUNDS (Zero Arctic Leakage!)
  // =========================================================================
  if (style === 'coral' || style === 'kelp' || style === 'abyss' || style === 'scrap_port' || style === 'stormy_cape') {
    const jellies = [];
    const kelpPillars = [];
    const lighthouses = [];
    const smokerSparks = [];
    let godRays = null;
    let fishSwarm = null;
    let bubbleCols = null;

    if (style === 'coral') {
      // 6 Monumental Rainbow Branching Staghorn Coral Arches (matte rock + organic corals!)
      [92, 310, 620, 960, 1300, 1620].forEach((az, i) => {
        const lane = map.laneAt(az);
        const arch = buildCoralArch(kitMatteMat, lane.halfWidth * 2 + 8, i + 1, kitOrganicMat);
        arch.position.set(lane.x, WATER_LEVEL, az);
        addCulled(arch, az, 290);
      });
      // 12 Lush White-Sand Palm Atoll Islands close to track for breathtaking framing!
      const atolls = [[76, -1, 18, 9.2], [148, 1, 19, 9.8], [265, -1, 22, 10.6], [420, 1, 24, 10.4], [538, -1, 24, 11.2], [748, 1, 23, 10.2], [920, -1, 24, 10.8], [1085, 1, 24, 11.0], [1240, -1, 24, 10.5], [1412, 1, 23, 10.4], [1565, -1, 25, 10.9], [1695, 1, 25, 11.5]];
      atolls.forEach(([az, side, off, rad], i) => {
        const lane = map.laneAt(az);
        const isl = buildCoralAtollIsland(kitMatteMat, rad, i * 1.7 + 1, kitOrganicMat);
        isl.position.set(lane.x + side * (lane.halfWidth + off - 9), WATER_LEVEL, az);
        isl.rotation.y = i * 1.3;
        addCulled(isl, az, 310);
      });
      // 6 Distant Emerald Karst Sea-Stack Islands along the sunlit horizon!
      [[180, 1, 48, 36, 36, 78], [460, -1, 56, 44, 42, 86], [820, 1, 52, 42, 38, 84], [1180, -1, 60, 44, 44, 92], [1540, 1, 58, 46, 46, 88], [1860, -1, 66, 52, 48, 94]].forEach(([kz, side, w, d, h, dist], i) => {
        const lane = map.laneAt(kz);
        const ki = buildTropicalKarstIsland(kitMatteMat, w, d, h, i * 2.3, kitOrganicMat);
        ki.position.set(lane.x + side * dist, WATER_LEVEL, kz);
        addCulled(ki, kz, 390);
      });
      // 28 Pulsing Bioluminescent Floating Jellyfish with double Fresnel bell + scalloped skirt + 4 oral arms + 8 wavy tentacles!
      const jBellMat = createFresnelMat('#ff6ee4', .92);
      const jInnerMat = createFresnelMat('#64f6ff', .72);
      const jBellGeo = new THREE.SphereGeometry(1.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * .62);
      const jInnerGeo = new THREE.SphereGeometry(.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * .65);
      const jSkirtGeo = (() => {
        const sk = createMeshKit();
        sk.grid(20, 3, (u, v) => {
          const a = u * Math.PI * 2, frill = Math.sin(a * 10) * .12 * v;
          const r = 1.06 + v * .18 + frill;
          return [Math.cos(a) * r, -v * .48, Math.sin(a) * r, '#ff90f0', [.14, .14, 1.5]];
        }, { wrapU: true });
        return sk.build();
      })();
      const jTentGeo = (() => {
        const tk = createMeshKit();
        // 4 瓣褶皱口腕 + 8 条细腻 S 形波浪触须
        for (let o = 0; o < 4; o++) {
          const oa = (o / 4) * Math.PI * 2 + .4;
          tk.grid(5, 3, (u, v) => {
            const y = -.15 - u * 1.9, r = .16 + Math.sin(u * 6 + o) * .12;
            const w = (v - .5) * .28 * (1 - u * .45);
            return [Math.cos(oa) * r - Math.sin(oa) * w, y, Math.sin(oa) * r + Math.cos(oa) * w, '#ffd4fa', [.16, .12, 1.7]];
          });
        }
        for (let t = 0; t < 8; t++) {
          const ta = (t / 8) * Math.PI * 2;
          tk.tube([
            [Math.cos(ta) * .62, -.12, Math.sin(ta) * .62],
            [Math.cos(ta + .32) * .78, -1.1, Math.sin(ta + .32) * .78],
            [Math.cos(ta - .28) * .48, -2.15, Math.sin(ta - .28) * .48],
            [Math.cos(ta + .18) * .28, -3.05, Math.sin(ta + .18) * .28],
          ], [.042, .034, .026, .016], t % 2 ? '#ff8ee8' : '#74f8ff', 5, [.14, .14, 1.85]);
        }
        return tk.build();
      })();
      owned.push(() => { jBellMat.dispose(); jInnerMat.dispose(); jBellGeo.dispose(); jInnerGeo.dispose(); jSkirtGeo.dispose(); jTentGeo.dispose(); });
      for (let i = 0; i < 28; i++) {
        const jz = 64 + i * 62, side = i % 2 ? 1 : -1, lane = map.laneAt(jz);
        const jf = buildGlowingJellyfish(jBellMat, jInnerMat, jBellGeo, jInnerGeo, jSkirtGeo, jTentGeo, kitOrganicMat);
        const baseY = 4.6 + (i % 3) * 2.1;
        jf.position.set(lane.x + side * (lane.halfWidth + .6 + (i % 3) * 2.1), baseY, jz);
        jf.scale.setScalar(.86 + (i % 3) * .28);
        addCulled(jf, jz, 260);
        jellies.push({ mesh: jf, z: jz, baseY, phase: i * .9 });
      }
      // 36 条游弋热带荧光小鱼群（1 个 InstancedMesh = 1 Draw Call！）
      const fishGeo = (() => {
        const fk = createMeshKit();
        fk.lathe([[-.36, .03, .05], [-.12, .09, .16], [.16, .08, .15], [.32, .02, .04]], 8,
          (u, v) => (v > .58 ? '#3ef4ff' : '#ffb838'), [.18, .22, .8], { rot: [Math.PI / 2, 0, 0] });
        fk.grid(2, 2, (lu, lv) => [0, (lv - .5) * (.12 + lu * .32), -.32 - lu * .26, '#ff9c38', [.18, .22, .8]]);
        return fk.build();
      })();
      const fishMesh = new THREE.InstancedMesh(fishGeo, kitOrganicMat, 36);
      fishMesh.frustumCulled = false;
      const fishSeeds = Array.from({ length: 36 }, (_, i) => ({
        anchorZ: 88 + (i % 4) * 240, side: i % 2 ? 1 : -1,
        offX: 4.5 + (i % 5) * 2.1, baseY: 2.2 + (i % 4) * 1.15,
        rad: 4.5 + (i % 3) * 2.4, spd: .65 + (i % 5) * .12, ph: i * .85,
      }));
      root.add(fishMesh);
      const fishDummy = new THREE.Object3D();
      fishSwarm = { mesh: fishMesh, seeds: fishSeeds, dummy: fishDummy };
      owned.push(() => { fishGeo.dispose(); });

      // 24 根升腾珍珠气泡柱（柔和羽化透明气泡颗粒缓慢上浮）
      const bubGeo = new THREE.SphereGeometry(.20, 7, 5);
      const bubMat = new THREE.MeshBasicMaterial({ color: '#d8ffff', transparent: true, opacity: .48, blending: THREE.AdditiveBlending, depthWrite: false });
      const bubMesh = new THREE.InstancedMesh(bubGeo, bubMat, 24);
      bubMesh.frustumCulled = false;
      const bubSeeds = Array.from({ length: 24 }, (_, i) => ({
        z: 70 + (i % 6) * 210, side: i % 2 ? 1 : -1, off: 2.5 + (i % 4) * 2.4, ph: i * 1.1,
      }));
      root.add(bubMesh);
      bubbleCols = { mesh: bubMesh, seeds: bubSeeds, dummy: new THREE.Object3D() };
      owned.push(() => { bubGeo.dispose(); bubMat.dispose(); });

      godRays = buildBiomeGodRays('#ffe8b4', [[-10, 120, -.36], [12, 560, -.34], [-8, 1020, -.38], [10, 1520, -.35]], .16);
      root.add(godRays.group);
      owned.push(godRays.dispose);
    } else if (style === 'kelp') {
      // 64 Towering 28-36m California Giant Kelp Forest Pillars forming a dense lush underwater cathedral!
      for (let i = 0; i < 64; i++) {
        const kz = 36 + i * 28;
        const side = i % 2 ? 1 : -1;
        const lane = map.laneAt(kz);
        const h = 28 + (i % 3) * 5;
        const pillar = buildGiantKelpPillar(kitOrganicMat, h, i * 1.45, kitMatteMat);
        pillar.position.set(lane.x + side * (lane.halfWidth + 1.8 + (i % 4) * 3.0), WATER_LEVEL, kz);
        addCulled(pillar, kz, 290);
        kelpPillars.push({ mesh: pillar, z: kz, phase: i * .72, side });
      }
      // 沿栈道两侧每隔 22m 加做旧木护栏桩 + 下垂弧形麻绳 + 系船铁桩！
      const postK = createMeshKit();
      const ironK = createMeshKit();
      for (let pz = 40; pz < maxBgZ - 140; pz += 22) {
        const l0 = map.laneAt(pz), l1 = map.laneAt(Math.min(maxBgZ - 120, pz + 22));
        for (const s of [-1, 1]) {
          const x0 = l0.x + s * (l0.halfWidth + .65), x1 = l1.x + s * (l1.halfWidth + .65);
          postK.rod([x0, -.4, pz], [x0 + Math.sin(pz) * .08, 1.85, pz], .26, .22, '#4d321c', 7, [.88, .04, 0]);
          if (pz % 44 === 18) {
            ironK.rod([x0 - s * .35, .1, pz + 2.2], [x0 - s * .35, .95, pz + 2.2], .22, .20, '#363a3e', 8, [.38, .78, 0]);
            ironK.ring([x0 - s * .35, .85, pz + 2.2], [0, 1, 0], .26, .26, .06, '#363a3e', 8, 4, [.38, .78, 0]);
          }
          if (pz + 22 < maxBgZ - 140) {
            postK.tube([
              [x0, 1.48, pz], [(x0 + x1) * .5, 1.02, pz + 11], [x1, 1.48, pz + 22],
            ], .075, '#9d8252', 5, [.90, .02, 0]);
          }
        }
      }
      root.add(new THREE.Mesh(postK.build(), kitMatteMat), new THREE.Mesh(ironK.build(), kitPropMat));
      // 4 老海港木桁架牌楼（带铁笼煤油灯与编织翡翠幽灵渔网！）
      for (const az of [185, 620, 1095, 1535]) {
        const lane = map.laneAt(az);
        const gate = buildKelpWoodenToriiArch(kitMatteMat, lane.halfWidth * 2 + 8, kitPropMat);
        gate.position.set(lane.x, WATER_LEVEL, az);
        addCulled(gate, az, 280);
      }
      // 3 Retro Red-and-White Coastal Maritime Lighthouses with Rotating Golden Beams!
      for (const [lz, side] of [[410, 1], [940, -1], [1460, 1]]) {
        const lane = map.laneAt(lz);
        const lh = buildRetroLighthouse(kitPropMat);
        lh.root.position.set(lane.x + side * (lane.halfWidth + 19), WATER_LEVEL, lz);
        addCulled(lh.root, lz, 350);
        lighthouses.push({ spinner: lh.spinner, z: lz });
        owned.push(lh.disposeExtra);
      }
      // 远景暗青礁岩群岛与半沉斜倾木船龙骨（消除空旷水天平直线！）
      [[220, -1, 44, 24, true], [540, 1, 56, 32, false], [880, -1, 50, 28, false], [1220, 1, 48, 26, true], [1580, -1, 62, 34, false], [1820, 1, 54, 30, false]].forEach(([sz, side, w, h, hasWreck], i) => {
        const lane = map.laneAt(sz);
        const sil = buildKelpSeaSilhouette(kitMatteMat, w, h, i * 2.1, hasWreck);
        sil.position.set(lane.x + side * (lane.halfWidth + 46 + (i % 2) * 14), WATER_LEVEL, sz);
        addCulled(sil, sz, 410);
      });
      godRays = buildBiomeGodRays('#ffda7c', [[-12, 160, -.40], [10, 480, -.36], [-8, 840, -.42], [12, 1180, -.35], [-10, 1480, -.39], [8, 1740, -.36]], .20);
      root.add(godRays.group);
      owned.push(godRays.dispose);
    } else if (style === 'abyss') {
      // 5 工业精雕级深海采矿管道拱廊！
      for (const az of [150, 520, 910, 1295, 1640]) {
        const lane = map.laneAt(az);
        const arch = buildAbyssMiningArch(kitPropMat, lane.halfWidth * 2 + 8, kitMatteMat);
        arch.position.set(lane.x, WATER_LEVEL, az);
        addCulled(arch, az, 290);
      }
      // 16 座六棱玄武岩柱黑烟囱（翻滚体积烟雾 Shader + 熔金火星！）
      for (let i = 0; i < 16; i++) {
        const sz = 92 + i * 106, side = i % 2 ? 1 : -1, lane = map.laneAt(sz);
        const ch = buildBlackSmokerChimney(kitMatteMat, 16 + (i % 4) * 4.5, i * 1.9);
        ch.root.position.set(lane.x + side * (lane.halfWidth + 13 + (i % 3) * 4.8), WATER_LEVEL, sz);
        addCulled(ch.root, sz, 320);
        smokerSparks.push(...ch.plumes);
        owned.push(ch.disposeExtra);
      }
      // 24 簇苍白横环管虫 + 羽状品红发光鳃冠 + 六棱电蓝晶簇！
      for (let i = 0; i < 24; i++) {
        const cz = 54 + i * 74, side = i % 2 ? -1 : 1, lane = map.laneAt(cz);
        const cl = buildAbyssTubeWormCluster(kitMatteMat, i * 1.37, kitPropMat);
        cl.position.set(lane.x + side * (lane.halfWidth + 2.8 + (i % 3) * 2.2), WATER_LEVEL, cz);
        addCulled(cl, cz, 260);
      }
      // 两侧绵延暗黑六棱玄武岩深渊海沟断崖群 + 底部细微熔岩裂谷光脉！
      for (let cz = 80; cz <= maxBgZ; cz += 145) {
        const lane = map.laneAt(cz);
        for (const side of [-1, 1]) {
          const cliff = buildAbyssTrenchCliff(kitMatteMat, 36, 34 + (cz % 14), cz * .09 + side);
          cliff.position.set(lane.x + side * (lane.halfWidth + 46 + (cz % 12)), WATER_LEVEL, cz);
          cliff.rotation.y = side > 0 ? -.25 : .25;
          addCulled(cliff, cz, 420);
        }
      }
    } else if (style === 'scrap_port') {
      // 5 Monumental Yellow-Rust Gantry Cranes spanning the harbor track!
      for (const az of [136, 480, 860, 1270, 1620]) {
        const lane = map.laneAt(az);
        const crane = buildScrapGantryCrane(kitPropMat, lane.halfWidth * 2 + 8, kitMatteMat);
        crane.position.set(lane.x, WATER_LEVEL, az);
        addCulled(crane, az, 300);
      }
      // 18 Corrugated Colored Container Stacks + Fender Tires flanking piers!
      for (let i = 0; i < 18; i++) {
        const cz = 58 + i * 96, side = i % 2 ? 1 : -1, lane = map.laneAt(cz);
        const st = buildScrapContainerStack(kitMatteMat, i * 1.7 + side, kitPropMat);
        st.position.set(lane.x + side * (lane.halfWidth + 6.8 + (i % 3) * 3.0), WATER_LEVEL, cz);
        st.rotation.y = side > 0 ? -.18 : .18;
        addCulled(st, cz, 290);
      }
      // 3 Massive Leaning Rusted Freighter Wrecks!
      for (const [wz, side] of [[320, 1], [960, -1], [1510, 1]]) {
        const lane = map.laneAt(wz);
        const wr = buildRustedFreighterWreck(kitPropMat, kitMatteMat);
        wr.position.set(lane.x + side * (lane.halfWidth + 16.5), WATER_LEVEL + 1.4, wz);
        wr.rotation.y = side > 0 ? -.42 : .42;
        addCulled(wr, wz, 380);
      }
      // 2 Red Steel Harbor Signal Towers with Warm Rotating Amber Beams!
      for (const [lz, side] of [[680, -1], [1340, 1]]) {
        const lane = map.laneAt(lz);
        const tw = buildHarborNeonTower(kitPropMat);
        tw.root.position.set(lane.x + side * (lane.halfWidth + 20), WATER_LEVEL, lz);
        addCulled(tw.root, lz, 360);
        lighthouses.push({ spinner: tw.spinner, z: lz });
        owned.push(tw.disposeExtra);
      }
      godRays = buildBiomeGodRays('#ffb268', [[-12, 180, -.38], [10, 620, -.35], [-8, 1180, -.40], [10, 1680, -.36]], .18);
      root.add(godRays.group);
      owned.push(godRays.dispose);
    } else if (style === 'stormy_cape') {
      // 5 Monumental Black Basalt Sea-Stack Natural Arches!
      for (const az of [128, 496, 892, 1296, 1640]) {
        const lane = map.laneAt(az);
        const sa = buildStormSeaStackArch(kitMatteMat, lane.halfWidth * 2 + 8, az * .13);
        sa.position.set(lane.x, WATER_LEVEL, az);
        addCulled(sa, az, 300);
      }
      // 3 Ancient Stone Cliff Lighthouses slicing warm golden beams through the storm!
      for (const [lz, side] of [[310, 1], [860, -1], [1560, 1]]) {
        const lane = map.laneAt(lz);
        const lh = buildStoneCliffLighthouse(kitMatteMat, kitPropMat);
        lh.root.position.set(lane.x + side * (lane.halfWidth + 19), WATER_LEVEL, lz);
        addCulled(lh.root, lz, 380);
        lighthouses.push({ spinner: lh.spinner, z: lz });
        owned.push(lh.disposeExtra);
      }
      // 20 Jagged Black Sea-Stack Crags & Shipwreck Silhouettes!
      for (let i = 0; i < 20; i++) {
        const cz = 68 + i * 88, side = i % 2 ? -1 : 1, lane = map.laneAt(cz);
        const ck = buildStormCragStack(kitMatteMat, 18 + (i % 3) * 6, 20 + (i % 4) * 5, i * 1.9 + side);
        ck.position.set(lane.x + side * (lane.halfWidth + 14 + (i % 3) * 10), WATER_LEVEL, cz);
        addCulled(ck, cz, 390);
      }
    }

    function updateGlobal(t, focusX, focusZ) {
      smokerTimeUni.value = t;
      for (const item of zCullItems) {
        item.obj.visible = Math.abs(item.z - focusZ) < item.range;
      }
      for (const jf of jellies) {
        if (Math.abs(jf.z - focusZ) >= 260) continue;
        jf.mesh.position.y = jf.baseY + Math.sin(t * 1.6 + jf.phase) * 1.25;
        const p = 1 + .09 * Math.sin(t * 3.8 + jf.phase);
        jf.mesh.scale.set(p, 2 - p, p);
      }
      if (fishSwarm) {
        const { mesh, seeds, dummy } = fishSwarm;
        for (let i = 0; i < seeds.length; i++) {
          const s = seeds[i];
          const fzBase = s.anchorZ + Math.floor(Math.max(0, focusZ - s.anchorZ + 120) / 960) * 960;
          const lane = map.laneAt(fzBase);
          const ang = t * s.spd + s.ph;
          const fx = lane.x + s.side * s.offX + Math.sin(ang) * s.rad;
          const fz = fzBase + Math.sin(ang * 2) * s.rad * .65;
          dummy.position.set(fx, s.baseY + Math.sin(t * 2.2 + s.ph) * .45, fz);
          dummy.rotation.set(0, Math.atan2(Math.cos(ang) * s.rad, Math.cos(ang * 2) * s.rad * 1.3), Math.sin(t * 9 + s.ph) * .12);
          dummy.scale.setScalar(.85 + (i % 3) * .22);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (bubbleCols) {
        const { mesh, seeds, dummy } = bubbleCols;
        for (let i = 0; i < seeds.length; i++) {
          const s = seeds[i];
          const bz = s.z + Math.floor(Math.max(0, focusZ - s.z + 100) / 1260) * 1260;
          const lane = map.laneAt(bz);
          const cyc = (t * .38 + s.ph) % 1;
          dummy.position.set(lane.x + s.side * (lane.halfWidth + s.off) + Math.sin(t * 2.5 + s.ph) * .45, .4 + cyc * 14.5, bz);
          dummy.scale.setScalar(Math.sin(cyc * Math.PI) * (1.2 + (i % 3) * .4));
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (const kp of kelpPillars) {
        if (Math.abs(kp.z - focusZ) >= 290) continue;
        kp.mesh.rotation.z = Math.sin(t * .95 + kp.phase) * .065 * kp.side;
        kp.mesh.rotation.x = Math.cos(t * .72 + kp.phase) * .04;
      }
      for (const lh of lighthouses) {
        if (Math.abs(lh.z - focusZ) < 350) lh.spinner.rotation.y = t * 1.15;
      }
      for (let i = 0; i < smokerSparks.length; i++) {
        const sp = smokerSparks[i];
        const cyc = (t * .42 + sp.userData.ph) % 1;
        sp.position.set(Math.cos(t * 1.8 + sp.userData.ph) * (sp.userData.r + cyc * 1.6), sp.userData.baseH + cyc * 13.5, Math.sin(t * 1.5 + sp.userData.ph) * (sp.userData.r + cyc * 1.4));
        sp.scale.setScalar(Math.sin(cyc * Math.PI) * 1.25);
      }
      if (godRays) {
        godRays.mat.uniforms.uTime.value = t;
        for (const r of godRays.rays) r.mesh.visible = Math.abs(r.z - focusZ) < 320;
      }
    }
    function disposeGlobal() {
      root.traverse(o => o.geometry?.dispose?.());
      for (const fn of owned) fn?.();
    }
    return { update: updateGlobal, dispose: disposeGlobal };
  }

  // Map-specific signature horizon & overhead wonders (unmistakable identity for every polar map!)
  if (style === 'volcanic') {
    for (const [vz, side, dist, sc] of [[615, -1, 56, .95], [685, 1, 62, 1.15], [1165, -1, 64, 1.18], [1660, 1, 68, 1.25]]) {
      const lane = map.laneAt(vz);
      const vol = buildAntarcticVolcano(kitPropMat);
      vol.root.position.set(lane.x + side * dist, WATER_LEVEL, vz);
      vol.root.scale.setScalar(sc);
      addCulled(vol.root, vz, 390);
      volcanicPlumes.push(...vol.plumes);
      owned.push(vol.disposeExtra);
    }
    // Glowing lava-veined overhead basalt arches spanning the volcanic sea channel!
    for (const az of [520, 860, 1210, 1560]) {
      const lane = map.laneAt(az);
      const va = buildVolcanicBasaltArch(kitPropMat, lane.halfWidth * 2 + 7);
      va.position.set(lane.x, WATER_LEVEL, az);
      addCulled(va, az, 250);
    }
    // Glowing lava-veined coastal basalt pillars flanking the volcanic sea channel!
    for (let bz = 445; bz <= 1320; bz += 88) {
      const lane = map.laneAt(bz);
      for (const side of [-1, 1]) {
        const bk = createMeshKit();
        bk.rod([0, -.4, 0], [0, 6.2 + (bz % 4), 0], 2.2, 1.4, '#1f202a', 6, [.74, .12, 0]);
        bk.rod([side * -.6, -.4, 1.5], [side * -.4, 3.8, 1.5], 1.3, .9, '#2a2228', 6, [.74, .12, 0]);
        bk.ball([0, 6.2 + (bz % 4), 0], .68, '#ff5c1c', [.12, .06, 2.3], 8, 6);
        const bm = new THREE.Mesh(bk.build(), kitPropMat);
        bm.position.set(lane.x + side * (lane.halfWidth + 5.2), WATER_LEVEL, bz);
        addCulled(bm, bz, 260);
      }
    }
  } else if (style === 'aurora') {
    // 5 Ethereal Aurora Crystal Cathedral Archways with levitating diamond cores!
    for (const az of [145, 510, 895, 1280, 1615]) {
      const lane = map.laneAt(az);
      const arch = buildAuroraCrystalArch(kitPropMat, lane.halfWidth * 2 + 6);
      arch.root.position.set(lane.x, .2, az);
      addCulled(arch.root, az, 260);
      auroraCores.push({ core: arch.core, z: az });
    }
    for (let cz = 85; cz <= 1780; cz += 125) {
      const lane = map.laneAt(cz);
      for (const side of [-1, 1]) {
        const sp = buildAuroraCrystalSpires(kitPropMat);
        sp.position.set(lane.x + side * (lane.halfWidth + 8.5 + (cz % 7)), .4, cz);
        sp.rotation.y = cz * .13 + side;
        addCulled(sp, cz, 260);
      }
    }
  } else {
    // Blacktide Rift signature wonders: 3 monumental Natural Glacial Ice Arch Bridges!
    for (const az of [152, 745, 1448]) {
      if (az > maxBgZ) continue;
      const lane = map.laneAt(az);
      const br = buildNaturalIceBridge(glacierMat, kitPropMat, lane.halfWidth * 2 + 6.5);
      br.position.set(lane.x, .2, az);
      addCulled(br, az, 260);
    }
  }

  // 1. Monumental Antarctic Tabular Icebergs & Distant Glacier Spires framing the entire 1800m horizon!
  const tabularSpecs = [
    [95, -1, 56, 36, 20, 74], [240, 1, 64, 40, 23, 82], [440, -1, 70, 44, 24, 92],
    [620, 1, 58, 38, 21, 80], [820, -1, 66, 42, 22, 86], [1020, 1, 62, 40, 22, 88],
    [1260, -1, 68, 42, 24, 84], [1480, 1, 72, 46, 26, 92], [1710, -1, 76, 46, 28, 86],
    [1860, 1, 82, 50, 30, 94],
  ];
  for (const [tz, side, w, d, h, dist] of tabularSpecs) {
    if (tz > maxBgZ) continue;
    const lane = map.laneAt(tz);
    const berg = buildTabularIceberg(glacierMat, w, d, h, tz * .17);
    berg.position.set(lane.x + side * dist, WATER_LEVEL, tz);
    berg.rotation.y = side * .25 + Math.sin(tz) * .3;
    addCulled(berg, tz, 360);
  }
  // Mid-distance jagged Gothic ice spires adding rich layered silhouette depth!
  for (let sz = 60; sz <= Math.min(1850, maxBgZ); sz += 115) {
    const lane = map.laneAt(sz);
    const sg = new THREE.Group();
    for (const side of [-1, 1]) {
      const seed = sz * .31 + side * 4.2;
      const dist = 36 + Math.abs(Math.sin(seed)) * 22;
      formBerg(sg, glacierMat, lane.x + side * dist, sz, 7.5 + (sz % 5), 8.5, 16 + Math.abs(Math.cos(seed)) * 12, seed);
    }
    addCulled(sg, sz, 290);
  }

  // 2. Spinning Cliff-Top Polar Wind-Turbine Farms (Seg 0, Seg 1 & Seg 3!)
  const turbineSpots = [
    [160, 1, 21], [198, 1, 25], [236, 1, 23],
    [590, -1, 26], [648, -1, 29],
    [1405, 1, 24], [1462, 1, 27], [1518, 1, 25],
  ];
  for (let i = 0; i < turbineSpots.length; i++) {
    const [tz, side, off] = turbineSpots[i];
    if (tz > maxBgZ) continue;
    const lane = map.laneAt(tz);
    const wt = buildWindTurbine(kitPropMat);
    wt.root.position.set(lane.x + side * off, 4.2, tz);
    wt.root.rotation.y = side > 0 ? -Math.PI * .38 : Math.PI * .38;
    addCulled(wt.root, tz, 250);
    rotors.push({ obj: wt.rotor, z: tz, speed: 1.55 + (i % 3) * .28, phase: i * 1.1 });
  }

  // 3. Polar Astronomical Observatory Domes & Colorful Container Villages (Seg 0 & Seg 3!)
  for (const [vz, side, off] of [[295, -1, 26], [1605, -1, 27]]) {
    if (vz > maxBgZ) continue;
    const lane = map.laneAt(vz);
    const vil = buildObservatoryVillage(kitPropMat);
    vil.position.set(lane.x + side * off, 4.4, vz);
    vil.rotation.y = side > 0 ? -.6 : .6;
    addCulled(vil, vz, 260);
  }

  // 4. Cross-Canyon Animated Red Polar Cableways (Seg 0 Exit & Seg 3 Blizzard Ridge!)
  for (const [cz, span, spd] of [[348, 42, .42], [1545, 40, .48]]) {
    if (cz > maxBgZ) continue;
    const lane = map.laneAt(cz);
    const cw = buildCableway(kitPropMat, span);
    cw.root.position.set(lane.x, 1.5, cz);
    addCulled(cw.root, cz, 250);
    cableways.push({ ...cw, z: cz, speed: spd, phase: cz * .02 });
  }

  // 5. Circling Polar Rescue Helicopter accompanying the racers overhead!
  const heli = buildPolarHelicopter(kitPropMat);
  heli.root.scale.setScalar(.88);
  root.add(heli.root);

  // 6. Floating High-Altitude Red/White Weather Balloons!
  for (const [bz, side, off, baseY] of [[125, 1, 20, 17], [495, -1, 24, 19], [960, 1, 26, 20], [1488, -1, 22, 18]]) {
    if (bz > maxBgZ) continue;
    const lane = map.laneAt(bz);
    const bl = buildWeatherBalloon(kitPropMat);
    bl.position.set(lane.x + side * off, baseY, bz);
    addCulled(bl, bz, 250);
    balloons.push({ mesh: bl, z: bz, baseY, phase: bz * .05 });
  }

  // 7. Distant Cruising Red/White Polar Icebreaker Ship (Seg 1/2 open ocean horizon!)
  const ship = buildDistantIcebreaker(kitPropMat);
  ship.position.set(62, WATER_LEVEL, 760);
  ship.rotation.y = Math.PI * .06;
  ship.visible = maxBgZ > 700;
  root.add(ship);

  // 8. Outer-Sea Breaching Humpback Whales (Seg 1 & Seg 2 outer flanks!)
  for (const [wz, side, off] of [[540, 1, 34], [785, -1, 36], [1110, 1, 38]]) {
    if (wz > maxBgZ) continue;
    const lane = map.laneAt(wz);
    const wh = buildBreachingWhale(kitPropMat);
    wh.root.position.set(lane.x + side * off, WATER_LEVEL - 4, wz);
    wh.root.rotation.y = side > 0 ? -.45 : .45;
    addCulled(wh.root, wz, 260);
    whales.push({ ...wh, z: wz, phase: wz * .03 });
    owned.push(wh.disposeExtra);
  }

  // 9. Soft Volumetric Polar Horizon Cloud Deck (follows player subtly, zero pow(0) NaNs!)
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTint: { value: new THREE.Color('#f4fbff') }, uOpacity: { value: .48 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uOpacity; uniform vec3 uTint; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p * vec2(1.0, 2.2));
        float w = 0.55 + 0.28 * sin(vUv.x * 16.0 + uTime * 0.18) + 0.17 * cos(vUv.x * 29.0 - uTime * 0.12);
        float mask = smoothstep(1.0, 0.18, r) * w * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
        gl_FragColor = vec4(uTint, clamp(mask * uOpacity, 0.0, 0.72));
      }`,
  });
  const cloudGeo = new THREE.PlaneGeometry(140, 32);
  const cloudDeck = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const cm = new THREE.Mesh(cloudGeo, cloudMat);
    cm.position.set((i - 1.5) * 48, 34 + (i % 2) * 8, 95 + i * 24);
    cm.rotation.y = (i - 1.5) * -.12;
    cloudDeck.add(cm);
  }
  root.add(cloudDeck);
  owned.push(() => { cloudGeo.dispose(); cloudMat.dispose(); });

  // 10. Giant Luminous Ice-Halo Polar Moon appearing in Seg 3 Blizzard Ridge & Boss Aurora Canyon!
  const moonMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uOpacity, uTime; varying vec2 vUv;
      void main(){
        float r = length(vUv);
        if (r > 1.0) discard;
        float disc = smoothstep(0.32, 0.25, r);
        float glow = pow(max(1.0 - r, 0.0001), 2.4) * 0.55;
        float halo = exp(-pow((r - 0.68) * 14.0, 2.0)) * (0.48 + 0.08 * sin(uTime * 1.6));
        vec3 col = mix(vec3(0.62, 0.90, 1.0), vec3(1.0, 0.97, 0.88), disc);
        gl_FragColor = vec4(col, clamp((disc + glow + halo) * uOpacity, 0.0, 0.96));
      }`,
  });
  const moonGeo = new THREE.PlaneGeometry(54, 54);
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  root.add(moonMesh);
  owned.push(() => { moonGeo.dispose(); moonMat.dispose(); });

  function update(t, focusX, focusZ, isBoss, segId, auroraAmt) {
    // Aggressive Z-distance culling for 60fps smoothness without sacrificing visible scenery!
    for (const item of zCullItems) {
      item.obj.visible = Math.abs(item.z - focusZ) < item.range;
    }
    // Wind turbines (skip offscreen)
    for (const r of rotors) {
      if (Math.abs(r.z - focusZ) < 250) r.obj.rotation.z = t * r.speed + r.phase;
    }
    // Cross-canyon cableways (skip offscreen)
    for (const cw of cableways) {
      if (Math.abs(cw.z - focusZ) >= 250) continue;
      const s = Math.sin(t * cw.speed + cw.phase);
      const u = s * .5 + .5;
      cw.cabin.position.x = lerp(-cw.half, cw.half, u);
      cw.cabin.position.y = 18.5 - Math.sin(u * Math.PI) * 2.1;
      cw.cabin.rotation.z = Math.cos(t * cw.speed + cw.phase) * .06;
    }
    // Rescue Helicopter cruising smoothly ahead & off-side
    const hAngle = t * .28;
    heli.root.position.set(focusX + Math.sin(hAngle) * 32 + 14, 21 + Math.sin(t * .9) * 1.8, focusZ + 52 + Math.cos(hAngle) * 18);
    heli.root.rotation.y = Math.atan2(Math.cos(hAngle) * 32, -Math.sin(hAngle) * 18);
    heli.root.rotation.x = .08;
    heli.mainRotor.rotation.y = t * 24;
    heli.tailRotor.rotation.x = t * 32;
    // Weather balloons bobbing gently (skip offscreen)
    for (const bl of balloons) {
      if (Math.abs(bl.z - focusZ) >= 250) continue;
      bl.mesh.position.y = bl.baseY + Math.sin(t * 1.1 + bl.phase) * 1.4;
      bl.mesh.rotation.y = t * .3 + bl.phase;
    }
    // Distant icebreaker slowly cruising
    ship.position.z = 740 + ((t * 2.2) % 380);
    ship.visible = Math.abs(ship.position.z - focusZ) < 340;
    if (ship.visible) ship.rotation.z = Math.sin(t * .8) * .03;
    // Breaching whales leaping in 12s majestic arcs!
    for (const wh of whales) {
      if (Math.abs(wh.z - focusZ) >= 260) continue;
      const cyc = ((t + wh.phase * 3) % 11) / 11;
      const leap = cyc < .36 ? Math.sin((cyc / .36) * Math.PI) : 0;
      wh.root.position.y = WATER_LEVEL - 4.2 + leap * 8.2;
      wh.root.rotation.x = cyc < .36 ? (.65 - (cyc / .36) * 1.35) : 0;
      wh.spout.visible = cyc >= .36 && cyc < .62;
      if (wh.spout.visible) wh.spout.scale.setScalar(.6 + Math.sin(((cyc - .36) / .26) * Math.PI) * .85);
    }
    // Volcanic crater plumes gently billowing & Aurora Cathedral levitating diamond cores rotating!
    for (let i = 0; i < volcanicPlumes.length; i++) {
      volcanicPlumes[i].scale.y = (5.2 + (i % 3) * 2.1) * (1 + .14 * Math.sin(t * 1.6 + i));
    }
    for (const ac of auroraCores) {
      if (Math.abs(ac.z - focusZ) >= 260) continue;
      ac.core.rotation.y = t * 1.4 + ac.z;
      ac.core.position.y = 15.2 + Math.sin(t * 2.2 + ac.z) * .65;
    }
    // Horizon cloud deck & Polar Ice-Halo Moon
    cloudDeck.position.set(focusX, 0, focusZ);
    cloudMat.uniforms.uTime.value = t;
    cloudMat.uniforms.uTint.value.set(isBoss ? '#3c5a86' : (style === 'volcanic' ? '#ffc4a0' : (style === 'aurora' ? '#8ad8f8' : (segId === 0 ? '#ffecd2' : (segId === 2 ? '#b4948a' : '#eaf7ff')))));
    cloudMat.uniforms.uOpacity.value = isBoss ? .24 : (segId === 3 ? .38 : .52);

    const moonVis = isBoss || style === 'aurora' ? 1.0 : clamp((focusZ - 1340) / 220, 0, .92);
    moonMesh.visible = moonVis > .02;
    if (moonMesh.visible) {
      moonMesh.position.set(focusX - 30, 31, focusZ + 155);
      moonMat.uniforms.uOpacity.value = moonVis * (.78 + auroraAmt * .22);
      moonMat.uniforms.uTime.value = t;
    }
  }

  function dispose() {
    root.traverse(o => o.geometry?.dispose?.());
    for (const fn of owned) fn?.();
  }
  return { update, dispose };
}

// --- B. Front-Half Interactive 3D Course Wonders & Dynamic Hazard Props ---

function buildJumpRampGeo(width, length, isAurora) {
  const k = createMeshKit();
  const F_ICE = [.14, .18, .12], F_GLOW = [.12, .06, 2.0], F_STEEL = [.28, .82, 0];
  const hw = width * .5, hl = length * .5;
  // Sculpted curved 3D ski-jump launch ramp surface!
  k.grid(10, 10, (u, v) => {
    const x = (u - .5) * width;
    const z = (v - .5) * length;
    const y = Math.pow(v, 1.45) * 2.15 + .18;
    const edge = Math.abs(u - .5) > .42;
    const col = edge ? (isAurora ? '#5effdc' : '#ffe066') : (isAurora ? '#38d8c8' : '#7ae4ff');
    return [x, y, z, col, edge ? F_GLOW : F_ICE];
  });
  // Solid glacier wedge under-structure + glowing neon launch rails!
  for (const s of [-1, 1]) {
    k.rod([s * (hw + .08), .25, -hl], [s * (hw + .08), 2.38, hl], .15, .15, isAurora ? '#7effdf' : '#64f2ff', 8, F_GLOW);
    k.bevelBox([s * (hw - .18), 1.05, hl * .55], [.42, 2.1, length * .45], .06, '#1a384c', F_STEEL);
  }
  // Glowing chevron strips on ramp deck
  for (let i = 0; i < 3; i++) {
    const v = .25 + i * .26;
    const y = Math.pow(v, 1.45) * 2.15 + .26;
    const z = (v - .5) * length;
    k.rod([-hw * .55, y, z - .35], [0, y + .12, z + .32], .09, .09, '#fff294', 6, F_GLOW);
    k.rod([hw * .55, y, z - .35], [0, y + .12, z + .32], .09, .09, '#fff294', 6, F_GLOW);
  }
  return k.build();
}

function buildBlueIceCaveTunnel(map, glacierMat, icicleMat) {
  const grp = new THREE.Group();
  const { startZ, endZ } = map.iceCave;
  const F_ICE = [.18, .12, .12], F_SNOW = [.82, .03, 0], F_GLOW = [.10, .14, 1.35];
  // 6 High-clearance craggy faceted natural crystal cave arches (12.4m tall, angular natural strata + snow crown!)
  for (let z = startZ; z <= endZ; z += 16.5) {
    const lane = map.laneAt(z);
    const span = lane.halfWidth * 2.15;
    const half = span * .5;
    const k = createMeshKit();
    k.grid(26, 10, (u, v) => {
      const a = u * Math.PI, phi = v * Math.PI * 2;
      const skew = Math.sin(a * 2 + z) * .08;
      const cx = Math.cos(a) * half * (1 + .05 * Math.sin(a * 5 + z));
      const cy = Math.pow(Math.sin(a), .76) * 12.4 + skew * 5.0 + .8;
      const facet = 1 + .26 * Math.sin(a * 11 + Math.cos(phi * 3 + z)) + .15 * Math.cos(phi * 5 + a * 7);
      const rad = (2.1 - .72 * Math.sin(a)) * facet;
      const px = cx + Math.cos(a) * Math.cos(phi) * rad;
      const py = cy + Math.sin(a) * Math.cos(phi) * rad;
      const pz = Math.sin(phi) * (2.6 + .65 * Math.cos(a * 9 + z));
      const up = Math.sin(a) * Math.cos(phi);
      const isSnow = up > .34;
      const col = isSnow ? '#f3fbfe' : (Math.cos(phi) < -.18 ? '#68eeff' : (Math.sin(a * 13 + phi * 4) > .2 ? '#34a8d4' : '#166e98'));
      return [px, py, pz, col, isSnow ? F_SNOW : (Math.cos(phi) < -.25 ? F_GLOW : F_ICE)];
    }, { wrapV: true });
    // Basal crystal spurs flanking tunnel entrance
    for (const s of [-1, 1]) {
      k.rod([s * (half - .8), .1, -1.6], [s * (half - 1.5), 4.6, -1.2], .85, .12, '#86e8ff', 6, F_ICE);
    }
    const arch = new THREE.Mesh(k.build(), glacierMat);
    arch.position.set(lane.x, -.2, z);
    grp.add(arch);

    // Glowing cyan ice chandelier crystals lining the cave interior
    const ik = createMeshKit();
    for (let i = 3; i <= 11; i++) {
      const a = (i / 14) * Math.PI;
      const ix = Math.cos(a) * (half - 1.3);
      const iy = Math.pow(Math.sin(a), .76) * 11.5 + .4;
      const len = 1.4 + (i % 3) * .85;
      ik.rod([ix, iy, 0], [ix, iy - len, 0], .19, .02, '#96f6ff', 6, F_GLOW);
    }
    const ic = new THREE.Mesh(ik.build(), icicleMat);
    ic.position.set(lane.x, 0, z);
    grp.add(ic);
  }
  return grp;
}

function buildSunkenHullGantry(map, kitMat) {
  const grp = new THREE.Group();
  const { startZ, endZ } = map.sunkenHullZone;
  const F_RUST = [.64, .38, 0], F_STEEL = [.30, .78, 0], F_GLOW = [.12, .06, 2.1];
  for (let z = startZ; z <= endZ; z += 20) {
    const lane = map.laneAt(z);
    const half = lane.halfWidth + 1.4;
    const k = createMeshKit();
    for (const s of [-1, 1]) {
      // Sculpted rusted tanker hull ribs + X-braced industrial steel truss + portholes!
      k.bevelBox([s * half, 4.8, 0], [1.65, 11.2, 2.8], .12, '#7d3022', F_RUST, [0, 0, s * .18]);
      k.bevelBox([s * (half - .5), 5.2, -1.45], [1.95, 9.8, .28], .04, '#243a4c', F_STEEL, [0, 0, s * .18]);
      // Cross-bracing industrial steel struts
      for (let lv = 0; lv < 3; lv++) {
        const y0 = 1.4 + lv * 3.1, y1 = y0 + 2.9;
        k.rod([s * (half - .2), y0, -1.2], [s * (half - 1.2), y1, 1.2], .14, .14, '#364d5e', 6, F_STEEL);
        k.rod([s * (half - .2), y1, -1.2], [s * (half - 1.2), y0, 1.2], .14, .14, '#364d5e', 6, F_STEEL);
      }
      k.porthole([s * (half - .95), 6.2, 0], [-s, 0, 0], .55, '#c89e4c', '#ffe088', 1.4, 10);
      k.rod([s * (half - .8), 1.5, -1.2], [s * (half - 2.6), 12.2, 0], .26, .20, '#243a4c', 8, F_STEEL);
      k.ball([s * (half - 2.2), 10.6, 0], .42, '#ffb638', F_GLOW, 10, 8);
      // Hanging rusted salvage chain links
      for (let c = 0; c < 4; c++) {
        k.ring([s * (half - 4.2), 11.4 - c * .68, 0], [c % 2, 0, 1 - (c % 2)], .26, .26, .065, '#4c3228', 10, 4, F_RUST);
      }
    }
    // Overhead torn steel girder truss beam + warning beacon strip
    k.bevelBox([0, 12.6, 0], [half * 2.02, 1.05, 2.0], .10, '#5a241c', F_RUST, [0, 0, .05]);
    k.bevelBox([0, 13.3, 0], [half * 1.95, .36, 2.3], .04, '#243a4c', F_STEEL, [0, 0, .05]);
    k.bevelBox([0, 12.05, -.95], [9.2, .36, .16], .04, '#ffae34', F_GLOW);
    const m = new THREE.Mesh(k.build(), kitMat);
    m.position.set(lane.x, WATER_LEVEL, z);
    grp.add(m);
  }
  return grp;
}

function buildBrokenPierAndWreck(map, kitMat) {
  const grp = new THREE.Group();
  const k = createMeshKit();
  const F_RUST = [.66, .35, 0], F_WOOD = [.74, .06, 0], F_STEEL = [.30, .78, 0];
  // Tilted abandoned polar trawler wreck skeleton beside Seg 1 (z = 612, left bank!)
  const l1 = map.laneAt(612);
  const wx = l1.x + l1.halfWidth + 5.2;
  k.bevelBox([wx, 1.2, 612], [4.8, 2.8, 16.5], .35, '#8c3c2a', F_RUST, [.08, -.28, .26]);
  for (let i = -3; i <= 3; i++) {
    k.rod([wx - 1.4, 2.0, 612 + i * 2.1], [wx + 1.8, 4.6, 612 + i * 2.1], .16, .12, '#4a2820', 6, F_RUST);
  }
  // Broken timber/steel research jetty jutting into Seg 1 water (z = 745, right flank!)
  const l2 = map.laneAt(745);
  const px = l2.x - l2.halfWidth - 2.2;
  for (let i = 0; i < 4; i++) {
    k.bevelBox([px + i * 1.4, .55 - i * .08, 745 + Math.sin(i) * .5], [1.25, .28, 3.4], .04, '#9e7246', F_WOOD, [0, i * .12, -.08]);
    k.rod([px + i * 1.4, -1.2, 743.5], [px + i * 1.4, 1.3, 743.5], .16, .14, '#243a48', 6, F_STEEL);
  }
  grp.add(new THREE.Mesh(k.build(), kitMat));
  return grp;
}

export function buildFrontHalfCourse({ scene, map, glacierMat, snowMat, kitPropMat, kitMatteMat = kitPropMat, kitOrganicMat = kitPropMat, icicleMat, props }) {
  const root = new THREE.Group();
  scene.add(root);
  const ownedGeos = [], ownedMats = [];
  const tG = g => { ownedGeos.push(g); return g; };
  const tM = m => { ownedMats.push(m); return m; };
  const style = map.landmarkStyle || 'rift';

  // 1. Map-aware Tunnel, Shipwreck/Pier & Sunken Hull / Obsidian Gantry Passage!
  if (map.iceCave && map.iceCave.startZ >= 0) root.add(buildBlueIceCaveTunnel(map, glacierMat, icicleMat));
  if (style === 'rift') root.add(buildBrokenPierAndWreck(map, kitPropMat));
  if (map.sunkenHullZone && map.sunkenHullZone.startZ >= 0) root.add(buildSunkenHullGantry(map, kitPropMat));

  // 2. Forking Split Islands (Glacier / Crystal Spire / Basalt Lava Reef / Shipwreck!)
  for (const sp of map.splits) {
    const sg = new THREE.Group();
    sg.position.set(sp.x, (sp.kind === 'glacier' || sp.kind === 'crystal') ? .25 : WATER_LEVEL, sp.z);
    if (sp.kind === 'glacier') {
      formBerg(sg, glacierMat, 0, -sp.rz * .32, sp.rx, sp.rz * .62, sp.height, sp.z * 1.3);
      formBerg(sg, glacierMat, 0, sp.rz * .32, sp.rx * .9, sp.rz * .58, sp.height * .82, sp.z * 2.1);
    } else if (sp.kind === 'crystal') {
      const ck = createMeshKit();
      const F_CR = [.08, .22, 1.55];
      for (let i = -2; i <= 2; i++) {
        ck.rod([0, 0, i * sp.rz * .34], [Math.sin(i * 2) * .6, sp.height * (1.05 - Math.abs(i) * .16), i * sp.rz * .34], sp.rx * .75, .14, i % 2 ? '#c07cff' : '#64f6ff', 6, F_CR);
      }
      sg.add(new THREE.Mesh(tG(ck.build()), kitPropMat));
    } else if (sp.kind === 'basalt') {
      const bk = createMeshKit();
      const F_BS = [.74, .10, 0], F_LV = [.12, .06, 2.2];
      for (let i = -2; i <= 2; i++) {
        bk.rod([Math.sin(i) * .4, -.4, i * sp.rz * .34], [Math.sin(i) * .4, sp.height * (1.0 - Math.abs(i) * .15), i * sp.rz * .34], sp.rx * .78, sp.rx * .62, '#22242c', 6, F_BS);
      }
      bk.ball([0, sp.height * .95, 0], .85, '#ff6824', F_LV, 10, 8);
      sg.add(new THREE.Mesh(tG(bk.build()), kitPropMat));
    } else {
      const wk = createMeshKit();
      wk.bevelBox([0, 1.8, 0], [sp.rx * 1.65, sp.height * .75, sp.rz * 1.45], .35, '#823424', [.65, .36, 0], [.14, 0, .24]);
      wk.ball([0, sp.height * .95, -sp.rz * .45], .42, '#ff6832', [.12, .06, 2.1], 8, 6);
      sg.add(new THREE.Mesh(tG(wk.build()), kitPropMat));
    }
    root.add(sg);
  }

  // 3. Five 3D Auto High-Speed Jump Ramps (Biome-Adaptive: Pearl Clam / Timber Bridge / Neon Mag-Lev / Polar Ice!)
  const makeBiomeRampGeo = (width, length, isAurora) => {
    if (style === 'coral') {
      const k = createMeshKit();
      const F_PEARL = [.16, .28, .25], F_GLOW = [.10, .14, 1.9], F_SHELL = [.62, .12, 0];
      k.grid(12, 12, (u, v) => {
        const x = (u - .5) * width, z = (v - .5) * length;
        const rib = Math.sin(u * Math.PI * 9) * .11;
        const y = Math.pow(v, 1.45) * 2.25 + .18 + rib;
        return [x, y, z, Math.abs(u - .5) > .42 ? '#ff8ad4' : (v > .72 ? '#fff0fc' : '#8ef4ea'), Math.abs(u - .5) > .42 ? F_GLOW : F_PEARL];
      });
      for (const s of [-1, 1]) {
        k.rod([s * width * .52, .25, -length * .5], [s * width * .52, 2.4, length * .5], .16, .16, '#ffb2ea', 7, F_GLOW);
        k.ball([s * width * .52, 2.45, length * .5], .26, '#fff0fa', F_GLOW, 8, 6);
      }
      k.ball([0, .6, -length * .25], [width * .58, .55, length * .35], '#d6b2d4', F_SHELL, 12, 6);
      return k.build();
    }
    if (style === 'kelp') {
      const k = createMeshKit();
      const F_WOOD = [.84, .05, 0], F_GLOW = [.12, .12, 2.0], F_IRON = [.38, .78, 0];
      k.grid(10, 12, (u, v) => {
        const x = (u - .5) * width, z = (v - .5) * length;
        const plank = Math.sin(v * Math.PI * 12) * .055;
        const y = Math.pow(v, 1.45) * 2.2 + .18 + plank;
        return [x, y, z, Math.abs(u - .5) > .42 ? '#ffe268' : '#784c2a', Math.abs(u - .5) > .42 ? F_GLOW : F_WOOD];
      });
      for (const s of [-1, 1]) {
        k.rod([s * width * .52, .25, -length * .5], [s * width * .52, 2.38, length * .5], .18, .18, '#54f0a8', 7, F_GLOW);
        k.ring([s * width * .52, 1.35, 0], [0, .35, 1], .24, .24, .06, '#483b32', 8, 4, F_IRON);
      }
      return k.build();
    }
    if (style === 'abyss') {
      const k = createMeshKit();
      const F_DARK = [.28, .84, 0], F_CYAN = [.10, .14, 2.6], F_PINK = [.10, .14, 2.3];
      k.grid(10, 12, (u, v) => {
        const x = (u - .5) * width, z = (v - .5) * length;
        const y = Math.pow(v, 1.45) * 2.25 + .18;
        const rail = Math.abs(u - .5) > .40;
        return [x, y, z, rail ? '#ff4cb8' : (v > .8 ? '#4cf2ff' : '#182434'), rail ? F_PINK : (v > .8 ? F_CYAN : F_DARK)];
      });
      // 两侧磁浮感应线圈环
      for (let c = 0; c < 4; c++) {
        const zc = -length * .36 + c * length * .24;
        const yc = Math.pow(.14 + c * .24, 1.45) * 2.25 + .18;
        for (const s of [-1, 1]) {
          k.ring([s * width * .52, yc, zc], [0, .3, 1], .34, .34, .08, '#3cf2ff', 8, 4, F_CYAN);
        }
      }
      for (const s of [-1, 1]) k.rod([s * width * .52, .25, -length * .5], [s * width * .52, 2.45, length * .5], .16, .16, '#3cf2ff', 7, F_CYAN);
      return k.build();
    }
    if (style === 'scrap_port') {
      const k = createMeshKit();
      const F_RUST = [.66, .34, 0], F_GLOW = [.12, .10, 2.2], F_STEEL = [.34, .78, 0];
      k.grid(10, 12, (u, v) => {
        const x = (u - .5) * width, z = (v - .5) * length;
        const rib = Math.sin(v * Math.PI * 10) * .065;
        const y = Math.pow(v, 1.45) * 2.25 + .18 + rib;
        return [x, y, z, Math.abs(u - .5) > .41 ? '#ffbe38' : '#c04e26', Math.abs(u - .5) > .41 ? F_GLOW : F_RUST];
      });
      for (const s of [-1, 1]) {
        k.rod([s * width * .52, .25, -length * .5], [s * width * .52, 2.45, length * .5], .18, .18, '#ff9838', 7, F_GLOW);
        // 斜向钢桁架支撑腿与警示灯
        k.beam([s * width * .46, 0, length * .25], [s * width * .46, 1.85, length * .44], .18, .18, '#3c3836', F_STEEL);
        k.beam([s * width * .46, 0, -length * .1], [s * width * .46, 1.1, length * .12], .14, .14, '#3c3836', F_STEEL);
        k.ball([s * width * .52, 2.6, length * .5], .22, '#ff6828', F_GLOW, 6, 4);
      }
      return k.build();
    }
    if (style === 'stormy_cape') {
      const k = createMeshKit();
      const F_WAVE = [.18, .32, .35], F_GLOW = [.12, .12, 2.2];
      k.grid(14, 14, (u, v) => {
        const x = (u - .5) * width, z = (v - .5) * length;
        const curl = Math.sin(u * Math.PI) * .24 * v + Math.sin(u * Math.PI * 5 + v * 6) * .06;
        const y = Math.pow(v, 1.38) * 2.48 + .18 + curl;
        return [x, y, z, v > .78 ? '#e4fcff' : (Math.abs(u - .5) > .38 ? '#58e8ff' : '#126a7a'), v > .78 ? F_GLOW : F_WAVE];
      });
      // 双层立体卷曲碎浪唇缘！
      for (let w = -3; w <= 3; w++) {
        const wx = w * (width / 7.5);
        k.ball([wx, 2.62, length * .48], [.44, .34, .48], '#e8fcff', F_GLOW, 8, 6);
      }
      for (const s of [-1, 1]) k.rod([s * width * .52, .25, -length * .5], [s * width * .52, 2.55, length * .5], .14, .14, '#7cf4ff', 7, F_GLOW);
      return k.build();
    }
    return buildJumpRampGeo(width, length, isAurora);
  };
  const rampGeoStd = tG(makeBiomeRampGeo(4.4, 6.2, false));
  const rampGeoAur = tG(makeBiomeRampGeo(4.4, 6.2, true));
  const rampMat = style === 'kelp' ? kitMatteMat : (style === 'coral' ? kitOrganicMat : kitPropMat);
  for (const rp of map.ramps) {
    const rm = new THREE.Mesh(rp.isAurora ? rampGeoAur : rampGeoStd, rampMat);
    rm.position.set(rp.x, .24, rp.z);
    rm.castShadow = true;
    root.add(rm);
  }
  const airPickupMeshes = new Map();
  for (const ap of map.airPickups) {
    const m = new THREE.Mesh(ap.kind === 'crate' ? props.crateGeo : props.krillGeo, kitPropMat);
    m.position.set(ap.x, ap.y, ap.z);
    m.scale.setScalar(ap.kind === 'crate' ? .88 : 1.05);
    root.add(m);
    airPickupMeshes.set(ap.id, m);
  }

  // 4. Seg 1 Swirling Pulling Ocean Plastic Vortices (custom GLSL spiral shader + orbiting plastic debris!)
  const vortexMat = tM(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime; varying vec2 vUv;
      void main(){
        float r = length(vUv);
        if (r > 1.0) discard;
        float ang = atan(vUv.y, vUv.x);
        float spiral = sin(ang * 5.0 + r * 14.0 - uTime * 5.2);
        float foam = smoothstep(0.15, 0.88, spiral) * smoothstep(0.08, 0.45, r) * (1.0 - smoothstep(0.75, 1.0, r));
        float eye = 1.0 - smoothstep(0.06, 0.34, r);
        vec3 col = mix(vec3(0.03, 0.24, 0.42), vec3(0.72, 0.96, 1.0), foam * 0.85);
        col = mix(col, vec3(0.02, 0.08, 0.18), eye * 0.85);
        float alpha = clamp((1.0 - smoothstep(0.72, 1.0, r)) * (0.58 + foam * 0.40), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }`,
  }));
  const vortexPlaneGeo = tG(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
  const vortexVisuals = map.vortices.map(v => {
    const g = new THREE.Group();
    g.position.set(v.x, WATER_LEVEL + .07, v.z);
    const disc = new THREE.Mesh(vortexPlaneGeo, vortexMat);
    disc.scale.setScalar(v.radius);
    const debrisRing = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const d = new THREE.Mesh(props.debrisGeo, kitPropMat);
      d.position.set(Math.cos(a) * v.radius * .68, .08, Math.sin(a) * v.radius * .68);
      d.rotation.y = a; d.scale.setScalar(.78);
      debrisRing.add(d);
    }
    g.add(disc, debrisRing);
    root.add(g);
    return { v, g, debrisRing };
  });

  // 5. Seg 1 Moving Stepping Floes / Sandbars / Timber Rafts / Mag-Lev Pads!
  const padMat = style === 'coral'
    ? tM(new THREE.MeshStandardMaterial({ color: '#f6eed6', roughness: .78 }))
    : (style === 'kelp'
      ? tM(new THREE.MeshStandardMaterial({ color: '#7a502c', roughness: .82 }))
      : (style === 'abyss'
        ? tM(new THREE.MeshStandardMaterial({ color: '#1b2b3d', emissive: '#0c3a58', emissiveIntensity: .65, metalness: .65, roughness: .28 }))
        : snowMat));
  const floeCapGeo = tG(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2));
  const movingFloeVisuals = map.movingFloes.map(mf => {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(floeCapGeo, padMat);
    cap.position.y = .30; cap.scale.set(mf.rx * .96, 1, mf.rz * .96); cap.receiveShadow = true;
    g.add(cap);
    if (style !== 'coral' && style !== 'kelp' && style !== 'abyss' && style !== 'scrap_port' && style !== 'stormy_cape') {
      iceLip(g, glacierMat, { type: 'ellipse', x: 0, z: 0, rx: mf.rx, rz: mf.rz }, .45);
    }
    g.position.set(map.laneAt(mf.z).x, 0, mf.z);
    root.add(g);
    return { mf, g };
  });

  // 6. Seg 0 Falling Ceiling Icicles (or Stormy Cape Sky Lightning Bolts with Cyan Rings!)
  const icicleSpikeGeo = tG((() => {
    const k = createMeshKit();
    if (style === 'stormy_cape') {
      const F_L = [.10, .12, 2.9];
      k.tube([[0, 16, 0], [.9, 11, .2], [-.8, 6.5, -.2], [.6, 3.0, .1], [0, 0, 0]], [.55, .42, .36, .28, .18], '#8cf6ff', 6, F_L);
      k.tube([[0, 16, 0], [.9, 11, .2], [-.8, 6.5, -.2], [.6, 3.0, .1], [0, 0, 0]], [.22, .18, .15, .12, .08], '#ffffff', 5, F_L);
    } else {
      k.rod([0, 3.8, 0], [0, 0, 0], .88, .05, '#8cf2ff', 7, [.08, .12, .35]);
      k.rod([0, 3.8, 0], [0, 2.2, 0], 1.12, .72, '#dcfbff', 7, [.08, .12, .2]);
    }
    return k.build();
  })());
  const warnRingGeo = tG(new THREE.RingGeometry(.75, 1.0, 28).rotateX(-Math.PI / 2));
  const icicleVisuals = map.fallingIcicles.map(ic => {
    const g = new THREE.Group(); g.position.set(ic.x, .32, ic.z);
    const isBolt = ic.kind === 'lightning' || style === 'stormy_cape';
    const rMat = tM(new THREE.MeshBasicMaterial({ color: isBolt ? '#4cf2ff' : '#ff4254', transparent: true, opacity: .82, side: THREE.DoubleSide, depthWrite: false }));
    const ring = new THREE.Mesh(warnRingGeo, rMat);
    const fill = new THREE.Mesh(floeCapGeo, tM(new THREE.MeshBasicMaterial({ color: isBolt ? '#7c64ff' : '#ff5244', transparent: true, opacity: .30, side: THREE.DoubleSide, depthWrite: false })));
    const spike = new THREE.Mesh(icicleSpikeGeo, isBolt ? kitPropMat : icicleMat);
    g.add(ring, fill, spike);
    root.add(g);
    return { ic, g, ring, fill, spike, rMat, isBolt };
  });

  // 7. Five Fleeing Golden King Krill Snipe Targets (giant crowned golden shrimp + bright reticle ring!)
  const kingKrillGeo = tG((() => {
    const k = createMeshKit();
    const F_GOLD = [.16, .74, .85], F_GLOW = [.12, .06, 2.2];
    k.lathe([[-1.1, .05, .05], [-.55, .36, .42], [.25, .48, .50], [.92, .32, .32], [1.32, .06, .06]], 14,
      (u, v) => (v > .55 ? '#ffdf48' : '#ff9824'), F_GOLD, { rot: [Math.PI / 2, 0, 0] });
    // Crown & vibrant neon target ring
    k.ring([0, .72, .2], [0, 1, 0], .38, .38, .08, '#fff6a0', 12, 5, F_GLOW);
    k.ring([0, 0, 0], [0, 0, 1], 1.25, 1.25, .07, '#ffe458', 22, 6, F_GLOW);
    return k.build();
  })());
  const movingTargetVisuals = map.movingTargets.map(mt => {
    const m = new THREE.Mesh(kingKrillGeo, kitPropMat);
    m.position.set(map.laneAt(mt.z).x, 1.35, mt.z);
    root.add(m);
    return { mt, m };
  });

  // 8. Eight Flashing Red Chain-Explosive Oil Barrels in Seg 2!
  const redBarrelGeo = tG((() => {
    const k = createMeshKit();
    const F_RED = [.28, .22, .32], F_GLOW = [.12, .06, 2.4];
    k.lathe([[-.85, .68], [-.75, .74], [0, .74], [.75, .74], [.85, .68]], 16,
      (u, v) => (v > .38 && v < .62 ? (Math.sin(u * Math.PI * 12) > 0 ? '#ffe448' : '#181818') : '#e62e24'), F_RED);
    k.ball([0, 1.15, 0], .26, '#ff4828', F_GLOW, 10, 8);
    k.ring([0, 1.15, 0], [0, 1, 0], .62, .62, .07, '#ff7832', 16, 5, F_GLOW);
    return k.build();
  })());
  const barrelVisuals = map.explosiveBarrels.map(eb => {
    const m = new THREE.Mesh(redBarrelGeo, kitPropMat);
    m.position.set(map.laneAt(eb.z).x, WATER_LEVEL + .72, eb.z);
    m.scale.setScalar(1.12);
    root.add(m);
    return { eb, m };
  });

  // 9. Three Periodic Sweeping Steam / Black-Oil Jets in Seg 2!
  const steamWarnGeo = tG(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const steamPlumeGeo = tG(new THREE.CylinderGeometry(.92, 1.25, 1, 14, 1, true).rotateZ(Math.PI / 2));
  const steamVisuals = map.steamJets.map(sj => {
    const g = new THREE.Group(); g.position.set(sj.x, WATER_LEVEL + .12, sj.z);
    const wMat = tM(new THREE.MeshBasicMaterial({ color: '#ff8a28', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
    const warn = new THREE.Mesh(steamWarnGeo, wMat);
    warn.scale.set(sj.width, sj.depth, 1);
    const pMat = tM(new THREE.MeshBasicMaterial({ color: '#f2f9ff', transparent: true, opacity: .82, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const plume = new THREE.Mesh(steamPlumeGeo, pMat);
    plume.position.y = 1.05; plume.scale.set(sj.width, 1.2, 1.2); plume.visible = false;
    g.add(warn, plume);
    root.add(g);
    return { sj, g, warn, plume, wMat, pMat };
  });

  // 10. Four Sculpted Craggy Avalanche Snowballs (or Swinging Overhead Crane Containers in Scrap Port!)
  const snowballGeo = tG((() => {
    const k = createMeshKit();
    if (style === 'scrap_port') {
      const F_BOX = [.62, .30, 0], F_CH = [.32, .80, 0];
      k.bevelBox([0, 0, 0], [2.4, 1.5, 1.4], .08, '#d45828', F_BOX);
      for (let r = -1; r <= 1; r++) k.bevelBox([r * .72, 0, -.72], [.14, 1.32, .08], .02, '#822c14', F_BOX);
      for (const s of [-1, 1]) k.chain([s * .85, .75, 0], [s * .85, 5.2, 0], 7, .14, '#2d3438', F_CH);
      return k.build();
    }
    const F_SNOW = [.82, .04, 0], F_ICE = [.14, .18, .25];
    k.grid(18, 12, (u, v) => {
      const a = u * Math.PI * 2, phi = (v - .5) * Math.PI;
      const bump = 1 + .11 * Math.sin(a * 5 + phi * 4) + .08 * Math.cos(a * 7 - phi * 6);
      const r = Math.cos(phi) * bump;
      const isIce = Math.sin(a * 6 + phi * 5) > .62;
      return [Math.cos(a) * r, Math.sin(phi) * bump, Math.sin(a) * r, isIce ? '#90e8ff' : '#f3fbfe', isIce ? F_ICE : F_SNOW];
    }, { wrapU: true });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.rod([Math.cos(a) * .72, Math.sin(i * 1.7) * .55, Math.sin(a) * .72], [Math.cos(a) * 1.18, Math.sin(i * 1.7) * .85, Math.sin(a) * 1.18], .22, .04, '#92eeff', 5, F_ICE);
    }
    return k.build();
  })());
  const snowLineMat = tM(new THREE.MeshBasicMaterial({ color: '#ff6454', transparent: true, opacity: .48, side: THREE.DoubleSide, depthWrite: false }));
  const snowballVisuals = map.snowballs.map(sb => {
    const g = new THREE.Group();
    const rail = new THREE.Mesh(steamWarnGeo, snowLineMat);
    rail.position.set(sb.baseX, .34, sb.z); rail.scale.set(sb.spanX * 2, sb.radius * 1.4, 1);
    const ball = new THREE.Mesh(snowballGeo, kitPropMat);
    ball.scale.setScalar(sb.radius); ball.castShadow = true;
    g.add(rail, ball);
    root.add(g);
    return { sb, g, rail, ball };
  });

  // 11. Four Towering Contested Team Airdrop Supply Beacons (shared Blue vs Red race!)
  const airdropBeamGeo = tG(new THREE.CylinderGeometry(.55, 1.45, 16, 16, 1, true));
  airdropBeamGeo.translate(0, 8, 0);
  const airdropVisuals = map.airdropPoints.map(ap => {
    const g = new THREE.Group(); g.position.set(ap.x, .26, ap.z);
    const bMat = tM(new THREE.MeshBasicMaterial({ color: '#64f6ff', transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const beam = new THREE.Mesh(airdropBeamGeo, bMat);
    const crate = new THREE.Mesh(props.crateGeo, kitPropMat);
    crate.position.y = 1.65; crate.scale.setScalar(1.18);
    const ring = new THREE.Mesh(warnRingGeo, tM(new THREE.MeshBasicMaterial({ color: '#ffe458', transparent: true, opacity: .82, side: THREE.DoubleSide, depthWrite: false })));
    ring.scale.setScalar(3.4); ring.position.y = .10;
    g.add(beam, crate, ring);
    root.add(g);
    return { ap, g, beam, crate, ring, bMat };
  });

  function update(sim, team, focusZ, t) {
    // Once player is deep into Boss Canyon, cull entire front-half course in 1 line!
    if (focusZ > 1925) { root.visible = false; return; }
    root.visible = true;
    vortexMat.uniforms.uTime.value = t;
    for (const vv of vortexVisuals) {
      vv.g.visible = Math.abs(vv.v.z - focusZ) < 135;
      if (vv.g.visible) vv.debrisRing.rotation.y = t * 1.9;
    }
    for (const mf of movingFloeVisuals) {
      mf.g.visible = Math.abs(mf.mf.z - focusZ) < 135;
      if (mf.g.visible) mf.g.position.x = map.movingFloeX(mf.mf, t);
    }
    for (const [id, mesh] of airPickupMeshes) {
      mesh.visible = !team.airPickedIds.has(id) && Math.abs(mesh.position.z - focusZ) < 135;
      if (mesh.visible) mesh.rotation.y = t * 2.2 + id;
    }
    for (const iv of icicleVisuals) {
      const vis = Math.abs(iv.ic.z - focusZ) < 125;
      iv.g.visible = vis;
      if (!vis) continue;
      const st = map.icicleState(iv.ic, t);
      iv.ring.visible = st.warning || st.active;
      iv.fill.visible = st.warning || st.active;
      iv.ring.scale.setScalar(iv.ic.r);
      iv.fill.scale.setScalar(iv.ic.r * clamp(st.warnProg, .15, 1));
      iv.rMat.color.set(iv.isBolt ? (st.active ? '#ffffff' : '#4cf2ff') : (st.active ? '#fff284' : '#ff4254'));
      if (iv.isBolt) {
        iv.spike.visible = st.active;
        iv.spike.position.set(0, 0, 0);
        iv.spike.rotation.y = t * 16;
      } else if (st.active) {
        iv.spike.visible = true;
        iv.spike.position.set(0, .1, 0);
      } else if (st.warning) {
        iv.spike.visible = true;
        const shake = Math.sin(t * 48) * .16 * st.warnProg;
        iv.spike.position.set(shake, 8.6 - st.warnProg * 1.4, 0);
      } else {
        iv.spike.visible = true;
        iv.spike.position.set(0, 9.2, 0);
      }
    }
    for (const mv of movingTargetVisuals) {
      const vis = !team.brokenMovingIds.has(mv.mt.id) && Math.abs(mv.mt.z - focusZ) < 135;
      mv.m.visible = vis;
      if (!vis) continue;
      const pos = map.movingTargetPos(mv.mt, t);
      mv.m.position.set(pos.x, 1.35 + Math.sin(t * 5 + mv.mt.id) * .25, pos.z);
      mv.m.rotation.y = Math.cos(t * mv.mt.speed + mv.mt.phase) > 0 ? Math.PI * .5 : -Math.PI * .5;
    }
    for (const bv of barrelVisuals) {
      const vis = !team.explodedBarrelIds.has(bv.eb.id) && Math.abs(bv.eb.z - focusZ) < 135;
      bv.m.visible = vis;
      if (!vis) continue;
      const pos = map.barrelPos(bv.eb, t);
      bv.m.position.set(pos.x, WATER_LEVEL + .72 + Math.sin(t * 3.8 + bv.eb.id) * .12, pos.z);
      bv.m.rotation.y = t * 1.1 + bv.eb.id;
    }
    for (const sv of steamVisuals) {
      const vis = Math.abs(sv.sj.z - focusZ) < 135;
      sv.g.visible = vis;
      if (!vis) continue;
      const st = map.steamJetState(sv.sj, t);
      sv.warn.visible = st.warning || st.active;
      sv.wMat.color.set(st.active ? '#ff3a28' : '#ffb838');
      sv.wMat.opacity = st.active ? .72 : (.32 + .22 * Math.sin(t * 14));
      sv.plume.visible = st.active;
      if (st.active) sv.plume.rotation.x = t * 12;
    }
    for (const sbv of snowballVisuals) {
      const vis = Math.abs(sbv.sb.z - focusZ) < 135;
      sbv.g.visible = vis;
      if (!vis) continue;
      const st = map.snowballState(sbv.sb, t);
      sbv.ball.visible = st.active;
      sbv.rail.visible = st.warning || st.active;
      if (st.active) {
        if (sbv.sb.kind === 'crane_container') {
          sbv.ball.position.set(st.x, 2.35 + Math.abs(Math.sin((st.u - .5) * Math.PI)) * -.4, sbv.sb.z);
          sbv.ball.rotation.z = (st.u - .5) * -.22 * sbv.sb.dir;
        } else {
          sbv.ball.position.set(st.x, .32 + sbv.sb.radius, sbv.sb.z);
          sbv.ball.rotation.z = -sbv.sb.dir * st.u * Math.PI * 6;
        }
      }
    }
    for (const av of airdropVisuals) {
      const claimed = sim.claimedAirdrops.has(av.ap.id);
      av.g.visible = !claimed && Math.abs(av.ap.z - focusZ) < 155;
      if (!av.g.visible) continue;
      av.crate.rotation.y = t * 1.6;
      av.crate.position.y = 1.65 + Math.sin(t * 3.2) * .28;
      av.ring.rotation.z = t * 2.0;
      av.beam.rotation.y = t * 1.4;
    }
  }

  function dispose() {
    root.traverse(o => o.geometry?.dispose?.());
    for (const g of ownedGeos) g?.dispose?.();
    for (const m of ownedMats) m?.dispose?.();
  }
  return { update, dispose };
}

// --- Biome-Specific Sculpted Close-Range Track Shore Architecture (Replaces generic polar snow-bank feel!) ---
export function buildBiomeShoreDetails({ biomeIdx, map, z0, z1, parent, kitMatteMat, kitPropMat, kitOrganicMat }) {
  if (biomeIdx <= 0) return null;
  const kBase = createMeshKit();
  const kMet = createMeshKit();
  const kOrg = createMeshKit();
  let hasBase = false, hasMet = false, hasOrg = false;
  const F_CONC = [.92, .03, 0], F_RUST = [.68, .34, 0], F_STEEL = [.34, .78, 0], F_RUB = [.94, .02, 0];
  const F_ROCK = [.92, .04, 0], F_WOOD = [.86, .04, 0], F_CORAL = [.62, .10, 0];
  const F_CYAN = [.10, .14, 2.4], F_PINK = [.10, .14, 2.2], F_YELL = [.42, .48, 0], F_GLOW = [.12, .10, 2.2];

  if (biomeIdx === 4) {
    // 绯红潮汐废港：分段混凝土防波堤顶盖 + 黑橡胶防撞护舷轮胎 + 铸铁系缆桩 + 黄黑安全钢护栏 + 暗涵排水管口
    for (let z = z0 + 6; z < z1 - 2; z += 12) {
      const lane = map.laneAt(z);
      for (const s of [-1, 1]) {
        const edge = lane.x + s * (lane.halfWidth + .15);
        // 混凝土防波堤路缘压顶石
        kBase.bevelBox([edge + s * 1.1, .92, z], [2.2, .38, 11.4], .08, '#665b52', F_CONC);
        hasBase = true;
        // 悬垂成对黑色橡胶防撞护舷轮胎（立体外挂+吊挂铁链！）
        for (const tz of [z - 2.6, z + 2.6]) {
          kBase.ring([edge - s * .06, .42, tz], [s, 0, 0], .56, .56, .19, '#19181c', 12, 5, F_RUB);
          kMet.rod([edge + s * .06, 1.08, tz - .28], [edge - s * .05, .86, tz - .28], .042, .042, '#4a423e', 4, F_STEEL);
          kMet.rod([edge + s * .06, 1.08, tz + .28], [edge - s * .05, .86, tz + .28], .042, .042, '#4a423e', 4, F_STEEL);
        }
        // 铸铁系缆桩（Bollard）
        kMet.rod([edge + s * .72, 1.08, z], [edge + s * .72, 1.68, z], .22, .18, '#2d2828', 8, F_STEEL);
        kMet.bevelBox([edge + s * .72, 1.72, z], [.52, .16, .28], .04, '#b87c24', F_YELL);
        // 黄黑安全钢护栏立柱与横杆
        kMet.rod([edge + s * 1.85, 1.08, z - 5.2], [edge + s * 1.85, 2.22, z - 5.2], .075, .075, '#d49a24', 6, F_YELL);
        kMet.rod([edge + s * 1.85, 1.08, z + 5.2], [edge + s * 1.85, 2.22, z + 5.2], .075, .075, '#d49a24', 6, F_YELL);
        kMet.rod([edge + s * 1.85, 2.08, z - 5.4], [edge + s * 1.85, 2.08, z + 5.4], .06, .06, z % 24 < 12 ? '#e0aa28' : '#242022', 6, F_RUST);
        kMet.rod([edge + s * 1.85, 1.62, z - 5.4], [edge + s * 1.85, 1.62, z + 5.4], .045, .045, '#5e4c42', 5, F_RUST);
        if (Math.floor(z / 12) % 3 === 0) {
          // 排水暗涵钢口与警示灯
          kMet.ring([edge + s * .06, .35, z], [s, 0, 0], .42, .42, .12, '#3a3230', 8, 4, F_RUST);
          kMet.ball([edge + s * 1.85, 2.34, z - 5.2], .14, '#ff7828', F_GLOW, 6, 4);
        }
        hasMet = true;
      }
    }
  } else if (biomeIdx === 5) {
    // 风暴好望角：4 根高度错落六角柱状玄武岩簇 + 湿润潮汐基座碎石
    for (let z = z0 + 6; z < z1 - 2; z += 9) {
      const lane = map.laneAt(z);
      for (const s of [-1, 1]) {
        const seed = z * 1.7 + s * 3.1;
        const edge = lane.x + s * (lane.halfWidth + .72);
        const h1 = 1.6 + Math.abs(Math.sin(seed)) * 1.9;
        kBase.rod([edge + s * .42, -.5, z - 1.1], [edge + s * .25, h1 * .72, z - 1.05], .58, .32, '#14202b', 6, F_ROCK);
        kBase.rod([edge + s * .95, -.5, z + .2],  [edge + s * .72, h1 * 1.18, z + .25], .72, .36, '#1e2e3d', 6, F_ROCK);
        kBase.rod([edge + s * 1.62, -.5, z + 1.5], [edge + s * 1.48, h1 * .90, z + 1.58], .64, .30, '#263848', 6, F_ROCK);
        kBase.rod([edge + s * 2.18, -.5, z + 3.0], [edge + s * 2.02, h1 * 1.32, z + 3.1], .78, .38, '#16232e', 6, F_ROCK);
        kBase.ball([edge + s * .18, .20, z + .75], [.75, .26, 1.55], '#2f4e5c', F_ROCK, 7, 5);
        hasBase = true;
      }
    }
  } else if (biomeIdx === 1) {
    // 翡翠珊瑚大礁：沿白沙滩散布圆润礁石、多彩扇珊瑚与立体贝壳
    const cCols = ['#e85884', '#f28e3c', '#36d8bc', '#c262e0'];
    for (let z = z0 + 8; z < z1 - 2; z += 14) {
      const lane = map.laneAt(z);
      for (const s of [-1, 1]) {
        const seed = z * .7 + s * 2.3;
        const edge = lane.x + s * (lane.halfWidth + 1.45);
        kBase.ball([edge + s * .6, .35, z], [1.25, .62, 1.45], '#c2b49a', F_ROCK, 8, 5);
        hasBase = true;
        const cc = cCols[Math.abs(Math.floor(z / 14 + (s > 0 ? 1 : 0))) % 4];
        addStaghornBranch(kOrg, [edge + s * 1.15, .45, z + 2.4], [0, 1, 0], 1.35 + Math.abs(Math.sin(seed)) * .6, .18, cc, '#ffe8b8', F_CORAL, [.22, .16, .9], 1, seed);
        if (Math.floor(z / 14) % 2 === 0) {
          addBrainCoral(kOrg, [edge + s * 1.6, .48, z - 3.0], .78, '#ffe28e', cc, F_CORAL, seed);
        }
        hasOrg = true;
      }
    }
  } else if (biomeIdx === 2) {
    // 黄金海藻幽林：栈桥浸水圆木桩柱 + 垂悬粗麻绳护栏 + 青苔巨石
    for (let z = z0 + 5; z < z1 - 2; z += 10) {
      const lane = map.laneAt(z);
      for (const s of [-1, 1]) {
        const edge = lane.x + s * (lane.halfWidth + .12);
        kBase.rod([edge, -.6, z], [edge, 2.05 + (z % 20 === 0 ? .25 : 0), z], .30, .26, '#462b18', 7, F_WOOD);
        kBase.ring([edge, 1.72, z], [0, 1, 0], .31, .31, .06, '#584432', 7, 4, F_WOOD);
        // 两桩之间的微垂粗麻绳
        const nextLane = map.laneAt(z + 10);
        const nx = nextLane.x + s * (nextLane.halfWidth + .12);
        kBase.tube([[edge, 1.68, z], [(edge + nx) * .5, 1.18, z + 5], [nx, 1.68, z + 10]], .065, '#a88a56', 5, F_WOOD);
        if (Math.floor(z / 10) % 2 === 0) {
          kBase.ball([edge + s * 1.25, .42, z + 4.5], [1.05, .72, 1.35], '#2e4e34', F_ROCK, 7, 5);
        }
        hasBase = true;
      }
    }
  } else if (biomeIdx === 3) {
    // 深渊热液遗城：倾斜黑钛防撞装甲墩 + 发光电蓝/品红导流灯管 + 沿边海底高压管路！
    for (let z = z0 + 6; z < z1 - 2; z += 12) {
      const lane = map.laneAt(z);
      for (const s of [-1, 1]) {
        const edge = lane.x + s * (lane.halfWidth + .72);
        kMet.bevelBox([edge + s * .35, .82, z], [1.15, 1.25, 2.2], .12, '#1d2b38', F_STEEL, [0, 0, -s * .22]);
        kMet.bevelBox([edge - s * .22, 1.05, z], [.14, .32, 1.6], .03, s > 0 ? '#3ceeff' : '#ff4cb8', s > 0 ? F_CYAN : F_PINK);
        const nextLane = map.laneAt(z + 12);
        const nx = nextLane.x + s * (nextLane.halfWidth + 1.15);
        kMet.tube([[edge + s * .78, .68, z], [(edge + nx) * .5 + s * .4, .72, z + 6], [nx, .68, z + 12]], .28, '#283644', 7, F_STEEL);
        kMet.ring([edge + s * .78, .68, z + 1.2], [0, 0, 1], .34, .34, .08, '#c8983c', 8, 4, F_YELL);
        hasMet = true;
      }
    }
  }

  const grp = new THREE.Group();
  if (hasBase) { const m = new THREE.Mesh(kBase.build(), kitMatteMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
  if (hasMet) { const m = new THREE.Mesh(kMet.build(), kitPropMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
  if (hasOrg) { const m = new THREE.Mesh(kOrg.build(), kitOrganicMat); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
  parent.add(grp);
  return grp;
}
