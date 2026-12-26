// 3v3 Polar Boss Race Cinema-Grade 3D Renderer (Forced Third-Person Action Camera)
// Reuses host WebGLRenderer, HDR Bloom PostFX, PMREM polar env, 8-species penguin factory,
// plus full flagship polar-art & hazard-scene assets:
//   - 11-layer glacier canyon walls with glazeIce subsurface scatter & shoreline caustics
//   - powder-v3 sastrugi snow track with 512px bump map & HDR diamond sparkles
//   - formBerg sculpted icebergs, leeward icicle curtains, iceLip stepping floes & brash ice
//   - Segment 2 full icebreaker tanker + containment boom + RIB rescue launch landmark
//   - 3D soaring albatross flock + blowing snow particles + polar diamond dust
//   - 100% sculpted createMeshKit props (streamlined fish, slatted crates, star krill gems,
//     6-sided ice crystal clusters, ribbed oil drums, braided nets + 8-rib buoys, debris clusters,
//     bolted gates with 3D polar field-worker guides, twin-tower boost & aurora arches)
//   - Zero wireframes / zero primitive spheres: Fresnel energy shields, leaping 3D Orca slams,
//     orbiting ice blades, multi-curtain aurora pillars & 3D billowing Blacktide collapse wave wall!

import * as THREE from './vendor/three.module.js';
import {
  createSky, createRange, oceanLight, glazeIce, paintSwells, paintSnowBump,
  createMeshKit, createKitMaterial, createFlock, createResponse, buildRescueStation,
  createPolarEnvironment, createProceduralDetailMaps,
} from './polar-art.js?v=4.0.0-release';
import { formBerg, iceLip, ropeLoop, WATER_LEVEL } from './hazard-scene.js?v=4.0.0-release';
import { createFieldWorkerFactory } from './field-worker.js?v=4.0.0-release';
import { buildSculptedBoss, buildHeroOrca, createFresnelMat } from './race-boss-models.js?v=4.0.0-release';
import { buildRaceLandmarks, createRaceVFXEngine, createPenguinRibbonTrails } from './race-vfx.js?v=4.0.0-release';
import {
  buildRichBackground, buildFrontHalfCourse, buildBiomeShoreDetails,
  buildCoralArch, buildCoralAtollIsland, buildGiantKelpPillar, buildKelpWoodenToriiArch,
  buildAbyssMiningArch, buildBlackSmokerChimney, buildAbyssTubeWormCluster,
  buildScrapGantryCrane, buildScrapContainerStack, buildRustedFreighterWreck,
  buildStormSeaStackArch, buildStoneCliffLighthouse, buildStormCragStack,
} from './race-world-props.js?v=4.0.0-release';
import { BOSS_ARENA_START } from './race-map.js?v=4.0.0-release';

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

// 11-layer Antarctic glacier strata + 3 Global Non-Polar Biome cliff strata!
const GLACIER_LAYERS = [
  [0, 0, '#0c668d'], [.03, 0, '#2486b0'], [.045, .07, '#b5f3f7'], [.085, .13, '#176994'],
  [.35, .20, '#2397c2'], [.58, .11, '#49abd1'], [.78, .03, '#87def7'],
  [.85, .09, '#539bc5'], [.885, 0, '#d7f8fd'], [.966, .028, '#ebf9fd'], [1, .16, '#fffdf9'],
];
const CORAL_LAYERS = [
  [0, 0, '#0a5e70'], [.05, 0, '#1e8a98'], [.10, .06, '#c8b894'], [.20, .12, '#cbb894'],
  [.38, .18, '#a89678'], [.56, .12, '#b8766e'], [.74, .05, '#c8a87e'],
  [.85, .09, '#968468'], [.92, 0, '#dfd0b0'], [.97, .02, '#3c7a42'], [1, .14, '#508e48'],
];
const KELP_LAYERS = [
  [0, 0, '#0c3e36'], [.04, 0, '#185e4c'], [.09, .08, '#287a58'], [.18, .14, '#4e5838'],
  [.38, .18, '#6a5232'], [.58, .12, '#466842'], [.76, .05, '#8a6c3c'],
  [.86, .08, '#38603c'], [.93, 0, '#729248'], [.97, .02, '#4a7a42'], [1, .14, '#689e50'],
];
const ABYSS_LAYERS = [
  [0, 0, '#060c18'], [.04, 0, '#101828'], [.09, .08, '#ff5c1c'], [.16, .12, '#1c202c'],
  [.36, .18, '#161c28'], [.56, .12, '#243044'], [.74, .05, '#1e2838'],
  [.85, .08, '#38546e'], [.92, 0, '#1a2230'], [.97, .02, '#2a384c'], [1, .12, '#3a4a62'],
];
const SCRAP_LAYERS = [
  [0, 0, '#2a1618'], [.05, 0, '#5a2622'], [.11, .07, '#9e442c'], [.20, .12, '#64544e'],
  [.38, .18, '#7c382a'], [.56, .11, '#a85a32'], [.74, .04, '#8a6848'],
  [.84, .08, '#543632'], [.91, 0, '#c86838'], [.97, .02, '#7d4a3a'], [1, .14, '#e69854'],
];
const STORM_LAYERS = [
  [0, 0, '#081a24'], [.05, 0, '#103442'], [.10, .07, '#347a7c'], [.19, .12, '#1a2632'],
  [.38, .18, '#16202a'], [.58, .12, '#263442'], [.76, .04, '#2e4050'],
  [.86, .08, '#1c2836'], [.92, 0, '#446274'], [.97, .02, '#283848'], [1, .14, '#82b4c4'],
];

function makeCanvasTex(paint, size = 256, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintOilTex(ctx, size) {
  const c = size / 2;
  const g = ctx.createRadialGradient(c * .8, c * .85, 6, c, c, c);
  g.addColorStop(0, '#233244'); g.addColorStop(.78, '#17242f'); g.addColorStop(1, '#101b25');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 10; i++) {
    const y = 44 + i * 16;
    const sh = ctx.createLinearGradient(20, y - 10, size - 20, y + 20);
    sh.addColorStop(0, 'rgba(90,130,170,0)'); sh.addColorStop(.3, 'rgba(65,165,215,.78)');
    sh.addColorStop(.55, 'rgba(205,112,196,.72)'); sh.addColorStop(.78, 'rgba(225,172,72,.68)');
    sh.addColorStop(1, 'rgba(88,151,144,0)');
    ctx.strokeStyle = sh; ctx.lineWidth = i % 3 === 0 ? 8 : 3;
    ctx.beginPath(); ctx.moveTo(16, y); ctx.bezierCurveTo(75, y - 24, 150, y + 24, size - 16, y); ctx.stroke();
  }
}

function buildCliffsStrip(parent, mat, N, sample, orientation, shadeHex = '#105483') {
  const pos = [], col = [], idx = [], tint = new THREE.Color(), shade = new THREE.Color(shadeHex);
  let stride = 0;
  for (let j = 0; j <= N; j++) sample(j / N, j, (i, x, y, z, c, fissure, sf) => {
    pos.push(x, y, z);
    tint.set(c).lerp(shade, fissure).multiplyScalar(sf);
    col.push(tint.r, tint.g, tint.b);
    if (j === 0) { stride++; return; }
    if (i === 0) return;
    const v = pos.length / 3 - 1, bef = v - stride;
    if (orientation > 0) idx.push(bef - 1, bef, v - 1, bef, v, v - 1);
    else idx.push(bef - 1, v - 1, bef, bef, v - 1, v);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m); return m;
}

// --- Sculpted Race Prop Geometries (100% createMeshKit PBR, zero primitive shapes!) ---
function buildPropLibrary() {
  const TAU = Math.PI * 2;
  const F_GOLD = [.18, .72, .45], F_GLOW = [.14, .06, 2.0], F_WOOD = [.72, .06, 0];
  const F_STEEL = [.26, .82, 0], F_ICE = [.08, .10, .06], F_PAINT = [.36, .14, 0];
  const F_PET = [.14, .06, 0], F_FISH = [.18, .35, .10], F_BUOY = [.26, .12, 0];

  // 1. Sculpted Streamlined Antarctic Golden Fish (body + dorsal/pectoral/caudal fins + glossy eyes)
  const fishGeo = (() => {
    const k = createMeshKit();
    k.lathe([
      [-.72, .01, .02], [-.50, .08, .12], [-.20, .20, .24], [.12, .24, .26],
      [.42, .18, .19], [.64, .09, .09], [.78, .01, .01],
    ], 16, (u, v) => {
      const up = -Math.cos(u * TAU);
      return up > .32 ? '#e2881e' : (up > -.18 ? '#ffcb3d' : '#fff4c8');
    }, F_FISH, { rot: [Math.PI / 2, 0, 0] });
    // Dorsal crest fin & forked tail fin
    k.grid(6, 5, (u, v) => [0, .22 + v * .26 * Math.sin(u * Math.PI), .25 - u * .65, '#f2a42c', F_FISH]);
    k.grid(5, 6, (u, v) => [(u - .5) * .04, (v - .5) * (.14 + u * .44), -.66 - u * .36, '#f6b83e', F_FISH]);
    for (const s of [-1, 1]) {
      k.grid(5, 4, (u, v) => [s * (.20 + u * .24), -.02 - u * .06, .18 - u * .24 + (v - .5) * .16, '#f2b238', F_FISH], { flip: s < 0 });
      k.ball([s * .14, .06, .48], [.055, .055, .042], '#fffdf4', [.06, .1, 0], 8, 6);
      k.ball([s * .165, .06, .50], [.032, .032, .025], '#101820', [.04, .1, 0], 6, 4);
    }
    return k.build();
  })();

  // 2. Sculpted Golden Krill-Crystal Emblem (cut octahedral prism + ornate bronze cradle ring + dual orbital arcs & sparks!)
  const krillGeo = (() => {
    const k = createMeshKit();
    const F_BRONZE = [.30, .82, 0];
    // Ornate lower bronze cradle pedestal & recessed crystal collar
    k.ring([0, -.52, 0], [0, 1, 0], .38, .38, .055, '#c89238', 14, 5, F_BRONZE);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      k.rod([Math.cos(a) * .36, -.52, Math.sin(a) * .36], [Math.cos(a) * .52, -.12, Math.sin(a) * .52], .04, .03, '#e2b24e', 5, F_BRONZE);
    }
    // Multi-tiered cut amber-gold gemstone crystal core
    k.rod([0, -.68, 0], [0, -.06, 0], .04, .48, '#e89614', 8, F_GOLD);
    k.rod([0, -.06, 0], [0, .14, 0], .48, .50, '#ffd448', 8, F_GOLD);
    k.rod([0, .14, 0], [0, .78, 0], .50, .03, '#fff098', 8, F_GLOW);
    // Crisp bevelled orbital halo rings + 4 miniature orbiting star shards
    k.ring([0, .05, 0], [.25, 1, .18], .96, .96, .048, '#68f2ff', 24, 6, F_GLOW);
    k.ring([0, .05, 0], [-.35, .8, -.25], .82, .82, .038, '#ffe066', 22, 5, F_GOLD);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU;
      k.rod([Math.cos(a) * .96, -.04, Math.sin(a) * .96], [Math.cos(a) * .96, .16, Math.sin(a) * .96], .08, .01, '#ffffff', 4, F_GLOW);
    }
    return k.build();
  })();

  // 3. Harbour-Grade Slatted Supply Crate + Swaying Orange/White Airdrop Parachute & 4 Rigging Lines!
  const crateGeo = (() => {
    const k = createMeshKit();
    k.crate([0, 0, 0], [1.42, 1.28, 1.42], '#c99252', '#213d50');
    // Glowing tactical card badge on all 4 side faces
    for (const sz of [-.73, .73]) {
      k.bevelBox([0, 0, sz], [.66, .66, .05], .02, '#1a3444', F_STEEL);
      k.bevelBox([0, 0, sz + Math.sign(sz) * .03], [.44, .16, .03], .01, '#ffcf48', F_GLOW);
      k.bevelBox([0, 0, sz + Math.sign(sz) * .03], [.16, .44, .03], .01, '#ffcf48', F_GLOW);
    }
    k.ring([0, .74, 0], [0, 0, 1], .22, .22, .05, '#c6d8e2', 12, 5, F_STEEL);
    // Orange/white ribbed polar airdrop parachute canopy & 4 taut shroud lines!
    k.grid(16, 8, (u, v) => {
      const a = u * TAU, phi = v * Math.PI * .46;
      const r = 1.65 * Math.sin(phi) * (1 + .05 * Math.sin(a * 8));
      const y = 2.15 + 1.05 * Math.cos(phi);
      return [Math.cos(a) * r, y, Math.sin(a) * r, Math.floor(u * 8) % 2 ? '#f06a24' : '#f4fbfe', [.58, .05, 0]];
    }, { wrapU: true });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI * .25;
      k.rod([Math.cos(a) * .58, .66, Math.sin(a) * .58], [Math.cos(a) * 1.48, 2.26, Math.sin(a) * 1.48], .025, .022, '#dcebf2', 5, F_STEEL);
    }
    return k.build();
  })();

  // 4. Sculpted Multi-Spire Faceted Glacial Ice Crystal Cluster with Snow Base Mound (shootable obstacle)
  const iceSpireGeo = (() => {
    const k = createMeshKit();
    k.ball([0, .06, 0], [1.22, .32, 1.22], '#edf8fc', [.82, .04, 0], 14, 6);
    const spires = [[0, 0, .54, 2.38, 0, 0], [.54, .34, .35, 1.54, .24, -.16], [-.50, .28, .33, 1.62, -.22, .16], [.30, -.50, .31, 1.38, -.16, -.22], [-.36, -.44, .29, 1.28, .18, .20]];
    for (const [bx, bz, r, h, tx, tz] of spires) {
      k.rod([bx, .05, bz], [bx + tx, h, bz + tz], r, .04, '#8ce8ff', 6, F_ICE);
      k.rod([bx, .05, bz], [bx + tx * .42, h * .48, bz + tz * .42], r * 1.15, r * .88, '#2cb0d8', 6, F_ICE);
    }
    return k.build();
  })();

  // 5. Tilted Industrial Ribbed Floating Oil Drum with Hazard Band & Leaking Crude Drip
  const barrelGeo = (() => {
    const k = createMeshKit();
    k.lathe([
      [-.82, .62], [-.78, .66], [-.30, .66], [-.25, .71], [-.20, .66],
      [.20, .66], [.25, .71], [.30, .66], [.78, .66], [.82, .62],
    ], 18, (u, v) => {
      if (v > .38 && v < .62) return Math.sin(u * TAU * 8) > 0 ? '#f2b82e' : '#18222a';
      return v > .85 ? '#354856' : '#243746';
    }, F_STEEL, { rot: [.28, 0, .22] });
    k.rod([.36, .74, .26], [.42, .92, .32], .11, .11, '#d85428', 10, F_PAINT);
    k.tube([[.42, .88, .32], [.62, .52, .48], [.66, -.10, .54]], .08, '#1a1126', 8, [.10, .52, .12]);
    return k.build();
  })();

  // 6. Sculpted Plastic Marine Debris Cluster (PET bottles + crinkled shopping bag + foil pouch + domed cup)
  const debrisGeo = (() => {
    const k = createMeshKit();
    // Bottle 1
    k.rod([-.95, .14, -.35], [-.15, .18, .25], .22, .20, '#62d4dc', 12, F_PET);
    k.rod([-.15, .18, .25], [.02, .19, .36], .11, .11, '#ee8034', 10, F_PAINT);
    // Bottle 2
    k.rod([.55, .14, .45], [1.18, .17, -.18], .20, .18, '#8be6ec', 12, F_PET);
    k.rod([1.18, .17, -.18], [1.32, .18, -.30], .10, .10, '#2a6c8e', 10, F_PAINT);
    // Crinkled blue/white shopping bag
    k.grid(16, 10, (u, v) => {
      const a = u * TAU, b = v * Math.PI * .5;
      const r = .68 * Math.pow(Math.sin(b), .45) + .06 * Math.sin(a * 6 + v * 5);
      return [.12 + Math.cos(a) * r, .06 + .16 * Math.cos(b), -.35 + Math.sin(a) * r * .78, Math.sin(a * 2) > .2 ? '#3d88ab' : '#e0f2f8', F_PET];
    }, { wrapU: true, flip: true });
    // Takeaway cup with bent blue straw
    k.lathe([[-.20, .18], [.22, .27]], 14, (u, v) => v > .3 && v < .7 ? '#fff2d0' : '#ef7b38', F_PET, { center: [-.45, .16, .65], rot: [.45, 0, .3] });
    k.tube([[-.45, .36, .68], [-.42, .62, .74], [-.25, .70, .78]], .028, '#1d6282', 7, F_PAINT);
    return k.build();
  })();

  // 7. 8-Ribbed Maritime Net Buoy (matching正篇 hazard-scene.js craft!)
  const buoyGeo = (() => {
    const k = createMeshKit();
    k.grid(20, 12, (u, v) => {
      const a = u * TAU, phi = (v - .5) * Math.PI;
      const groove = 1 - .10 * Math.exp(-Math.pow((v - .5) * 11, 2));
      const rib = 1 + .045 * Math.pow(Math.max(0, Math.cos(a * 8)), 3) * Math.cos(phi);
      const rx = Math.cos(phi) * groove * rib, y = .88 * Math.sin(phi);
      return [Math.cos(a) * rx, y, Math.sin(a) * rx, Math.abs(v - .5) < .16 ? '#fff2d0' : '#f07a3b', F_BUOY];
    }, { wrapU: true });
    k.rod([0, .78, 0], [0, .96, 0], .26, .22, '#21546b', 10, F_STEEL);
    k.ring([0, 1.06, 0], [0, 0, 1], .20, .20, .065, '#21546b', 12, 5, F_STEEL);
    return k.build();
  })();

  // 8. Heavy-Engineered Energy Boost Gate (armored turbine bases, riveted truss arch, vane fins & energy emitter nodes!)
  const boostArchGeo = (() => {
    const k = createMeshKit();
    for (const s of [-1, 1]) {
      // Stepped armored pylon pedestal + side bumper bolts
      k.bevelBox([s * 2.52, .18, 0], [1.18, .36, 1.62], .08, '#172c3c', F_STEEL);
      k.bevelBox([s * 2.52, .52, 0], [.86, .34, 1.24], .06, '#264256', F_STEEL);
      k.bevelBox([s * 2.52, .72, 0], [.58, .10, .88], .02, '#40dcff', F_GLOW);
      // Twin slanted industrial steel truss legs + horizontal tie struts
      k.rod([s * 2.66, .58, -.36], [s * 2.18, 3.35, -.18], .14, .11, '#cddce4', 8, F_STEEL);
      k.rod([s * 2.32, .58, .36], [s * 1.98, 3.35, .18], .14, .11, '#a8bcc8', 8, F_STEEL);
      for (let lv = 1; lv <= 3; lv++) {
        const y = .75 + lv * .75;
        const x0 = s * (2.66 - lv * .13), x1 = s * (2.32 - lv * .09);
        k.beam([x0, y, -.32], [x1, y, .32], .08, .08, '#e89632', F_STEEL);
        // Side aero turbine deflector vane fin!
        k.bevelBox([x0 + s * .24, y, 0], [.36, .16, .64], .03, '#1e394c', F_STEEL, [0, 0, s * .28]);
      }
      // Emitter capacitor housing + core lens
      k.bevelBox([s * 2.12, 1.95, -.10], [.18, 2.05, .36], .03, '#3cd8ff', F_GLOW);
      k.ring([s * 2.08, 3.45, 0], [0, 0, 1], .30, .30, .06, '#1a3242', 12, 5, F_STEEL);
      k.ball([s * 2.08, 3.45, 0], .22, '#9ef8ff', F_GLOW, 10, 6);
    }
    // Riveted structural upper arch girder flanking dual slim glowing energy rails
    const pts = Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * Math.PI;
      return [Math.cos(a) * 2.08, 2.75 + Math.sin(a) * 1.62, 0];
    });
    k.tube(pts.map(p => [p[0], p[1] + .18, -.18]), .10, '#243c4e', 6, F_STEEL);
    k.tube(pts.map(p => [p[0], p[1] + .18, .18]), .10, '#243c4e', 6, F_STEEL);
    for (let i = 1; i < 16; i += 2) {
      const p = pts[i];
      k.beam([p[0], p[1] + .18, -.20], [p[0], p[1] + .18, .20], .08, .08, '#f0a238', F_STEEL);
    }
    k.tube(pts, .09, '#5ef0ff', 8, F_GLOW);
    k.tube(pts.map(p => [p[0], p[1] + .34, p[2]]), .048, '#ffe578', 6, F_GLOW);
    return k.build();
  })();

  // Animated holographic boost chevron arrow inside every Boost Gate!
  const boostChevronGeo = (() => {
    const k = createMeshKit();
    k.rod([-1.15, 0, -.55], [0, 0, .55], .12, .12, '#7ef6ff', 6, F_GLOW);
    k.rod([1.15, 0, -.55], [0, 0, .55], .12, .12, '#7ef6ff', 6, F_GLOW);
    k.rod([-.72, 0, -.55], [0, 0, .18], .07, .07, '#ffe678', 6, F_GLOW);
    k.rod([.72, 0, -.55], [0, 0, .18], .07, .07, '#ffe678', 6, F_GLOW);
    return k.build();
  })();

  // 9. Grand Checkpoint / Boss Aurora Gate Arch (heavy steel truss pylons + fluttering polar flags + dual luminous crown!)
  const makeGateArch = (span, colHex) => {
    const k = createMeshKit();
    const half = span * .5;
    for (const s of [-1, 1]) {
      k.bevelBox([s * half, .48, 0], [2.1, .96, 2.4], .14, '#1b3546', F_STEEL);
      k.rod([s * (half - .25), .85, -.45], [s * (half - .65), 6.8, -.28], .26, .18, '#e8f4f8', 10, F_STEEL);
      k.rod([s * (half + .25), .85, .45], [s * (half - .15), 6.8, .28], .26, .18, '#d4e6f0', 10, F_STEEL);
      for (let lv = 1; lv <= 4; lv++) {
        const y = .9 + lv * 1.3;
        k.rod([s * (half - .25 - lv * .08), y, -.4], [s * (half + .25 - lv * .08), y, .4], .07, .07, '#f29c32', 6, F_STEEL);
      }
      k.bevelBox([s * (half - .45), 3.7, -.42], [.30, 5.0, .20], .04, colHex, F_GLOW);
      k.ball([s * (half - .42), 7.15, 0], .48, colHex, F_GLOW, 12, 8);
      // Fluttering polar expedition banner pennant atop each pylon!
      k.rod([s * (half - .42), 7.4, 0], [s * (half - .42), 9.6, 0], .07, .05, '#dceaf2', 6, F_STEEL);
      k.grid(4, 3, (u, v) => [s * (half - .42) - s * u * 1.9, 8.6 + (v - .5) * .95 * (1 - u * .6), Math.sin(u * 5) * .22, '#f26a26', F_PAINT], { flip: s > 0 });
    }
    const pts = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI;
      return [Math.cos(a) * (half - .42), 5.8 + Math.sin(a) * 3.6, 0];
    });
    k.tube(pts, .28, colHex, 10, F_GLOW);
    k.tube(pts.map(p => [p[0], p[1] + .58, p[2]]), .12, '#ffffff', 8, F_GLOW);
    return k.build();
  };

  // 9b. 3D Floating Emerald Medical Cross Beacon for Trapped Companion Rescues!
  const rescueCrossGeo = (() => {
    const k = createMeshKit();
    k.bevelBox([0, 0, 0], [1.18, .36, .28], .05, '#5effc8', F_GLOW);
    k.bevelBox([0, 0, 0], [.36, 1.18, .28], .05, '#5effc8', F_GLOW);
    k.ring([0, 0, 0], [0, 0, 1], .92, .92, .06, '#ffffff', 18, 5, F_GLOW);
    return k.build();
  })();

  // 10. Sculpted Ice-Shard Bolt Projectile (faceted crystal spear with glowing core!)
  const shardGeo = (() => {
    const k = createMeshKit();
    k.rod([0, 0, -.95], [0, 0, .15], .04, .26, '#58e4ff', 6, F_GLOW);
    k.rod([0, 0, .15], [0, 0, 1.05], .26, .02, '#eefcff', 6, F_GLOW);
    return k.build();
  })();

  // 11. Sculpted Woven Net Disc Mesh (real criss-cross cords matching hazard-scene.js!)
  const netMeshGeo = (() => {
    const segs = [], tris = [], cols = [];
    const light = new THREE.Color('#ffe8ab'), dark = new THREE.Color('#e29e56');
    for (const side of [-1, 1]) for (let i = -6; i <= 6; i++) {
      const a = i / 7, b = Math.sqrt(Math.max(0, 1 - a * a));
      let first = true;
      for (let j = -6; j <= 6; j++) {
        const v = (j / 6) * b;
        const base = segs.length / 3;
        for (const u of [a - .007, a + .007]) {
          const wx = (u + side * v) * .7071, wz = (v - side * u) * .7071;
          segs.push(wx, .05 + .08 * (a * a + v * v), wz);
          const c = u < a ? light : dark;
          cols.push(c.r, c.g, c.b);
        }
        if (!first) tris.push(base - 2, base - 1, base, base, base - 1, base + 1);
        first = false;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(tris);
    return g;
  })();

  return {
    fishGeo, krillGeo, crateGeo, iceSpireGeo, barrelGeo, debrisGeo, buoyGeo,
    boostArchGeo, boostChevronGeo, rescueCrossGeo, shardGeo, netMeshGeo,
    cpArchGeo: makeGateArch(17.5, '#5cf4dc'),
    bossGateGeo: makeGateArch(21.0, '#ffbd45'),
  };
}

// --- Main 3v3 Cinema-Grade Third-Person Scene Factory ---
export function createRaceScene(shared, sim, { quality = 'ultra' } = {}) {
  const { renderer, postFX, polarEnv, penguins, canvas } = shared;
  const prevDpr = renderer?.getPixelRatio ? renderer.getPixelRatio() : 1;
  const prevShadowAuto = renderer?.shadowMap ? renderer.shadowMap.autoUpdate : true;
  const normQual = q => (q === 'low' || q === 'medium' || q === 'high' || q === 'ultra' ? q : 'ultra');
  let activeQuality = normQual(quality);
  let frameSeq = 0;
  let smoothFrameMs = 16.7;
  let slowStreak = 0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#6dbce0');
  scene.fog = new THREE.FogExp2('#7ec6e6', .0058);

  // Flagship 3-point polar cinema lighting + crisp 2048 soft shadows + 4 dynamic combat point lights!
  const hemi = new THREE.HemisphereLight('#ecf9ff', '#28566d', 1.20);
  const sun = new THREE.DirectionalLight('#fff2d6', 3.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -32; sun.shadow.camera.right = 32;
  sun.shadow.camera.top = 38; sun.shadow.camera.bottom = -18;
  sun.shadow.camera.near = 8; sun.shadow.camera.far = 112;
  sun.shadow.bias = -.00045;
  sun.shadow.normalBias = .04;
  const rim = new THREE.DirectionalLight('#7ccaff', .58);
  scene.add(hemi, sun, sun.target, rim, rim.target);

  const dynLights = Array.from({ length: 4 }, () => {
    const pl = new THREE.PointLight('#ffffff', 0, 28, 1.8);
    pl.userData = { life: 0, maxLife: .4, peak: 8 };
    scene.add(pl);
    return pl;
  });
  let dynLightCursor = 0;
  const spawnDynLight = (x, y, z, colorHex, peak = 10, life = .42) => {
    if (activeQuality === 'low') return;
    const pl = dynLights[dynLightCursor++ % dynLights.length];
    pl.position.set(x, y, z);
    pl.color.set(colorHex);
    pl.intensity = peak;
    pl.userData = { life, maxLife: life, peak };
  };

  const camera = new THREE.PerspectiveCamera(58, Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight), .25, 240);
  const map = sim.map;
  const style = map.landmarkStyle || 'rift';
  const biomeIdx = style === 'coral' ? 1 : (style === 'kelp' ? 2 : (style === 'abyss' ? 3 : (style === 'scrap_port' ? 4 : (style === 'stormy_cape' ? 5 : 0))));
  const isGlobal = biomeIdx > 0;
  const activeLayers = biomeIdx === 1 ? CORAL_LAYERS : (biomeIdx === 2 ? KELP_LAYERS : (biomeIdx === 3 ? ABYSS_LAYERS : (biomeIdx === 4 ? SCRAP_LAYERS : (biomeIdx === 5 ? STORM_LAYERS : GLACIER_LAYERS))));
  const shadeHex = biomeIdx === 1 ? '#1a5a68' : (biomeIdx === 2 ? '#122e24' : (biomeIdx === 3 ? '#070a14' : (biomeIdx === 4 ? '#34161e' : (biomeIdx === 5 ? '#0b1826' : '#105483'))));

  // Dedicated 6-Biome HDR PMREM Environment Reflection Baking!
  const envKind = biomeIdx === 1 ? 'coral' : (biomeIdx === 2 ? 'kelp' : (biomeIdx === 3 ? 'abyss' : (biomeIdx === 4 ? 'scrap_port' : (biomeIdx === 5 ? 'stormy_cape' : 'polar'))));
  let ownedEnv = null;
  if (renderer) {
    if (isGlobal) {
      ownedEnv = createPolarEnvironment(renderer, envKind);
      scene.environment = ownedEnv.texture;
    } else if (polarEnv) {
      scene.environment = polarEnv.texture;
    }
    scene.environmentIntensity = isGlobal ? (biomeIdx === 3 ? .58 : (biomeIdx === 2 ? .62 : (biomeIdx === 4 ? .78 : (biomeIdx === 5 ? .85 : .74)))) : .68;
  }
  const detailTex = createProceduralDetailMaps(512);

  const sky = isGlobal ? () => {} : createSky(scene);
  const range = isGlobal ? () => {} : createRange(scene);
  const flock = isGlobal ? () => {} : createFlock(scene);

  // Full Flagship Polar Materials + Non-Polar Biome Physical Shaders!
  const seaTex = makeCanvasTex(paintSwells, 256, 1, 1);
  const snowTex = makeCanvasTex(paintSnowBump, 512, 1, 1);
  const oilTex = makeCanvasTex(paintOilTex, 256, 1, 1);
  const waterInitCol = biomeIdx === 1 ? '#047b96' : (biomeIdx === 2 ? '#0b3e32' : (biomeIdx === 3 ? '#030a16' : (biomeIdx === 4 ? '#5c2424' : (biomeIdx === 5 ? '#0c3a4c' : '#117aa6'))));
  // Real-time half-res Planar Water Reflection RenderTarget (active on Ultra!)
  const reflRT = new THREE.WebGLRenderTarget(640, 360, {
    type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
  });
  const reflCam = new THREE.PerspectiveCamera(58, 16 / 9, .25, 240);
  const reflMatrix = new THREE.Matrix4();
  const seaUni = {
    uSeaTime: { value: 0 }, uSeaBiome: { value: biomeIdx }, uLightning: { value: 0 },
    uWaveAmp: { value: biomeIdx === 5 ? 1.15 : (biomeIdx === 4 ? .44 : (biomeIdx === 1 ? .32 : (biomeIdx === 2 ? .38 : (biomeIdx === 3 ? .28 : 0)))) },
    uLaneX: { value: 0 }, uHalfW: { value: 11.2 },
    tRefl: { value: reflRT.texture }, uReflMatrix: { value: reflMatrix }, uReflMix: { value: 0 },
  };
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: waterInitCol, map: isGlobal ? null : seaTex,
    roughness: biomeIdx === 3 ? .36 : (biomeIdx === 2 || biomeIdx === 4 ? .24 : (biomeIdx === 5 ? .18 : .20)),
    metalness: biomeIdx === 3 ? .18 : (biomeIdx === 4 ? .16 : .06),
    clearcoat: biomeIdx === 3 ? .38 : .72,
    clearcoatRoughness: biomeIdx === 3 ? .28 : .16,
    envMapIntensity: isGlobal ? (biomeIdx === 3 ? .52 : (biomeIdx === 4 ? .82 : (biomeIdx === 5 ? .88 : .74))) : 1.0,
  });
  if (isGlobal) {
    // True Gerstner 3D Ocean Waves + Dynamic Swells + Real-Time Planar Mirror Reflection!
    waterMat.customProgramCacheKey = () => `race-sea-global-v5-b${biomeIdx}`;
    waterMat.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, seaUni);
      shader.vertexShader = 'uniform float uSeaTime, uWaveAmp, uLaneX, uHalfW; uniform mat4 uReflMatrix; varying vec3 vSeaWPos; varying vec4 vReflClip;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 _wb = modelMatrix * vec4(transformed, 1.0);
         float _edgeMask = smoothstep(uHalfW - 0.8, uHalfW + 5.8, abs(_wb.x - uLaneX));
         float _t = uSeaTime;
         float _g1 = sin(_wb.x * 0.21 + _wb.z * 0.14 - _t * 1.65);
         float _g2 = sin(_wb.x * -0.33 + _wb.z * 0.42 + _t * 1.38);
         float _g3 = cos(_wb.x * 0.62 - _wb.z * 0.35 - _t * 2.15);
         float _disp = (_g1 * 0.48 + _g2 * 0.34 + _g3 * 0.18) * uWaveAmp * (0.08 + 0.92 * _edgeMask);
         transformed.z += _disp;
         vSeaWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vReflClip = uReflMatrix * vec4(vSeaWPos.x, _wb.y, vSeaWPos.z, 1.0);`
      );
      shader.fragmentShader = 'uniform float uSeaTime, uSeaBiome, uLightning, uReflMix; uniform sampler2D tRefl; varying vec3 vSeaWPos; varying vec4 vReflClip;\n' + shader.fragmentShader
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          vec2 wp = vSeaWPos.xz;
          float t = uSeaTime;
          vec2 warp = vec2(sin(wp.y * 0.13 + t * 0.42), cos(wp.x * 0.11 - t * 0.36)) * 1.35;
          vec2 q = wp + warp;
          float w1 = sin(q.x * 0.24 + q.y * 0.17 - t * 1.45);
          float w2 = sin(q.x * -0.37 + q.y * 0.49 + t * 1.25);
          float w3 = sin(q.x * 0.83 - q.y * 0.41 - t * 1.95);
          float w4 = cos(q.x * 0.61 + q.y * 1.31 + t * 2.35);
          float crest = clamp(0.5 + 0.5 * (w1 * 0.38 + w2 * 0.28 + w3 * 0.20 + w4 * 0.14), 0.0, 1.0);
          float foam = smoothstep(0.79, 0.96, crest);
          if (uSeaBiome < 1.5) {
            vec3 trough = vec3(0.015, 0.24, 0.36);
            vec3 mid = vec3(0.03, 0.54, 0.66);
            diffuseColor.rgb = mix(trough, mid, smoothstep(0.15, 0.85, crest));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.96, 0.96), foam * 0.38);
          } else if (uSeaBiome < 2.5) {
            vec3 trough = vec3(0.015, 0.14, 0.12);
            vec3 mid = vec3(0.05, 0.32, 0.24);
            diffuseColor.rgb = mix(trough, mid, smoothstep(0.18, 0.82, crest));
            diffuseColor.rgb += vec3(0.20, 0.16, 0.04) * foam * 0.42;
          } else if (uSeaBiome < 3.5) {
            vec3 trough = vec3(0.008, 0.022, 0.052);
            vec3 mid = vec3(0.020, 0.062, 0.118);
            diffuseColor.rgb = mix(trough, mid, smoothstep(0.22, 0.86, crest));
            diffuseColor.rgb += vec3(0.03, 0.15, 0.22) * foam * 0.42;
          } else if (uSeaBiome < 4.5) {
            vec3 trough = vec3(0.14, 0.032, 0.052);
            vec3 mid = vec3(0.36, 0.11, 0.09);
            diffuseColor.rgb = mix(trough, mid, smoothstep(0.16, 0.84, crest));
            diffuseColor.rgb += vec3(0.46, 0.26, 0.08) * foam * 0.55;
          } else {
            vec3 trough = vec3(0.012, 0.068, 0.105);
            vec3 mid = vec3(0.036, 0.165, 0.215);
            diffuseColor.rgb = mix(trough, mid, smoothstep(0.18, 0.82, crest));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.94, 0.95), foam * 0.52);
            diffuseColor.rgb += vec3(0.28, 0.48, 0.65) * uLightning * (0.28 + 0.55 * crest);
          }
        `)
        .replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          float _waveDx = cos(vSeaWPos.x * 0.28 + vSeaWPos.z * 0.21 - uSeaTime * 1.6) * 0.08
                        + cos(vSeaWPos.x * -0.43 + vSeaWPos.z * 0.36 + uSeaTime * 1.35) * -0.07
                        + cos(vSeaWPos.x * 0.91 - vSeaWPos.z * 0.72 - uSeaTime * 2.1) * 0.06;
          float _waveDz = cos(vSeaWPos.x * 0.28 + vSeaWPos.z * 0.21 - uSeaTime * 1.6) * 0.06
                        + cos(vSeaWPos.x * -0.43 + vSeaWPos.z * 0.36 + uSeaTime * 1.35) * 0.06
                        + cos(vSeaWPos.x * 0.91 - vSeaWPos.z * 0.72 - uSeaTime * 2.1) * -0.05;
          vec3 _waveN = normalize((viewMatrix * vec4(_waveDx, 0.0, _waveDz, 0.0)).xyz * 1.45);
          normal = normalize(normal + _waveN * (uSeaBiome > 2.5 ? 0.40 : 0.52));
        `)
        .replace('#include <opaque_fragment>', `
          if (uReflMix > 0.01) {
            vec2 ruv = vReflClip.xy / max(vReflClip.w, 0.0001) * 0.5 + 0.5;
            ruv += vec2(_waveDx, _waveDz) * 0.52;
            ruv = clamp(ruv, vec2(0.004), vec2(0.996));
            vec3 rCol = texture2D(tRefl, ruv).rgb;
            float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.8);
            float rWt = clamp((0.18 + 0.68 * fres) * uReflMix, 0.0, 0.68);
            outgoingLight = mix(outgoingLight, rCol * 1.06, rWt);
          }
          #include <opaque_fragment>
        `);
    };
  }
  const snowMat = new THREE.MeshStandardMaterial({ color: biomeIdx === 1 ? '#e8dcc0' : (biomeIdx === 2 ? '#5a3a20' : (biomeIdx === 3 ? '#141e2e' : '#f2f9fc')), map: snowTex, bumpMap: snowTex, bumpScale: .062, roughness: biomeIdx === 3 ? .42 : .80 });
  const oilMat = new THREE.MeshBasicMaterial({ color: '#ffffff', map: oilTex, transparent: true, opacity: .92, depthWrite: false });
  const oilMatDummy = oilMat.clone();
  // Only polar maps run polar oceanLight white-glare swell animation!
  const seaClock = isGlobal ? { value: 0, weather: { value: 0 }, oilView: { value: 1 } } : oceanLight(waterMat, oilMat, oilMatDummy, snowMat);
  if (isGlobal && polarEnv) {
    scene.environmentIntensity = biomeIdx === 3 ? .16 : (biomeIdx === 2 ? .24 : .38);
  }

  const glacierMat = isGlobal
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: biomeIdx === 3 ? .52 : .72, metalness: biomeIdx === 3 ? .28 : .04, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ vertexColors: true, map: seaTex, roughness: .32, clearcoat: .55, clearcoatRoughness: .22, side: THREE.DoubleSide, envMapIntensity: 1.18 });
  if (!isGlobal) glazeIce(glacierMat, seaClock);

  // 4-Biome Cinematic Racing Track Surface Shader!
  //   0 = Polar Blue-Ice & Snow Sastrugi + Aurora Reflections
  //   1 = Emerald Coral Reef Crystal Shallow Water + Dual-Layer Voronoi Sunlight Caustics + Warm Sand Shoulders
  //   2 = Golden Kelp Forest Weathered Timber Boardwalk Planks + Moss Edges + Wet Sheen
  //   3 = Abyssal Vent City Black-Titanium Mag-Rail Deck + Flowing Electric-Cyan/Magenta Chevrons!
  const trackUni = { uTrackTime: { value: 0 }, uTrackAurora: { value: 0 }, uTrackDawn: { value: 1 }, uBiome: { value: biomeIdx } };
  const raceTrackMat = new THREE.MeshPhysicalMaterial({
    color: biomeIdx === 1 ? '#8cd8dc' : (biomeIdx === 2 ? '#6e4926' : (biomeIdx === 3 ? '#101824' : (biomeIdx === 4 ? '#6e4238' : (biomeIdx === 5 ? '#1c2c38' : '#e8f7fc')))),
    map: biomeIdx >= 4 ? null : snowTex,
    bumpMap: biomeIdx >= 4 ? null : snowTex,
    bumpScale: biomeIdx === 2 ? .06 : (biomeIdx >= 4 ? 0 : .055),
    roughness: biomeIdx === 3 ? .28 : (biomeIdx === 2 ? .64 : (biomeIdx === 4 ? .76 : (biomeIdx === 5 ? .34 : .36))),
    metalness: biomeIdx === 3 ? .55 : (biomeIdx === 4 ? .28 : (biomeIdx === 5 ? .08 : .04)),
    clearcoat: biomeIdx === 2 ? .22 : (biomeIdx === 3 ? .48 : (biomeIdx === 4 ? .06 : (biomeIdx === 5 ? .36 : .68))),
    clearcoatRoughness: biomeIdx === 4 ? .86 : (biomeIdx === 5 ? .32 : .20),
    envMapIntensity: biomeIdx === 3 ? .28 : (biomeIdx === 2 ? .22 : (biomeIdx === 4 ? .20 : (biomeIdx === 5 ? .34 : (biomeIdx === 1 ? .42 : 1.25)))),
  });
  raceTrackMat.customProgramCacheKey = () => `race-track-cinema-v3-b${biomeIdx}`;
  raceTrackMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, trackUni);
    shader.vertexShader = 'varying vec3 vTrackWPos; varying float vTrackU;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vTrackWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vTrackU = uv.x;'
    );
    shader.fragmentShader = 'uniform float uTrackTime, uTrackAurora, uTrackDawn, uBiome; varying vec3 vTrackWPos; varying float vTrackU;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float absU = clamp(abs(vTrackU), 0.0, 1.0);
        if (uBiome < 0.5) {
          float centerIce = 1.0 - smoothstep(0.18, 0.72, absU);
          vec2 cp = vTrackWPos.xz * 0.24;
          float cr1 = abs(sin(cp.x * 2.7 + sin(cp.y * 1.9) * 1.6) + cos(cp.y * 2.3 - sin(cp.x * 1.5) * 1.4));
          float cr2 = abs(sin(cp.x * 5.8 - cp.y * 4.2 + sin(cp.y * 3.1)));
          float crack = (1.0 - smoothstep(0.0, 0.14, cr1)) * 0.75 + (1.0 - smoothstep(0.0, 0.08, cr2)) * 0.45;
          float rail = exp(-pow((absU - 0.36) * 18.0, 2.0));
          float shoulder = smoothstep(0.68, 0.96, absU);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.80, 0.95), centerIce * 0.36);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.48, 0.74), crack * centerIce * 0.48);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.96, 1.04), rail * 0.42);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.99, 1.02), shoulder * 0.65);
          diffuseColor.rgb += vec3(0.10, 0.055, 0.015) * uTrackDawn * (0.4 + 0.6 * shoulder);
          if (uTrackAurora > 0.02) {
            float aw = 0.5 + 0.5 * sin(vTrackWPos.z * 0.08 - uTrackTime * 1.4 + sin(vTrackWPos.x * 0.25) * 2.0);
            diffuseColor.rgb += mix(vec3(0.16, 0.92, 0.78), vec3(0.54, 0.38, 0.98), aw) * centerIce * uTrackAurora * 0.24 * (0.55 + 0.45 * crack);
          }
        } else if (uBiome < 1.5) {
          // BIOME 1: EMERALD CORAL REEF — Domain-warped organic water caustics (ZERO grid lines!) + pebble/shell sand shoulders!
          vec2 cp = vTrackWPos.xz * 0.24;
          vec2 warp = vec2(sin(cp.y * 1.35 + uTrackTime * 0.75) * 0.85, cos(cp.x * 1.28 - uTrackTime * 0.65) * 0.85);
          vec2 q1 = cp + warp * 0.65;
          vec2 q2 = mat2(0.80, -0.60, 0.60, 0.80) * cp * 1.45 - warp * 0.45 + vec2(uTrackTime * 0.38, -uTrackTime * 0.29);
          vec2 q3 = mat2(0.54, 0.84, -0.84, 0.54) * cp * 2.15 + vec2(-uTrackTime * 0.25, uTrackTime * 0.42);
          float cell1 = abs(sin(q1.x * 2.1 + cos(q1.y * 1.9)) + cos(q1.y * 2.0 - sin(q1.x * 1.7)));
          float cell2 = abs(sin(q2.x * 2.3 + sin(q2.y * 2.1)) + cos(q2.y * 1.9 + cos(q2.x * 1.6)));
          float cell3 = abs(sin(q3.x * 2.6 - cos(q3.y * 2.2)));
          float cWeb1 = pow(max(1.0 - smoothstep(0.0, 0.44, cell1), 0.0001), 2.8);
          float cWeb2 = pow(max(1.0 - smoothstep(0.0, 0.38, cell2), 0.0001), 3.0);
          float cWeb3 = pow(max(1.0 - smoothstep(0.0, 0.28, cell3), 0.0001), 3.4);
          float caustic = clamp(cWeb1 * 0.65 + cWeb2 * 0.55 + cWeb3 * 0.28, 0.0, 1.0);
          float sandMask = smoothstep(0.52, 0.88, absU + sin(vTrackWPos.z * 0.28) * 0.06);
          float foamLine = exp(-pow((absU - 0.60 + sin(vTrackWPos.z * 0.58 + uTrackTime * 2.1) * 0.045) * 20.0, 2.0));
          // Submerged warm pebble & shell speckles beneath crystal shallow turquoise water
          float pebble = 0.5 + 0.5 * sin(vTrackWPos.x * 9.3 + sin(vTrackWPos.z * 7.7) * 3.0);
          vec3 shallowTurq = mix(vec3(0.03, 0.36, 0.46), vec3(0.06, 0.50, 0.58), pebble * 0.35);
          shallowTurq += vec3(0.38, 0.48, 0.34) * caustic * 0.56;
          vec3 warmSand = vec3(0.76, 0.67, 0.50) * (0.90 + 0.10 * sin(vTrackWPos.x * 11.0 + sin(vTrackWPos.z * 8.5) * 2.2));
          diffuseColor.rgb = mix(shallowTurq, warmSand, sandMask);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.96, 0.95), foamLine * 0.58);
        } else if (uBiome < 2.5) {
          // BIOME 2: GOLDEN KELP FOREST — Staggered dark soaked walnut planks + wood knots + brass nail pairs + wet moss stains!
          float plankId = floor(vTrackWPos.z * 0.88);
          float plankFrac = fract(vTrackWPos.z * 0.88);
          float stagger = fract((vTrackWPos.x + fract(sin(plankId * 41.3) * 19.7) * 12.0) * 0.22);
          float crossJoint = 1.0 - smoothstep(0.0, 0.025, stagger) * smoothstep(0.0, 0.025, 1.0 - stagger);
          float gap = max(1.0 - smoothstep(0.0, 0.095, plankFrac) * smoothstep(0.0, 0.095, 1.0 - plankFrac), crossJoint * 0.85);
          float knot = exp(-pow(length(vec2(sin(vTrackWPos.x * 1.4 + plankId * 2.3) * 2.2, (plankFrac - 0.5) * 5.0)), 2.0) * 3.0);
          float grain = 0.82 + 0.18 * sin(vTrackWPos.x * 18.0 + sin(plankId * 3.1) * 4.5 + knot * 5.0);
          float var = 0.78 + 0.30 * fract(sin(plankId * 12.9898) * 43758.5453);
          vec3 woodCol = mix(vec3(0.15, 0.085, 0.04), vec3(0.32, 0.185, 0.088), var * grain) * (1.0 - knot * 0.36);
          float damp = smoothstep(0.25, 0.88, sin(vTrackWPos.z * 0.14 + sin(vTrackWPos.x * 0.35) * 2.0));
          woodCol *= mix(1.0, 0.72, damp * 0.55);
          float moss = smoothstep(0.58, 0.94, absU) * (0.58 + 0.42 * sin(vTrackWPos.z * 0.75 + vTrackWPos.x * 2.2));
          float nailX = min(abs(absU - 0.74), abs(absU - 0.82));
          float nailY = min(abs(plankFrac - 0.25), abs(plankFrac - 0.75));
          float rivet = smoothstep(0.06, 0.015, length(vec2(nailX * 6.0, nailY * 2.4)));
          diffuseColor.rgb = mix(woodCol, vec3(0.03, 0.02, 0.012), gap * 0.95);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.25, 0.13), moss * 0.88);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.58, 0.44, 0.24), rivet * 0.78);
        } else if (uBiome < 3.5) {
          // BIOME 3: ABYSSAL VENT CITY — Staggered riveted obsidian armor decking + subtle scuff wear + neon conduit!
          vec2 gp = vec2(vTrackWPos.x * 0.30, vTrackWPos.z * 0.38);
          float rowOff = fract(sin(floor(gp.y) * 19.3) * 43.7) * 0.5;
          gp.x += rowOff;
          float seamX = smoothstep(0.962, 0.995, abs(sin(gp.x * 3.14159)));
          float seamY = smoothstep(0.962, 0.995, abs(sin(gp.y * 3.14159)));
          float gridLine = clamp(seamX + seamY, 0.0, 1.0);
          float centerSlot = 1.0 - smoothstep(0.03, 0.075, absU);
          float edgeCyan = smoothstep(0.84, 0.915, absU) * (1.0 - smoothstep(0.935, 0.985, absU));
          float edgePink = smoothstep(0.935, 0.985, absU);
          float chev = smoothstep(0.86, 0.985, sin((vTrackWPos.z * 0.44 - uTrackTime * 5.2) + absU * 4.4)) * (1.0 - smoothstep(0.18, 0.40, absU));
          float plateVar = 0.86 + 0.18 * fract(sin(dot(floor(gp), vec2(12.9898, 78.233))) * 43758.5453);
          float scuff = 0.92 + 0.08 * sin(vTrackWPos.x * 13.0 + sin(vTrackWPos.z * 6.5) * 3.0);
          float plateRivet = smoothstep(0.13, 0.03, length(fract(gp * 2.0) - 0.5)) * smoothstep(0.75, 0.98, abs(sin(gp.x * 3.14159)) * abs(sin(gp.y * 3.14159)));
          vec3 deckCol = vec3(0.024, 0.042, 0.072) * plateVar * scuff + vec3(0.014, 0.034, 0.068) * gridLine;
          deckCol = mix(deckCol, vec3(0.18, 0.25, 0.32), plateRivet * 0.55);
          deckCol = mix(deckCol, vec3(0.01, 0.16, 0.24), centerSlot * 0.85);
          diffuseColor.rgb = deckCol;
          diffuseColor.rgb += vec3(0.14, 0.84, 1.0) * (edgeCyan * 0.82 + chev * 0.44 + centerSlot * 0.22);
          diffuseColor.rgb += vec3(0.95, 0.22, 0.68) * edgePink * 0.80;
        } else if (uBiome < 4.5) {
          // BIOME 4: CRIMSON TIDE SCRAP PORT — Matte weathered corrugated container plates + crisp seams + hazard stripes!
          float ribWave = sin(vTrackWPos.z * 11.5);
          float rib = 0.80 + 0.20 * ribWave;
          float rowId = floor(vTrackWPos.z * 0.20);
          float colId = floor((vTrackWPos.x + 12.0) * 0.25);
          float plateHash = fract(sin(rowId * 37.2 + colId * 17.9) * 43758.5453);
          float seamZ = 1.0 - smoothstep(0.0, 0.045, fract(vTrackWPos.z * 0.20)) * smoothstep(0.0, 0.045, 1.0 - fract(vTrackWPos.z * 0.20));
          float seamX = 1.0 - smoothstep(0.0, 0.04, fract((vTrackWPos.x + 12.0) * 0.25)) * smoothstep(0.0, 0.04, 1.0 - fract((vTrackWPos.x + 12.0) * 0.25));
          float seam = clamp(seamZ + seamX, 0.0, 1.0);
          float rust = smoothstep(0.25, 0.82, sin(vTrackWPos.x * 1.4 + rowId * 2.7) * cos(vTrackWPos.z * 0.52 + colId));
          vec3 baseP = mix(vec3(0.30, 0.16, 0.13), vec3(0.18, 0.24, 0.29), step(0.68, plateHash));
          baseP = mix(baseP, vec3(0.38, 0.26, 0.12), step(0.84, plateHash));
          vec3 steel = mix(baseP, vec3(0.42, 0.17, 0.10), rust * 0.58) * rib;
          float centerTrack = 1.0 - smoothstep(0.02, 0.06, abs(absU - 0.34));
          steel = mix(steel, vec3(0.55, 0.48, 0.38), centerTrack * 0.35);
          float haz = smoothstep(0.84, 0.96, absU);
          float stripe = step(0.0, sin((vTrackWPos.z * 1.85 + absU * 4.8)));
          vec3 warnCol = mix(vec3(0.07, 0.06, 0.05), vec3(0.86, 0.60, 0.10), stripe);
          diffuseColor.rgb = mix(steel, vec3(0.05, 0.03, 0.03), seam * 0.88);
          diffuseColor.rgb = mix(diffuseColor.rgb, warnCol, haz * 0.95);
        } else {
          // BIOME 5: STORMY CAPE — Wet dark basalt flagstones + rain ripples + churning white foam margins!
          vec2 bp = vTrackWPos.xz * 0.72;
          float cell = abs(sin(bp.x * 1.9 + sin(bp.y * 1.7) * 1.2) + cos(bp.y * 2.1 - sin(bp.x * 1.4) * 1.3));
          float fissure = 1.0 - smoothstep(0.0, 0.16, cell);
          float gr = 0.76 + 0.24 * sin(bp.x * 5.2 + cos(bp.y * 4.8) * 2.1);
          float puddle = smoothstep(0.48, 0.84, sin(vTrackWPos.x * 0.42 + vTrackWPos.z * 0.24) * cos(vTrackWPos.z * 0.19));
          float ripple = sin(length(fract(vTrackWPos.xz * 0.38) - 0.5) * 44.0 - uTrackTime * 11.0);
          vec3 basalt = mix(vec3(0.028, 0.044, 0.062), vec3(0.088, 0.122, 0.152), gr) * (1.0 - fissure * 0.55);
          basalt = mix(basalt, vec3(0.062, 0.175, 0.235) + vec3(0.08) * max(ripple, 0.0), puddle * 0.45);
          float foam = smoothstep(0.76, 0.94, absU + sin(vTrackWPos.z * 0.72 + uTrackTime * 2.8) * 0.055);
          diffuseColor.rgb = mix(basalt, vec3(0.72, 0.90, 0.92), foam * 0.72);
        }
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        if (uBiome > 3.5 && uBiome < 4.5) {
          float ribSlope = cos(vTrackWPos.z * 11.5) * 0.22;
          vec3 dN = (viewMatrix * vec4(0.0, 0.0, ribSlope * 0.65, 0.0)).xyz;
          normal = normalize(normal + dN);
        } else if (uBiome >= 4.5) {
          float nx = cos(vTrackWPos.x * 3.8 + sin(vTrackWPos.z * 2.9)) * 0.065 + cos(vTrackWPos.x * 11.0 + uTrackTime * 4.5) * 0.025;
          float nz = sin(vTrackWPos.z * 4.2 + cos(vTrackWPos.x * 3.1)) * 0.065 + sin(vTrackWPos.z * 10.5 - uTrackTime * 5.2) * 0.025;
          vec3 dN = (viewMatrix * vec4(nx, 0.0, nz, 0.0)).xyz;
          normal = normalize(normal + dN);
        }
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        if (uBiome < 0.5) {
          roughnessFactor = mix(0.84, 0.16, 1.0 - smoothstep(0.20, 0.76, clamp(abs(vTrackU), 0.0, 1.0)));
        } else if (uBiome < 1.5) {
          roughnessFactor = mix(0.14, 0.78, smoothstep(0.56, 0.88, clamp(abs(vTrackU), 0.0, 1.0)));
        } else if (uBiome < 2.5) {
          roughnessFactor = 0.52;
        } else if (uBiome < 3.5) {
          roughnessFactor = 0.22;
        } else if (uBiome < 4.5) {
          roughnessFactor = 0.62;
        } else {
          roughnessFactor = 0.36;
        }
      `)
      .replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        if (uBiome >= 2.5 && uBiome < 3.5) {
          float au = clamp(abs(vTrackU), 0.0, 1.0);
          float ec = smoothstep(0.85, 0.92, au) * (1.0 - smoothstep(0.94, 0.99, au));
          float ep = smoothstep(0.935, 0.985, au);
          float ch = smoothstep(0.86, 0.99, sin((vTrackWPos.z * 0.42 - uTrackTime * 5.0) + au * 4.2)) * (1.0 - smoothstep(0.20, 0.40, au));
          totalEmissiveRadiance += vec3(0.14, 0.85, 1.0) * (ec * 0.72 + ch * 0.40) + vec3(0.92, 0.20, 0.65) * ep * 0.78;
        }
      `);
  };

  // 4-Tier Physically Distinct Triplanar PBR Material Library!
  const kitMatteMat = createKitMaterial({ clearcoat: 0, clearcoatRoughness: .92, envMapIntensity: isGlobal ? .46 : .28, side: THREE.DoubleSide, key: 'race-matte-v4', microGrain: .048, bumpStrength: .24, cavityAO: .22, noiseFreq: 2.6, detailTex, detailScale: .19, detailStrength: .38 });
  const kitOrganicMat = createKitMaterial({ clearcoat: .16, clearcoatRoughness: .46, envMapIntensity: isGlobal ? .62 : .42, side: THREE.DoubleSide, key: 'race-organic-v4', microGrain: .034, bumpStrength: .16, cavityAO: .16, noiseFreq: 3.8, detailTex, detailScale: .24, detailStrength: .24 });
  const kitPropMat = createKitMaterial({ clearcoat: .52, clearcoatRoughness: .20, envMapIntensity: isGlobal ? .88 : 1.32, side: THREE.DoubleSide, key: 'race-props-v4', microGrain: .022, bumpStrength: .11, cavityAO: .14, noiseFreq: 4.2, detailTex, detailScale: .22, detailStrength: .30 });
  const icicleMat = createKitMaterial({ clearcoat: .95, clearcoatRoughness: .08, envMapIntensity: 1.55, key: 'race-icicle-v2', microGrain: .01 });

  const ownedGeos = [], ownedMats = [waterMat, snowMat, raceTrackMat, oilMat, oilMatDummy, glacierMat, kitMatteMat, kitOrganicMat, kitPropMat, icicleMat];
  const trackGeo = g => { ownedGeos.push(g); return g; };
  const trackMat = mt => { ownedMats.push(mt); return mt; };

  // Custom Cinematic Non-Polar Sky Dome (Coral, Kelp, Abyss, Crimson Sunset Scrap Port, Stormy Cape Lightning!)
  let customSkyDome = null, customSkyUni = null;
  if (isGlobal) {
    customSkyUni = {
      uTop: { value: new THREE.Color(biomeIdx === 1 ? '#1472c2' : (biomeIdx === 2 ? '#0c3e3c' : (biomeIdx === 3 ? '#030814' : (biomeIdx === 4 ? '#361b3e' : '#0f1e30')))) },
      uMid: { value: new THREE.Color(biomeIdx === 1 ? '#58c8ea' : (biomeIdx === 2 ? '#2c7250' : (biomeIdx === 3 ? '#0a2440' : (biomeIdx === 4 ? '#b8423a' : '#203c52')))) },
      uBot: { value: new THREE.Color(biomeIdx === 1 ? '#ffe4b4' : (biomeIdx === 2 ? '#f6cc68' : (biomeIdx === 3 ? '#262436' : (biomeIdx === 4 ? '#ff9848' : '#365868')))) },
      uSunCol: { value: new THREE.Color(biomeIdx === 1 ? '#fff4d2' : (biomeIdx === 2 ? '#ffdd7a' : (biomeIdx === 3 ? '#4cf0ff' : (biomeIdx === 4 ? '#ffd074' : '#c8f0ff')))) },
      uTime: { value: 0 },
      uBiome: { value: biomeIdx },
      uLightning: { value: 0 },
    };
    const skyDomeMat = trackMat(new THREE.ShaderMaterial({
      uniforms: customSkyUni,
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot, uSunCol; uniform float uTime, uBiome, uLightning; varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uBot, uMid, smoothstep(0.0, 0.34, h));
          col = mix(col, uTop, smoothstep(0.28, 0.88, h));
          vec3 sunDir = normalize(vec3(uBiome > 3.5 && uBiome < 4.5 ? 0.14 : -0.32, uBiome > 2.5 && uBiome < 3.5 ? 0.42 : (uBiome > 3.5 && uBiome < 4.5 ? 0.15 : 0.24), 0.90));
          float sd = max(dot(normalize(vDir), sunDir), 0.0);
          if (uBiome < 2.5) {
            float disc = smoothstep(0.993, 0.9985, sd);
            float halo = pow(max(sd, 0.0001), 7.0) * (uBiome > 1.5 ? 0.36 : 0.48);
            col += uSunCol * (disc * 1.15 + halo);
          } else if (uBiome < 3.5) {
            col += vec3(0.06, 0.26, 0.42) * pow(max(h, 0.0001), 1.6) * 0.52;
          } else if (uBiome < 4.5) {
            // Crimson Sunset glowing horizon disc & blazing amber clouds!
            float disc = smoothstep(0.986, 0.997, sd);
            float halo = pow(max(sd, 0.0001), 6.2) * 0.38;
            col += uSunCol * (disc * 0.78 + halo);
            float cl = sin(vDir.x * 11.0 + uTime * 0.03) * cos(vDir.z * 8.0 - uTime * 0.02);
            col = mix(col, vec3(1.0, 0.52, 0.24), smoothstep(0.25, 0.95, cl) * 0.38 * smoothstep(0.04, 0.18, h) * (1.0 - smoothstep(0.45, 0.85, h)));
          } else {
            // Stormy Cape brooding stormcloud deck + jagged thin lightning forks (ONLY flashing on peak storm pulse!)
            float cl = sin(vDir.x * 7.5 + uTime * 0.15) * cos(vDir.z * 6.5 - uTime * 0.11) + sin(vDir.x * 16.0 - vDir.z * 12.0) * 0.45;
            col = mix(col, vec3(0.05, 0.10, 0.17), smoothstep(0.10, 0.92, cl) * 0.68 * smoothstep(0.03, 0.36, h));
            float jag1 = sin(vDir.y * 19.0 + floor(uTime * 5.0)) * 0.042 + sin(vDir.y * 57.0) * 0.018 + cos(vDir.y * 113.0) * 0.008;
            float jag2 = cos(vDir.y * 23.0 + floor(uTime * 4.0)) * 0.046 + sin(vDir.y * 63.0) * 0.016 + sin(vDir.y * 121.0) * 0.007;
            float bolt = exp(-pow(abs(vDir.x - 0.16 - jag1) * 165.0, 2.0)) * step(0.35, vDir.z) * smoothstep(0.08, 0.25, h);
            float haloB = exp(-pow(abs(vDir.x - 0.16 - jag1) * 28.0, 2.0)) * step(0.35, vDir.z) * 0.25;
            float bolt2 = exp(-pow(abs(vDir.x + 0.30 - jag2) * 185.0, 2.0)) * step(0.35, vDir.z) * smoothstep(0.12, 0.32, h);
            float sheet = max(uLightning, 0.0);
            col += vec3(0.56, 0.84, 1.0) * sheet * (0.14 + (bolt + haloB + bolt2 * 0.7) * 1.9);
          }
          if (uBiome < 1.5 && h > 0.06 && h < 0.65) {
            float cl = sin(vDir.x * 9.0 + uTime * 0.04) * cos(vDir.z * 7.0 - uTime * 0.03) + sin(vDir.x * 19.0 + vDir.z * 11.0) * 0.4;
            col = mix(col, vec3(1.0, 0.96, 0.90), smoothstep(0.35, 1.05, cl) * 0.34 * smoothstep(0.06, 0.20, h));
          } else if (uBiome > 2.5 && uBiome < 3.5 && h > 0.1) {
            float shaft = pow(max(sin(atan(vDir.x, vDir.z) * 5.0 + uTime * 0.12), 0.0001), 4.0) * smoothstep(0.1, 0.7, h);
            col += vec3(0.06, 0.32, 0.48) * shaft * 0.42;
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
    customSkyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(210, 32, 20)), skyDomeMat);
    scene.add(customSkyDome);
  }

  const waterPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(200, 220, isGlobal ? 80 : 12, isGlobal ? 88 : 12)), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = WATER_LEVEL;
  waterPlane.receiveShadow = true;
  scene.add(waterPlane);

  const props = buildPropLibrary();
  for (const g of Object.values(props)) trackGeo(g);

  // --- 1. Sculpted 1800m Polar Snow Track + 11-Layer Glazed Glacier Canyon Banks + Offshore Icebergs ---
  function buildSnowTrackRibbon(z0, z1, step = 4) {
    const rows = Math.ceil((z1 - z0) / step), cols = 12;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= rows; i++) {
      const z = lerp(z0, z1, i / rows);
      const lane = map.laneAt(z);
      for (let j = 0; j <= cols; j++) {
        const s = (j / cols) * 2 - 1;
        const x = lane.x + s * (lane.halfWidth + .15);
        const drop = Math.abs(s) > .94 ? -.18 : 0;
        pos.push(x, .29 + drop, z);
        uvs.push(s, z * .12);
        if (i < rows && j < cols) {
          const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
          idx.push(a, c, d, a, d, b);
        }
      }
    }
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, raceTrackMat); m.receiveShadow = true; scene.add(m);
  }
  // Build snow/ice track ribbons automatically for every ice segment of the active map!
  for (const seg of map.segments) {
    if (seg.baseTerrain === 'ice') {
      buildSnowTrackRibbon(seg.id === 0 ? -18 : seg.startZ - 2, seg.endZ + 2, 4);
    }
  }

  // Real 11-layer Antarctic Glacier Cliff Banks split into Z-culled 150m chunks (scales to tutorial 240m or full 1800m!)
  const bossStart = map.bossStart || BOSS_ARENA_START;
  const bankGroup = new THREE.Group(); scene.add(bankGroup);
  const bankChunks = [];
  const zCullStatic = [];
  const addZStatic = (obj, z, range = 175) => { scene.add(obj); zCullStatic.push({ obj, z, range }); };
  const chunkLen = 150;
  for (let z0 = -20; z0 < bossStart; z0 += chunkLen) {
    const z1 = Math.min(bossStart + 5, z0 + chunkLen);
    const chunkGrp = new THREE.Group();
    bankGroup.add(chunkGrp);
    bankChunks.push({ zMid: (z0 + z1) * .5, grp: chunkGrp });
    const segN = Math.ceil((z1 - z0) * 1.15);
    for (const side of [-1, 1]) {
      const openTankerBay = !isGlobal && side < 0 && z0 >= 860 && z0 <= 1220;
      buildCliffsStrip(chunkGrp, glacierMat, segN, (f, j, emit) => {
        const z = lerp(z0, z1, f);
        const lane = map.laneAt(z), edge = lane.x + side * lane.halfWidth;
        const q = z + 10 * side;
        const wave = Math.sin(q * .26 + Math.cos(q * .15)), fold = Math.sin(q * .88) + .25 * Math.sin(q * 3.8);
        const gap = openTankerBay ? THREE.MathUtils.smoothstep(z, 870, 930) * (1 - THREE.MathUtils.smoothstep(z, 1180, 1240)) : 0;
        const blend = 1 - gap;
        if (biomeIdx === 4) {
          // 废港硬折角阶梯式工业混凝土防波堤墙（彻底告别平滑波形雪堤！）
          let id = 0;
          const stepH = 1.05 + (Math.floor(z / 24) % 2) * .16;
          emit(id++, edge + side * .02, -.45, z, '#3a3430', 0, .82);
          for (let li = 1; li <= 9; li++) {
            const v = li / 9;
            emit(id++, edge + side * (.05 + v * .18), -.20 + v * stepH, z, li < 3 ? '#524942' : (li < 8 ? '#685e56' : '#80766c'), 0, .88);
          }
          emit(id++, edge + side * 2.25, stepH, z, '#70665c', 0, .94);
          emit(id++, edge + side * 2.45, stepH + .35, z, '#5a5048', 0, .90);
          for (let li = 0; li <= 10; li++) {
            const v = li / 10;
            const terr = v < .45 ? 0 : (v < .52 ? 1.8 : (v < .88 ? 2.4 : 4.2));
            emit(id++, edge + side * (2.6 + v * 7.8), stepH + terr * .65 + Math.sin(Math.floor(z / 16) + side) * .28, z, li % 3 === 0 ? '#4e423a' : '#665246', 0, .86);
          }
          emit(id++, edge + side * 12.2, 2.2, z, '#5a3d32', 0, .88);
          emit(id++, edge + side * 19.5, 1.4, z, '#3d2824', 0, .84);
          emit(id++, edge + side * 28.0, -.8, z, '#241816', 0, .80);
          return;
        }
        if (biomeIdx === 5) {
          // 风暴好望角陡峭锯齿黑玄武岩断崖！
          const jag = Math.abs(Math.sin(Math.floor(z * .35) * 2.3 + side)) * 1.1;
          const hB = 4.6 + jag * 2.2;
          let id = 0;
          for (let li = 0; li <= 10; li++) {
            const v = li / 10;
            const stepR = .1 + v * .8 + (li > 6 ? .25 : 0);
            emit(id++, edge + side * stepR, -.4 + v * (1.2 + jag * .4), z, li < 3 ? '#3b7e86' : (li % 2 ? '#1a2632' : '#121b24'), .35, .86);
          }
          emit(id++, edge + side * 1.8, 1.35 + jag * .4, z, '#22303c', 0, .92);
          emit(id++, edge + side * 2.8, .9, z, '#18242e', 0, .88);
          for (let li = 0; li <= 10; li++) {
            const v = li / 10;
            const colStep = Math.floor(v * 4) * .45;
            emit(id++, edge + side * (3.1 + v * 7.2 + colStep), -.3 + v * hB + (li % 2 ? .32 : -.18), z, li > 8 ? '#304250' : (li % 2 ? '#1e2c38' : '#121b24'), .42, .88);
          }
          emit(id++, edge + side * 12.2, hB * .95, z, '#263644', 0, .90);
          emit(id++, edge + side * 19.5, hB * .55, z, '#1a2632', 0, .86);
          emit(id++, edge + side * 28.0, -.8, z, '#0f1820', 0, .82);
          return;
        }
        if (biomeIdx === 1) {
          // 翡翠珊瑚大礁：柔和细腻斜坡白沙滩海岸！
          let id = 0;
          const sWave = Math.sin(q * .14) * .45;
          for (let li = 0; li <= 10; li++) {
            const v = li / 10;
            emit(id++, edge + side * (.05 + v * 2.4), -.32 + Math.pow(v, .72) * (.85 + .18 * sWave), z, li < 3 ? '#7ad8d8' : (li < 6 ? '#dfd0b0' : '#f4ecd8'), 0, .96);
          }
          emit(id++, edge + side * 2.9, .78 + .15 * sWave, z, '#f6efde', 0, .98);
          emit(id++, edge + side * 4.2, .92 + .18 * sWave, z, '#ece1c6', 0, .96);
          for (let li = 0; li <= 10; li++) {
            const v = li / 10;
            emit(id++, edge + side * (4.6 + v * 9.0), .92 - Math.pow(v, 1.4) * 1.45 + .15 * Math.sin(q * .2 + v * 3), z, li < 5 ? '#f0e6cc' : (li < 8 ? '#c8ba98' : '#74c6c8'), 0, .92);
          }
          emit(id++, edge + side * 15.0, -.45, z, '#2c8a96', 0, .88);
          emit(id++, edge + side * 22.0, -.75, z, '#0e5a6e', 0, .84);
          emit(id++, edge + side * 28.0, -.85, z, '#083a4c', 0, .80);
          return;
        }
        const top = .78 + .25 * wave + .11 * fold;
        const ridgeLift = THREE.MathUtils.smoothstep(z, 1280, 1460) * 6.5;
        const h = (biomeIdx === 2 ? 3.8 : (biomeIdx === 3 ? 4.4 : 5.4) + ridgeLift) * (.72 + .18 * wave + .10 * fold + .18 * Math.sin(q * .11 + side)) * blend;
        const crack = THREE.MathUtils.smoothstep(.5 + .5 * Math.cos(q * 2.4 + Math.sin(q * .28)), .70, .99);
        const shadow = .90 + .05 * fold + .035 * Math.sin(3.4 * q);
        let id = 0;
        for (const [v, inset, c] of activeLayers) {
          const r = .05 + (.95 + .30 * fold) * v * .24 + crack * .26 * v + inset;
          emit(id++, edge + side * r, -.21 - gap * 1.45 + v * top * blend, z, c, crack * (v > .87 ? .12 : .42), shadow);
        }
        emit(id++, edge + side * 1.25, (top + .12 * wave) * blend - gap * 1.45, z, activeLayers[9][2], 0, .99);
        const xOff = 2.35 + .62 * wave + .38 * fold;
        emit(id++, edge + side * xOff * blend, -.20 - gap * 1.35 + blend * (.96 + wave * .25), z, activeLayers[6][2], 0, .94);
        for (const [v, inset, c] of activeLayers) {
          const r = xOff + 1.35 + inset * 4.4 + crack * v * 1.15 + v * (3.2 + .36 * fold + .22 * Math.cos(v * 9 + q * .44));
          const y = -.4 + blend * (.74 + wave * .34 + v * h);
          emit(id++, edge + side * r, y, z, c, crack * (v > .87 ? .11 : .76), shadow + .08 * Math.cos(v * 9 + q * .2));
        }
        emit(id++, edge + side * 10.5, blend * (.96 * h + .22 * wave) - .3, z, activeLayers[10][2], 0, .96);
        emit(id++, edge + side * 18, blend * (.66 * h + .36 * fold) - .5, z, activeLayers[7][2], 0, .92);
        emit(id++, edge + side * 28, -.8, z, activeLayers[0][2], 0, .88);
      }, side, shadeHex);
    }
    if (isGlobal) {
      buildBiomeShoreDetails({ biomeIdx, map, z0, z1, parent: chunkGrp, kitMatteMat, kitPropMat, kitOrganicMat });
    }
    // Sculpted flanking coastal & offshore monumental icebergs (POLAR ONLY — Global maps have their own wonders!)
    if (!isGlobal) {
      for (let bz = z0 + 18; bz < z1; bz += 32) {
        const lane = map.laneAt(bz);
        for (const side of [-1, 1]) {
          if (side < 0 && bz > 890 && bz < 1210) continue; // Keep tanker bay open!
          const t = bz * 1.73 + side * 2.1;
          const bx = lane.x + side * (lane.halfWidth + 2.4 + Math.abs(Math.sin(t)) * 1.8);
          formBerg(chunkGrp, glacierMat, bx, bz, 1.8 + .55 * Math.sin(t), 2.2 + .75 * Math.cos(t), 2.0 + 1.4 * Math.abs(Math.sin(t * .7)), t);
          if (Math.floor(bz / 32) % 2 === 0) {
            formBerg(chunkGrp, glacierMat, lane.x + side * (lane.halfWidth + 28), bz + 12, 8.5, 10.5, 12.5 + Math.abs(Math.sin(t)) * 5.5, t + 4.2);
          }
        }
      }
    }
  }

  // --- 1b. Flagship Antarctic Research Outposts + Coastal Glacier Crystals & Polar Route Pennants (POLAR ONLY!) ---
  const outpostSpinners = [];
  if (!isGlobal) {
    for (const [oz, side] of [[68, 1], [1392, 1]]) {
      if (oz >= bossStart - 16) continue;
      const lane = map.laneAt(oz);
      const hx = lane.x + side * (lane.halfWidth + 4.8);
      const { staticMesh, rotor } = buildRescueStation({ hx, hz: oz, padX: hx - side * 2.2, padZ: oz + 6.5, side });
      staticMesh.position.y = .85;
      rotor.position.y += .85;
      const og = new THREE.Group();
      og.add(staticMesh, rotor);
      bankGroup.add(og);
      zCullStatic.push({ obj: og, z: oz, range: 210 });
      outpostSpinners.push({ rotor, z: oz });
    }
  }
  const decorK = createMeshKit();
  if (!isGlobal) {
    const decorRanges = map.isTutorial ? [[14, 82], [168, bossStart - 10]] : [[14, 412], [1352, 1785]];
    for (const [zStart, zEnd] of decorRanges) {
      for (let dz = zStart; dz <= zEnd; dz += 16) {
        const lane = map.laneAt(dz);
        for (const side of [-1, 1]) {
          const ex = lane.x + side * (lane.halfWidth - .32);
          const r1 = Math.abs(Math.sin(dz * 1.37 + side * 2.1));
          if (r1 > .25) {
            decorK.rod([ex, .25, dz], [ex - side * .18, 1.05 + r1 * .75, dz + .15], .34, .03, '#88e8ff', 6, [.08, .12, .05]);
            decorK.rod([ex - side * .32, .25, dz + .38], [ex - side * .45, .82 + r1 * .42, dz + .48], .22, .02, '#caf6ff', 6, [.08, .12, .05]);
          }
          if (Math.floor(dz / 16) % 2 === (side > 0 ? 0 : 1)) {
            const px = ex - side * .48;
            decorK.rod([px, .28, dz], [px, 1.88, dz], .042, .038, '#1e3c50', 6, [.26, .82, 0]);
            decorK.grid(3, 3, (u, v) => [px - side * u * .62, 1.48 + (v - .5) * .38 * (1 - u), dz + Math.sin(u * 4 + dz) * .06, '#f26a26', [.38, .12, 0]], { flip: side > 0 });
          }
        }
      }
    }
  }
  const cliffDecor = new THREE.Mesh(trackGeo(decorK.build()), kitPropMat);
  cliffDecor.visible = !isGlobal;
  bankGroup.add(cliffDecor);

  // --- 2. Endless Boss Pursuit Canyon (Organic Wavy Glacial Ice-Shelf Highway + 14 Towering formBerg Spires!) ---
  const canyonGroup = new THREE.Group();
  {
    const cLen = 220, rows = 72, cols = 12;
    const edgeW = (z, s) => 6.35 + Math.sin(z * .085 + s * 1.4) * .78 + Math.cos(z * .21 - s) * .36;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= rows; i++) {
      const z = (i / rows - .5) * cLen;
      const wL = edgeW(z, -1), wR = edgeW(z, 1);
      for (let j = 0; j <= cols; j++) {
        const t = j / cols;
        const x = lerp(-wL, wR, t);
        const drop = (j === 0 || j === cols) ? -.14 : 0;
        pos.push(x, .30 + drop, z);
        uvs.push(t * 2 - 1, z * .12);
        if (i < rows && j < cols) {
          const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
          idx.push(a, c, d, a, d, b);
        }
      }
    }
    const hwGeo = trackGeo(new THREE.BufferGeometry());
    hwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hwGeo.setIndex(idx); hwGeo.computeVertexNormals();
    const hw = new THREE.Mesh(hwGeo, raceTrackMat);
    hw.receiveShadow = true; canyonGroup.add(hw);
    // Thick, naturally sculpted biome-colored walls edging both curved sides of the pursuit highway!
    for (const s of [-1, 1]) {
      buildCliffsStrip(canyonGroup, glacierMat, 72, (f, j, emit) => {
        const z = (f - .5) * cLen;
        const baseE = edgeW(z, s);
        const wave = Math.sin(z * .38 + s), fold = Math.cos(z * 1.15);
        let id = 0;
        for (const [v, inset, c] of activeLayers) {
          emit(id++, s * (baseE + inset * .68 - v * .12), -.36 + v * .72, z, c, .24 * Math.abs(fold), .92 + .06 * wave);
        }
      }, -s, shadeHex);
      if (!isGlobal) {
        // Towering sculpted Antarctic formBerg peaks + shoreline ice crystals lining the polar canyon!
        for (let i = -3; i <= 3; i++) {
          const cz = i * 31;
          const seed = i * 3.7 + s * 5.1;
          formBerg(canyonGroup, glacierMat, s * (16.8 + (Math.abs(i) % 2) * 1.8), cz, 5.2, 7.6, 10.5 + (Math.abs(i) % 3) * 3.2, seed);
          formBerg(canyonGroup, glacierMat, s * (23.5), cz + 15, 7.2, 9.4, 14.5 + (Math.abs(i) % 2) * 4.5, seed + 2.3);
          formBerg(canyonGroup, glacierMat, s * (10.6 + (Math.abs(i) % 2) * 1.1), cz + 12, 1.9, 2.5, .95, seed + 1.1);
        }
      } else {
        // Reuse REAL sculpted hero biome landmarks inside Boss Pursuit Canyon (ZERO primitive blocks/cones!)
        if (biomeIdx === 1) {
          if (s === -1) {
            for (const cz of [-24, 46]) {
              const arch = buildCoralArch(kitMatteMat, 30, cz + 7, kitOrganicMat);
              arch.position.set(0, WATER_LEVEL, cz); canyonGroup.add(arch);
            }
          }
          for (let i = -2; i <= 2; i++) {
            const isl = buildCoralAtollIsland(kitMatteMat, 9.2, i * 2.1 + 5, kitOrganicMat);
            isl.position.set(s * (18.5 + (Math.abs(i) % 2) * 3.5), WATER_LEVEL, i * 38 + 8);
            isl.rotation.y = i * 1.4 + s;
            canyonGroup.add(isl);
          }
        } else if (biomeIdx === 2) {
          if (s === -1) {
            const gate = buildKelpWoodenToriiArch(kitMatteMat, 28, kitPropMat);
            gate.position.set(0, WATER_LEVEL, 42); canyonGroup.add(gate);
          }
          for (let i = -3; i <= 3; i++) {
            const kp = buildGiantKelpPillar(kitOrganicMat, 30 + (Math.abs(i) % 3) * 4, i * 1.7 + s * 3, kitMatteMat);
            kp.position.set(s * (13.8 + (Math.abs(i) % 3) * 3.4), WATER_LEVEL, i * 24);
            canyonGroup.add(kp);
          }
        } else if (biomeIdx === 3) {
          if (s === -1) {
            for (const cz of [-18, 48]) {
              const arch = buildAbyssMiningArch(kitPropMat, 30, kitMatteMat);
              arch.position.set(0, WATER_LEVEL, cz); canyonGroup.add(arch);
            }
          }
          for (let i = -2; i <= 2; i++) {
            const ch = buildBlackSmokerChimney(kitMatteMat, 18 + (Math.abs(i) % 3) * 4.5, i * 2.3 + s * 5);
            ch.root.position.set(s * (17.5 + (Math.abs(i) % 2) * 4.2), WATER_LEVEL, i * 34 + 6);
            canyonGroup.add(ch.root);
            const cl = buildAbyssTubeWormCluster(kitMatteMat, i * 1.9 + s, kitPropMat);
            cl.position.set(s * 12.2, WATER_LEVEL, i * 34 - 8);
            canyonGroup.add(cl);
          }
        } else if (biomeIdx === 4) {
          if (s === -1) {
            for (const cz of [-18, 46]) {
              const crane = buildScrapGantryCrane(kitPropMat, 30, kitMatteMat);
              crane.position.set(0, WATER_LEVEL, cz); canyonGroup.add(crane);
            }
          }
          for (let i = -2; i <= 2; i++) {
            const st = buildScrapContainerStack(kitMatteMat, i * 2.1 + s * 4, kitPropMat);
            st.position.set(s * (16.5 + (Math.abs(i) % 2) * 3.8), WATER_LEVEL, i * 34 + 6);
            canyonGroup.add(st);
          }
          if (s === 1) {
            const wr = buildRustedFreighterWreck(kitPropMat, kitMatteMat);
            wr.position.set(27, WATER_LEVEL, 12); wr.rotation.y = -.35; canyonGroup.add(wr);
          }
        } else if (biomeIdx === 5) {
          if (s === -1) {
            for (const cz of [-22, 46]) {
              const sa = buildStormSeaStackArch(kitMatteMat, 30, cz + 11);
              sa.position.set(0, WATER_LEVEL, cz); canyonGroup.add(sa);
            }
          }
          for (let i = -2; i <= 2; i++) {
            const ck = buildStormCragStack(kitMatteMat, 17, 16 + (Math.abs(i) % 3) * 4.2, i * 2.7 + s * 4);
            ck.position.set(s * (23.5 + (Math.abs(i) % 2) * 5.0), WATER_LEVEL, i * 36 + 8);
            canyonGroup.add(ck);
          }
          if (s === -1) {
            const lh = buildStoneCliffLighthouse(kitMatteMat, kitPropMat);
            lh.root.position.set(-24, WATER_LEVEL + 6, 22); canyonGroup.add(lh.root);
          }
        }
      }
    }
  }
  canyonGroup.visible = false;
  scene.add(canyonGroup);

  // --- 2b. Mature Scenic Landmarks + Panoramic Rich Polar Background + Front-Half Interactive 3D Course Wonders! ---
  const landmarks = buildRaceLandmarks({ scene, bankGroup, canyonGroup, map, glacierMat, kitPropMat, icicleMat, penguins });
  const richBg = buildRichBackground({ scene, map, glacierMat, kitPropMat, kitMatteMat, kitOrganicMat });
  const frontCourse = buildFrontHalfCourse({ scene, map, glacierMat, snowMat, kitPropMat, kitMatteMat, kitOrganicMat, icicleMat, props });

  // --- 3. Segment 2 Landmark: Flagship Icebreaker Tanker + 64-seg Containment Boom + RIB Launch! ---
  const fieldWorkers = createFieldWorkerFactory();
  const tankerM = {
    white: trackMat(new THREE.MeshStandardMaterial({ color: '#eef6fa', roughness: .6 })),
    slick: oilMat,
  };
  const tankerGeo = {
    sphere: trackGeo(new THREE.SphereGeometry(1, 10, 8)),
    box: trackGeo(new THREE.BoxGeometry(1, 1, 1)),
    disc: trackGeo(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2)),
  };
  const makeTankerMesh = (g, mt, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o;
  };
  const makeTankerBox = (mt, parent, x, y, z, sx, sy, sz) => makeTankerMesh(tankerGeo.box, mt, parent, x, y, z, sx, sy, sz);
  const makeTankerOval = (mt, parent, x, y, z, sx, sy, sz) => makeTankerMesh(tankerGeo.sphere, mt, parent, x, y, z, sx, sy, sz);
  const makeTankerWorker = (parent, x, z, lx, lz, alt = false) => {
    const a = fieldWorkers.create(alt ? { coat: '#d58238', skin: '#98694f' } : {});
    a.root.position.set(x, 0, z); a.root.rotation.y = Math.atan2(lx - x, lz - z); parent.add(a.root); return a;
  };
  const tankerRoot = new THREE.Group(); scene.add(tankerRoot);
  let updateTanker = () => {};
  if (!isGlobal) {
    const tankerShip = new THREE.Group();
    tankerShip.position.set(-31, 1.0, 1055);
    tankerShip.rotation.z = -.055;
    tankerRoot.add(tankerShip);
    makeTankerMesh(tankerGeo.disc, oilMat, tankerRoot, -31, WATER_LEVEL + .04, 1062, 11.5, 1, 20);
    updateTanker = createResponse({
      ship: tankerShip, shipRoot: tankerRoot, shipZ: 1055,
      worker: makeTankerWorker, mesh: makeTankerMesh, box: makeTankerBox, oval: makeTankerOval,
      m: tankerM, geo: tankerGeo,
    });
  } else {
    tankerRoot.visible = false;
  }

  // --- 4. Stepping Ice Floes / Sandbars / Timber Rafts / Mag-Lev Pads & Leeward Rocks ---
  const floeCapGeo = trackGeo(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2));
  const cleanSnowMat = trackMat(new THREE.MeshStandardMaterial({ color: biomeIdx === 3 ? '#2c4868' : '#c4faf0', map: snowTex, emissive: biomeIdx === 3 ? '#1c88b8' : '#1e8074', emissiveIntensity: biomeIdx === 3 ? .48 : .30, roughness: .55 }));
  for (const f of map.floes) {
    const g = new THREE.Group();
    const cap = new THREE.Mesh(floeCapGeo, f.cleanPad ? cleanSnowMat : snowMat);
    cap.position.set(f.x, .29, f.z); cap.scale.set(f.rx * .97, 1, f.rz * .97); cap.receiveShadow = true;
    g.add(cap);
    if (!isGlobal) iceLip(g, glacierMat, { type: 'ellipse', x: f.x, z: f.z, rx: f.rx, rz: f.rz }, .45);
    addZStatic(g, f.z, 170);
  }

  for (let idx = 0; idx < map.shelters.length; idx++) {
    const s = map.shelters[idx];
    const g = new THREE.Group(); g.position.set(s.x, .26, s.z);
    formBerg(g, glacierMat, 0, 0, s.rx, s.rz, s.height, s.z * 2.13 + idx);
    // Hanging crystalline icicle curtain + basal ice shards!
    const ik = createMeshKit();
    for (const ca of [-2.3, -1.55, -.8, .2, 1.3]) {
      for (let k = 0; k < 4; k++) {
        const a = ca + (k - 1.5) * .15, dist = .74 + .03 * Math.sin(k * 2);
        const ix = Math.cos(a) * s.rx * dist, iz = Math.sin(a) * s.rz * dist;
        const topY = s.height * .76, len = s.height * (.22 + .18 * Math.abs(Math.sin(ca * 2 + k)));
        ik.rod([ix, topY, iz], [ix, Math.max(.1, topY - len), iz], .055, .008, k % 2 ? '#9ee8fb' : '#dff9ff', 6, [.08, .12, 0]);
      }
    }
    const ic = new THREE.Mesh(trackGeo(ik.build()), icicleMat); g.add(ic);
    addZStatic(g, s.z, 175);
  }

  // --- 5. Sea-Channel Brash Ice (1 InstancedMesh = 1 Draw Call) ---
  const brashGeo = trackGeo(new THREE.DodecahedronGeometry(1, 0));
  const bPos = brashGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) bPos.setY(i, bPos.getY(i) * .24);
  brashGeo.computeVertexNormals();
  const brashMat = trackMat(new THREE.MeshPhysicalMaterial({
    color: biomeIdx === 1 ? '#ffb2cc' : (biomeIdx === 2 ? '#589c4e' : (biomeIdx === 3 ? '#2c3648' : '#e6f8fd')),
    roughness: biomeIdx === 3 ? .55 : .22, clearcoat: .74, envMapIntensity: 1.2,
  }));
  const brashItems = [];
  const brashStart = map.isTutorial ? 88 : 435;
  const brashEnd = map.isTutorial ? 162 : 1330;
  for (let z = brashStart; z < brashEnd; z += 11) {
    const lane = map.laneAt(z), side = (Math.floor(z / 11) % 2) ? 1 : -1;
    brashItems.push({ x: lane.x + side * (lane.halfWidth - .8 - Math.abs(Math.sin(z * 1.7)) * 2.2), z, sx: .42 + Math.abs(Math.cos(z)) * .55, sz: .45 + Math.abs(Math.sin(z * .9)) * .52, ry: z });
  }
  const brashMesh = new THREE.InstancedMesh(brashGeo, brashMat, Math.max(1, brashItems.length));
  brashMesh.frustumCulled = false; scene.add(brashMesh);
  const brashDummy = new THREE.Object3D();

  // --- 6. Sculpted Arches, Oil Pools, Plastic Debris Clusters, Braided Nets + 8-Rib Buoys, Tourist Gates + 3D Guides ---
  for (const cp of map.checkpoints) {
    const lane = map.laneAt(cp.z);
    const arch = new THREE.Mesh(cp.z >= bossStart ? props.bossGateGeo : props.cpArchGeo, kitPropMat);
    arch.position.set(lane.x, .24, cp.z); arch.castShadow = true;
    addZStatic(arch, cp.z, 210);
  }
  const boostVisuals = map.boostGates.map(g => {
    const grp = new THREE.Group(); grp.position.set(g.x, .24, g.z);
    const arch = new THREE.Mesh(props.boostArchGeo, kitPropMat);
    const chevrons = [0, 1, 2].map(k => {
      const c = new THREE.Mesh(props.boostChevronGeo, kitPropMat);
      c.position.set(0, 1.55, -1.2 + k * 1.2);
      grp.add(c); return c;
    });
    grp.add(arch); scene.add(grp);
    return { g, grp, chevrons };
  });

  const oilDiscGeo = trackGeo(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2));
  const oilPoolMeshes = new Map();
  for (const o of map.oilPools) {
    const m = new THREE.Mesh(oilDiscGeo, oilMat);
    m.position.set(o.x, WATER_LEVEL + .04, o.z); m.scale.set(o.rx, 1, o.rz); scene.add(m);
    oilPoolMeshes.set(o.id, m);
  }
  for (const p of map.plastics) {
    const g = new THREE.Group(); g.position.set(p.x, WATER_LEVEL + .04, p.z);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + p.id;
      const d = new THREE.Mesh(props.debrisGeo, kitPropMat);
      d.position.set(Math.cos(a) * p.rx * .42, 0, Math.sin(a) * p.rz * .42);
      d.rotation.y = a; d.scale.setScalar(.85 + (k % 2) * .25);
      g.add(d);
    }
    addZStatic(g, p.z, 155);
  }

  const netRimGeo = trackGeo(ropeLoop(.018, 56, 1).rotateX(-Math.PI / 2));
  const netMat = trackMat(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }));
  const netFillMat = trackMat(new THREE.MeshBasicMaterial({ color: '#c68557', transparent: true, opacity: .15, depthWrite: false, side: THREE.DoubleSide }));
  for (const n of map.nets) {
    const root = new THREE.Group(); root.position.set(n.x, WATER_LEVEL + .04, n.z);
    const fill = new THREE.Mesh(oilDiscGeo, netFillMat); fill.scale.set(n.rx, 1, n.rz);
    const web = new THREE.Mesh(props.netMeshGeo, netMat); web.scale.set(n.rx, 1, n.rz);
    const rimMesh = new THREE.Mesh(netRimGeo, rimMat); rimMesh.position.y = .12; rimMesh.scale.set(n.rx, 3.5, n.rz);
    root.add(fill, web, rimMesh);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(props.buoyGeo, kitPropMat);
      b.position.set(Math.cos(a) * n.rx, .16, Math.sin(a) * n.rz);
      b.scale.set(.34, .28, .34); b.rotation.y = a;
      root.add(b);
    }
    addZStatic(root, n.z, 155);
  }

  // Sculpted Bolted Industrial Visitor Barriers + 3D Polar Field-Worker Guide waving marshal wand!
  const gatePostGeo = trackGeo((() => {
    const k = createMeshKit();
    k.bevelBox([0, .08, 0], [.82, .16, .82], .04, '#1e465a', [.28, .78, 0]);
    k.lathe([[.12, .18], [.18, .15], [1.28, .14], [1.34, .16]], 16, (u, v) => (v > .22 && v < .36) || (v > .66 && v < .80) ? '#fff3cf' : '#205168', [.28, .78, 0]);
    k.ball([0, 1.46, 0], [.18, .16, .18], '#ff8a3c', [.14, .05, 1.8], 10, 8);
    return k.build();
  })());
  const gateVisuals = map.touristGates.map(g => {
    const root = new THREE.Group(); root.position.set(g.x, .28, g.z); scene.add(root);
    const leaves = [-1, 1].map(side => {
      const edge = side * g.rx * .94, leafW = g.rx * .94;
      const post = new THREE.Mesh(gatePostGeo, kitPropMat); post.position.set(edge, 0, 0); root.add(post);
      const hinge = new THREE.Group(); hinge.position.set(edge, .92, 0); root.add(hinge);
      const ak = createMeshKit();
      ak.bevelBox([0, 0, 0], [.32, .32, .32], .04, '#1b3a4c', [.28, .78, 0]);
      const segs = 10, stepW = leafW / segs;
      for (let s = 0; s < segs; s++) {
        ak.rod([-side * s * stepW, 0, 0], [-side * (s + 1) * stepW, 0, 0], .09, .085, s % 2 ? '#fff2cf' : '#f07b3c', 10, [.36, .12, 0], false);
      }
      const arm = new THREE.Mesh(trackGeo(ak.build()), kitPropMat); arm.castShadow = true; hinge.add(arm);
      return { side, hinge };
    });
    const guide = fieldWorkers.create({ role: 'guide', coat: '#327866' });
    guide.root.position.set(-g.rx * .82, 0, -1.25);
    guide.root.rotation.y = 2.65;
    guide.root.scale.setScalar(1.42);
    root.add(guide.root);
    return { g, leaves, guide };
  });

  // Sculpted Shootable Targets & Golden Fish & Trapped Companions
  const targetMeshes = new Map();
  for (const t of map.targets) {
    const geo = t.kind === 'crate' ? props.crateGeo : (t.kind === 'barrel' ? props.barrelGeo : (t.kind === 'iceblock' ? props.iceSpireGeo : props.krillGeo));
    const m = new THREE.Mesh(geo, kitPropMat);
    m.position.set(t.x, t.kind === 'iceblock' ? .26 : 1.15, t.z);
    m.scale.setScalar(t.kind === 'iceblock' ? t.r * .85 : (t.kind === 'crate' ? .92 : t.r));
    scene.add(m);
    targetMeshes.set(t.id, m);
  }

  const rippleGeo = trackGeo(new THREE.RingGeometry(.65, .82, 20).rotateX(-Math.PI / 2));
  const rippleMat = trackMat(new THREE.MeshBasicMaterial({ color: '#d4fbff', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
  const fishMeshes = new Map();
  for (const f of map.fishes) {
    const g = new THREE.Group(); g.position.set(f.x, WATER_LEVEL + .16, f.z);
    const body = new THREE.Mesh(props.fishGeo, kitPropMat); body.scale.setScalar(1.15);
    const rip = new THREE.Mesh(rippleGeo, rippleMat); rip.position.y = -.10;
    g.add(body, rip); scene.add(g);
    fishMeshes.set(f.id, g);
  }

  const rescueRingMat = trackMat(new THREE.MeshBasicMaterial({ color: '#6effc8', transparent: true, opacity: .68, side: THREE.DoubleSide, depthWrite: false }));
  const rescueVisuals = map.rescues.map(r => {
    const g = new THREE.Group(); g.position.set(r.x, .30, r.z);
    const bird = penguins.createPenguin({ species: r.id % 2 ? 'adelie' : 'chinstrap', scale: .92, quality: 'low' });
    bird.root.rotation.y = Math.PI;
    const cord = new THREE.Mesh(netRimGeo, rimMat); cord.position.y = .72; cord.scale.set(1.05, 4.2, 1.05);
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.7, 2.35, 28).rotateX(-Math.PI / 2)), rescueRingMat);
    ring.position.y = .08;
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(.12, .55, 7.5, 12, 1, true)), trackMat(new THREE.MeshBasicMaterial({ color: '#4ee8b8', transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
    beacon.position.y = 3.8;
    const cross = new THREE.Mesh(props.rescueCrossGeo, kitPropMat);
    cross.position.y = 3.15;
    g.add(bird.root, cord, ring, beacon, cross); scene.add(g);
    return { r, g, ring, bird, beacon, cross };
  });

  // --- 7. 3D Billowing Blacktide Collapse Wave Wall (sculpted jagged black-oil tsunami + violet mist!) ---
  const collapseGroup = new THREE.Group();
  {
    const wk = createMeshKit();
    wk.grid(24, 8, (u, v) => {
      const x = (u - .5) * 34;
      const crest = Math.sin(u * Math.PI * 7) * 1.45 + Math.cos(u * Math.PI * 13) * .65;
      const y = -.5 + v * (7.2 + crest);
      const curl = Math.sin(v * Math.PI) * 2.2 + Math.pow(v, 2.2) * 2.6;
      const col = v > .78 ? '#9a36f0' : (v > .42 ? '#2c1344' : '#120a1c');
      return [x, y, curl, col, [.14, .45, v > .78 ? 1.4 : .2]];
    }, { flip: true });
    const wMesh = new THREE.Mesh(trackGeo(wk.build()), kitPropMat);
    collapseGroup.add(wMesh);
  }
  scene.add(collapseGroup);

  // --- 8. Both Blue & Red Teams' 6 Penguins (enables instant 6-Perspective Global Replay switching!) ---
  const bladeGeo = props.shardGeo;
  const makeTeamActors = (members, teamColor) => members.map(m => {
    const p = penguins.createPenguin({ species: m.species, scale: m.species === 'littleblue' ? .82 : (m.species === 'emperor' ? 1.08 : .96), quality: m.isHuman ? 'high' : 'medium' });
    // Soft radial breathing glow ground halo (replaces harsh solid RingGeometry!)
    const ringMat = trackMat(new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(m.isHuman ? '#ffe066' : teamColor) }, uTime: { value: 0 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
        void main(){
          float r = length(vUv); if (r > 1.0) discard;
          float ang = atan(vUv.y, vUv.x);
          float core = exp(-pow((r - 0.62) * 8.5, 2.0)) * (0.65 + 0.35 * sin(ang * 3.0 + uTime * 3.8));
          float soft = (1.0 - smoothstep(0.18, 0.96, r)) * 0.24;
          gl_FragColor = vec4(uColor, clamp(core * 0.68 + soft, 0.0, 0.85));
        }`,
    }));
    const ring = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2)), ringMat);
    ring.position.y = .06;
    const auraMat = trackMat(createFresnelMat(m.hero.ult.color, .78));
    const aura = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.12, 24, 18)), auraMat);
    aura.scale.set(1.22, 1.08, 1.44);
    aura.position.y = 1.05; aura.visible = false;
    const blades = new THREE.Group(); blades.position.y = 1.25; blades.visible = false;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, kitPropMat);
      b.position.set(Math.cos(a) * 1.85, 0, Math.sin(a) * 1.85);
      b.scale.setScalar(.85); blades.add(b);
    }
    p.root.add(ring, aura, blades);
    scene.add(p.root);
    return { member: m, penguin: p, ring, ringMat, aura, auraMat, blades, slideBlend: 0, swimBlend: 0, bankAngle: 0, visualY: .30, wetness: 0 };
  });
  const teamActors = {
    blue: makeTeamActors(sim.teams.blue.members, '#52e4ff'),
    red: makeTeamActors(sim.teams.red.members, '#ff687c'),
  };
  for (const a of teamActors.red) a.penguin.root.visible = false;

  let curSim = sim;
  let watchTeam = 'blue';
  let watchSlot = 0;
  let snapCamera = true, lastSimTime = -1, lastFocusId = '', lastPaint = 0;

  // --- 9. Sculpted Hero Boss + 3D Leaping Orca + Full-Roster Combat VFX Engine ---
  const bossVisual = buildSculptedBoss(sim.bossDef.id);
  bossVisual.root.visible = false;
  scene.add(bossVisual.root);
  for (const pl of (bossVisual.lights || [])) { pl.intensity = 0; scene.add(pl); }

  const heroOrca = buildHeroOrca();
  heroOrca.mesh.visible = false;
  scene.add(heroOrca.mesh);

  const vfxEngine = createRaceVFXEngine({ scene, kitPropMat, heroOrca });
  vfxEngine.mountOnActors(teamActors.blue);
  const ribbonTrails = createPenguinRibbonTrails(scene);

  function setWatchTarget(teamId, slotIndex = 0) {
    const nextTeam = teamId === 'red' ? 'red' : 'blue';
    const nextSlot = clamp(Number(slotIndex) || 0, 0, 2);
    if (nextTeam !== watchTeam) {
      for (const a of teamActors[watchTeam]) a.penguin.root.visible = false;
      watchTeam = nextTeam;
      vfxEngine.mountOnActors(teamActors[watchTeam]);
    }
    watchSlot = nextSlot;
    snapCamera = true;
  }

  function setSim(nextSim) {
    if (!nextSim) return;
    curSim = nextSim;
    for (const tid of ['blue', 'red']) {
      teamActors[tid].forEach((a, i) => { a.member = curSim.teams[tid].members[i]; });
    }
    snapCamera = true;
  }

  // Camera Trauma Shake, Chromatic Burst & Dynamic Banking Roll state
  let camTrauma = 0, chromaPulse = 0, camRoll = 0;
  function onEvent(ev) {
    if (!ev) return;
    if (ev.teamId && ev.teamId !== watchTeam) return;
    const activeTeam = curSim.teams[watchTeam];
    if (ev.type === 'shoot') {
      vfxEngine.triggerMuzzle();
    } else if (ev.type === 'gear' && (ev.gearId === 'ice_hammer' || ev.gearId === 'orca_whistle')) {
      camTrauma = Math.min(1, camTrauma + .68);
      chromaPulse = Math.min(1, chromaPulse + .65);
      spawnDynLight(activeTeam.boss.x, 3.8, activeTeam.boss.z - 2.0, '#78f4ff', 14, .55);
    } else if (ev.type === 'ult') {
      camTrauma = Math.min(1, camTrauma + .52);
      chromaPulse = Math.min(1, chromaPulse + .75);
      const fm = activeTeam.members[watchSlot] || activeTeam.members[0];
      spawnDynLight(fm.x, 2.8, fm.z + 2.0, fm.hero?.ult?.color || '#5ce8ff', 12, .62);
    } else if (ev.type === 'boss_weak') {
      camTrauma = 1.0; chromaPulse = 1.0;
      vfxEngine.triggerShatter(activeTeam.boss.x, 3.2, activeTeam.boss.z - 1.5, '#ffe568');
      spawnDynLight(activeTeam.boss.x, 4.5, activeTeam.boss.z - 2.0, '#ffe568', 18, .75);
    } else if (ev.type === 'boss_phase') {
      camTrauma = Math.min(1, camTrauma + .82);
      chromaPulse = Math.min(1, chromaPulse + .85);
      vfxEngine.triggerShatter(activeTeam.boss.x, 3.2, activeTeam.boss.z - 1.5, '#d46bff');
      spawnDynLight(activeTeam.boss.x, 4.5, activeTeam.boss.z - 2.0, '#d46bff', 16, .70);
    } else if (ev.type === 'match_end' && ev.winner === watchTeam) {
      camTrauma = .75; chromaPulse = .90;
      vfxEngine.triggerShatter(activeTeam.boss.x, 4.0, activeTeam.boss.z - 1.0, '#78ffe8');
    } else if (ev.type === 'epic_ace') {
      camTrauma = Math.min(1, camTrauma + .85);
      chromaPulse = Math.min(1, chromaPulse + .92);
      if (activeTeam.inBoss) vfxEngine.triggerShatter(activeTeam.boss.x, 3.6, activeTeam.boss.z - 1.2, '#78f8ff');
      spawnDynLight(activeTeam.inBoss ? activeTeam.boss.x : activeTeam.members[watchSlot].x, 5.5, activeTeam.inBoss ? activeTeam.boss.z : activeTeam.members[watchSlot].z + 5, '#6cf6ff', 18, .75);
    } else if (ev.type === 'barrel_blast') {
      camTrauma = Math.min(1, camTrauma + .48);
      chromaPulse = Math.min(1, chromaPulse + .45);
      const bx = ev.x ?? activeTeam.members[watchSlot].x, bz = ev.z ?? activeTeam.members[watchSlot].z;
      vfxEngine.triggerShatter(bx, 1.4, bz, '#ff8e36');
      spawnDynLight(bx, 3.2, bz, '#ff8c32', 16, .55);
    } else if (ev.type === 'jump_ramp' || ev.type === 'airdrop' || ev.type === 'tut_step') {
      chromaPulse = Math.min(1, chromaPulse + .38);
    } else if (ev.type === 'tut_allies') {
      camTrauma = Math.min(1, camTrauma + .45);
      chromaPulse = Math.min(1, chromaPulse + .65);
      vfxEngine.triggerShatter(activeTeam.members[0].x, 2.2, activeTeam.members[0].z + 2, '#6effdc');
    } else if (ev.type === 'hurt') {
      camTrauma = Math.min(1, camTrauma + .35);
      chromaPulse = Math.min(1, chromaPulse + .35);
    }
  }

  // Canyon Dynamic Pickups Pool (sculpted golden fish + krill crystal gems + parachute crates!)
  const canyonPool = Array.from({ length: 16 }, () => {
    const m = new THREE.Mesh(props.krillGeo, kitPropMat); m.visible = false; scene.add(m); return m;
  });

  // 1-Draw-Call Polar Blowing Snow & Blizzard Streak Particles (520 crisp flakes, half vertex cost!)
  const snowCount = 520;
  const snowPlane = trackGeo(new THREE.PlaneGeometry(.12, .12));
  const snowGeo = trackGeo(new THREE.InstancedBufferGeometry().copy(snowPlane));
  const sSeeds = new Float32Array(snowCount * 4);
  for (let i = 0; i < sSeeds.length; i++) sSeeds[i] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  snowGeo.setAttribute('flake', new THREE.InstancedBufferAttribute(sSeeds, 4));
  const snowUni = {
    clock: { value: 0 }, gust: { value: .2 },
    uColor: { value: new THREE.Color(biomeIdx === 1 ? '#fff4d8' : (biomeIdx === 2 ? '#c4ff98' : (biomeIdx === 3 ? '#ff9644' : (biomeIdx === 4 ? '#ffbe68' : (biomeIdx === 5 ? '#c6ecff' : '#f2fcff'))))) },
    uDir: { value: (biomeIdx === 3 || biomeIdx === 4) ? 1 : -1 },
    uRain: { value: biomeIdx === 5 ? 1 : 0 },
  };
  const snowMatPart = trackMat(new THREE.ShaderMaterial({
    uniforms: snowUni, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 flake; uniform float clock, gust, uDir, uRain;
      varying vec2 spot; varying float strength;
      void main() {
        vec3 ctr = modelMatrix[3].xyz;
        float fallSpd = uRain > 0.5 ? 14.5 : (1.6 + 1.4 * flake.w);
        float x = mod(flake.x * 46.0 + clock * (uRain > 0.5 ? 3.8 : (1.8 + 8.5 * gust)) - ctr.x + 23.0, 46.0) - 23.0;
        float z = mod(flake.z * 58.0 - ctr.z + 29.0, 58.0) - 29.0;
        float y = 0.4 + mod(flake.y * 13.0 + uDir * clock * fallSpd, 13.0);
        vec4 eye = viewMatrix * vec4(x + ctr.x, y, z + ctr.z, 1.0);
        float lenX = 0.08 + 0.55 * gust;
        vec2 streak = uRain > 0.5 ? vec2(position.x * 0.72, position.y * 16.0) : vec2(position.x * (1.0 + lenX * 6.0), position.y);
        eye.xy += streak * (0.65 + flake.w * 0.85);
        spot = position.xy * 16.6;
        strength = smoothstep(1.5, 5.0, -eye.z) * (1.0 - smoothstep(16.0, 28.0, max(abs(x), abs(z)))) * (uRain > 0.5 ? 0.82 : (0.35 + 0.55 * gust));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying vec2 spot; varying float strength;
      void main() { gl_FragColor = vec4(uColor, (1.0 - smoothstep(0.1, 1.0, dot(spot, spot))) * strength); }`,
  }));
  const snowField = new THREE.Mesh(snowGeo, snowMatPart);
  snowField.frustumCulled = false; scene.add(snowField);

  // Soft Feathered Shader Spray / Bubble / Mist / Mag-Rail Spark Plume behind focus penguin (ZERO blocky square dots!)
  const sprayCount = 64;
  const sprayQuad = trackGeo(new THREE.PlaneGeometry(1, 1));
  const sprayGeo = trackGeo(new THREE.InstancedBufferGeometry().copy(sprayQuad));
  const spSeeds = new Float32Array(sprayCount * 4);
  for (let i = 0; i < sprayCount; i++) {
    spSeeds[i * 4 + 0] = i / sprayCount;
    spSeeds[i * 4 + 1] = ((Math.sin(i * 19.19) * 43758.5453) % 1 + 1) % 1;
    spSeeds[i * 4 + 2] = (i % 2 === 0 ? -1 : 1);
    spSeeds[i * 4 + 3] = ((Math.cos(i * 41.73) * 19341.23) % 1 + 1) % 1;
  }
  sprayGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(spSeeds, 4));
  const sprayUni = {
    uTime: { value: 0 },
    uActive: { value: 0 },
    uOrigin: { value: new THREE.Vector3(0, .35, 0) },
    uColor: { value: new THREE.Color(biomeIdx === 1 ? '#d8fbff' : (biomeIdx === 2 ? '#8ce8c4' : (biomeIdx === 3 ? '#58e8ff' : (biomeIdx === 4 ? '#ffbe7c' : (biomeIdx === 5 ? '#c6f8f4' : '#eafaff'))))) },
    uAltColor: { value: new THREE.Color(biomeIdx === 1 ? '#72f0e8' : (biomeIdx === 2 ? '#ffe484' : (biomeIdx === 3 ? '#ff58c4' : (biomeIdx === 4 ? '#ff6438' : (biomeIdx === 5 ? '#64dcff' : '#ffffff'))))) },
    uIsAbyss: { value: biomeIdx === 3 ? 1 : 0 },
  };
  const sprayMat = trackMat(new THREE.ShaderMaterial({
    uniforms: sprayUni,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: biomeIdx === 3 ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uActive, uIsAbyss;
      uniform vec3 uOrigin;
      varying vec2 vUv; varying float vLife, vSpark;
      void main() {
        vUv = uv * 2.0 - 1.0;
        float life = fract(uTime * (2.4 + aSeed.w * 0.9) + aSeed.x);
        vLife = life;
        vSpark = step(0.62, aSeed.y);
        float side = aSeed.z * (0.28 + life * (0.95 + aSeed.y * 0.55));
        float lift = sin(life * 3.14159) * (uIsAbyss > 0.5 ? (0.45 + vSpark * 0.55) : (0.55 + aSeed.w * 0.35));
        float back = -0.35 - life * (2.6 + aSeed.w * 1.1);
        vec3 wp = uOrigin + vec3(side, lift, back);
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        float sz = mix(0.22, 0.78, life) * (0.72 + aSeed.y * 0.55) * (uIsAbyss > 0.5 && vSpark > 0.5 ? 0.55 : 1.0);
        mv.xy += position.xy * sz * vec2(uIsAbyss > 0.5 && vSpark > 0.5 ? 0.65 : 1.0, uIsAbyss > 0.5 && vSpark > 0.5 ? 1.55 : 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uActive, uIsAbyss;
      uniform vec3 uColor, uAltColor;
      varying vec2 vUv; varying float vLife, vSpark;
      void main() {
        if (uActive < 0.01) discard;
        float r2 = dot(vUv, vUv);
        if (r2 > 1.0) discard;
        float soft = pow(max(1.0 - r2, 0.0001), uIsAbyss > 0.5 ? 1.4 : 2.1);
        float fade = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.35, 1.0, vLife));
        vec3 col = mix(uColor, uAltColor, vSpark * (uIsAbyss > 0.5 ? 0.9 : 0.4));
        float alpha = soft * fade * uActive * (uIsAbyss > 0.5 ? 0.78 : 0.46);
        gl_FragColor = vec4(col, alpha);
      }`,
  }));
  const sprayMesh = new THREE.Mesh(sprayGeo, sprayMat);
  sprayMesh.frustumCulled = false; scene.add(sprayMesh);

  const camPos = new THREE.Vector3(0, 5.2, -5.5);
  const camLook = new THREE.Vector3(0, 1.6, 16);
  const tmpVec = new THREE.Vector3();
  const _cSky = new THREE.Color(), _cSun = new THREE.Color(), _cRim = new THREE.Color(), _cWater = new THREE.Color();

  function applyQuality(q) {
    activeQuality = normQual(q);
    const dprCap = activeQuality === 'low' ? 1.0 : (activeQuality === 'medium' ? 1.15 : (activeQuality === 'high' ? 1.4 : 1.55));
    const targetDpr = Math.min(prevDpr, dprCap);
    if (renderer?.setPixelRatio) {
      renderer.setPixelRatio(targetDpr);
      postFX?.resize?.(canvas.clientWidth || 1280, canvas.clientHeight || 720, targetDpr);
    }
    const cw = Math.max(320, Math.floor((canvas.clientWidth || 1280) * targetDpr * .5));
    const ch = Math.max(180, Math.floor((canvas.clientHeight || 720) * targetDpr * .5));
    if (reflRT.width !== cw || reflRT.height !== ch) reflRT.setSize(cw, ch);
    sun.castShadow = activeQuality !== 'low';
    if (renderer?.shadowMap) {
      renderer.shadowMap.autoUpdate = activeQuality === 'high' || activeQuality === 'ultra';
      renderer.shadowMap.needsUpdate = activeQuality !== 'low';
    }
    snowField.visible = activeQuality !== 'low';
    for (const pl of dynLights) if (activeQuality === 'low') pl.intensity = 0;
  }
  applyQuality(activeQuality);

  // True offscreen GPU prewarm before countdown: render hidden canyon, Boss, shield, orca, VFX & mirror reflection
  // through the exact ultraRT/reflRT Linear+DepthTexture+ShadowMap pipeline so pre-Boss transitions compile ZERO shaders!
  (function prewarmScene() {
    if (!renderer) return;
    const savedVis = [];
    const savedCull = [];
    const savedCount = [];
    const savedCamPos = camera.position.clone();
    const savedCamQuat = camera.quaternion.clone();
    const savedSunPos = sun.position.clone();
    const savedSunTarget = sun.target.position.clone();
    const savedCanyonPos = canyonGroup.position.clone();
    const savedBossPos = bossVisual.root.position.clone();
    const redSet = new Set(teamActors.red.map(a => a.penguin.root));
    scene.traverse(obj => {
      if (redSet.has(obj)) return;
      let p = obj.parent;
      while (p) { if (redSet.has(p)) return; p = p.parent; }
      if (!obj.visible) { savedVis.push(obj); obj.visible = true; }
      if (obj.isMesh && obj.frustumCulled) { savedCull.push(obj); obj.frustumCulled = false; }
      if (obj.isInstancedMesh && obj.count === 0) { savedCount.push(obj); obj.count = 1; }
    });
    sun.position.set(0, 30, 34);
    sun.target.position.set(0, 0, 12);
    sun.target.updateMatrixWorld();
    canyonGroup.position.set(0, 0, 50);
    bossVisual.root.position.set(0, .3, 24);
    camera.position.set(0, 5, 0);
    camera.lookAt(0, 2, 24);
    camera.updateMatrixWorld();
    try {
      if (isGlobal && activeQuality === 'ultra') {
        const prevT = renderer.getRenderTarget();
        const prevTM = renderer.toneMapping;
        const prevSA = renderer.shadowMap.autoUpdate;
        renderer.toneMapping = THREE.NoToneMapping;
        renderer.shadowMap.autoUpdate = false;
        const wVis = waterPlane.visible, sVis = snowField.visible, spVis = sprayMesh.visible;
        waterPlane.visible = false; snowField.visible = false; sprayMesh.visible = false;
        reflCam.fov = camera.fov;
        reflCam.aspect = camera.aspect;
        reflCam.position.set(0, 2 * WATER_LEVEL - 5, 0);
        reflCam.up.set(0, -1, 0);
        reflCam.lookAt(0, 2 * WATER_LEVEL - 2, 24);
        reflCam.updateMatrixWorld();
        reflCam.updateProjectionMatrix();
        renderer.setRenderTarget(reflRT);
        renderer.clear();
        renderer.render(scene, reflCam);
        waterPlane.visible = wVis; snowField.visible = sVis; sprayMesh.visible = spVis;
        renderer.shadowMap.autoUpdate = prevSA;
        renderer.toneMapping = prevTM;
        renderer.setRenderTarget(prevT);
      }
      if (activeQuality === 'low') {
        renderer.compile?.(scene, camera);
      } else {
        postFX?.prewarm?.(scene, camera, { ultra: activeQuality === 'ultra', lite: activeQuality === 'medium' });
      }
    } catch { /* Safe fallback if compile unavailable */ }
    for (const obj of savedCount) obj.count = 0;
    for (const obj of savedCull) obj.frustumCulled = true;
    for (const obj of savedVis) obj.visible = false;
    canyonGroup.position.copy(savedCanyonPos);
    bossVisual.root.position.copy(savedBossPos);
    for (const pl of (bossVisual.lights || [])) pl.intensity = 0;
    sun.position.copy(savedSunPos);
    sun.target.position.copy(savedSunTarget);
    sun.target.updateMatrixWorld();
    camera.position.copy(savedCamPos);
    camera.quaternion.copy(savedCamQuat);
    camera.updateMatrixWorld();
  })();

  function projectToScreen(x, y, z) {
    tmpVec.set(x, y, z).project(camera);
    if (tmpVec.z > 1) return null;
    return { x: (tmpVec.x * .5 + .5) * canvas.clientWidth, y: (-tmpVec.y * .5 + .5) * canvas.clientHeight };
  }

  function resize() {
    camera.aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
    camera.updateProjectionMatrix();
    applyQuality(activeQuality);
  }

  function render(dt = 0.016) {
    const team = curSim.teams[watchTeam];
    const activeActors = teamActors[watchTeam];
    const chosen = team.members[watchSlot] || team.members[0];
    const focus = !chosen.dead ? chosen : (team.members.find(m => !m.dead) || chosen);
    const t = curSim.time;
    // Render camera & Boss Canyon strictly follow the FOCUSED player's own Boss entry status!
    const isBoss = !!focus.inBossArena;
    // Large seeks, reconnects and spectator changes must not fly the camera through the course.
    if (t < lastSimTime || t-lastSimTime > .32 || focus.id !== lastFocusId) snapCamera = true;
    if(snapCamera)camRoll=camTrauma=chromaPulse=0;
    lastSimTime = t;
    lastFocusId = focus.id;

    // 1. Z-Cull cliff chunks & static props for silky-smooth 60fps!
    const nearTrack = focus.z < bossStart + 160;
    cliffDecor.visible = !isGlobal && nearTrack;
    for (const ch of bankChunks) {
      ch.grp.visible = nearTrack && (ch.zMid > focus.z - 90) && (ch.zMid < focus.z + 230);
    }
    for (const it of zCullStatic) {
      it.obj.visible = Math.abs(it.z - focus.z) < it.range;
    }

    // Scroll ocean, custom sky dome, endless sculpted Boss Canyon, snow/spores/embers & albatross flock
    waterPlane.position.set(focus.x, WATER_LEVEL, focus.z + 55);
    // Periodic forked lightning pulse for Stormy Cape Good Hope!
    const lPhase = t % 4.6;
    const lightningFlash = biomeIdx === 5 ? (lPhase < .16 ? Math.sin((lPhase / .16) * Math.PI) : (lPhase > .24 && lPhase < .34 ? .75 : 0)) : 0;
    if (customSkyDome) {
      customSkyDome.position.set(focus.x, 0, focus.z);
      customSkyUni.uTime.value = t;
      customSkyUni.uLightning.value = lightningFlash;
    }
    canyonGroup.visible = focus.z > bossStart - 135;
    if (canyonGroup.visible) {
      canyonGroup.position.set(0, 0, Math.max(bossStart + 100, Math.floor(focus.z / 31) * 31 + 65));
    }
    tankerRoot.visible = !isGlobal && !map.isTutorial && !isBoss && Math.abs(focus.z - 1055) < 240;
    if (tankerRoot.visible) updateTanker(t, 1, false);
    for (const sp of outpostSpinners) {
      if (Math.abs(sp.z - focus.z) < 210) sp.rotor.rotation.z = t * 2.8;
    }
    flock(true, t, false, focus.z);

    // Update brash ice bobbing in visible window
    let bCount = 0;
    for (let i = 0; i < brashItems.length; i++) {
      const it = brashItems[i];
      if (Math.abs(it.z - focus.z) > 95) continue;
      const bob = Math.sin(t * 1.9 + i);
      brashDummy.position.set(it.x, WATER_LEVEL + .02 + bob * .04, it.z);
      brashDummy.rotation.set(bob * .07, it.ry + t * .05, Math.cos(t * 1.5 + i) * .06);
      brashDummy.scale.set(it.sx, .22, it.sz);
      brashDummy.updateMatrix();
      brashMesh.setMatrixAt(bCount++, brashDummy.matrix);
    }
    brashMesh.count = bCount;
    if (bCount > 0) brashMesh.instanceMatrix.needsUpdate = true;

    // Map-Aware Cinematic 4-Segment Polar Lighting Arc (supports Blacktide Rift, Aurora Labyrinth & Volcanic Thermal Sea!)
    const seg = map.segmentAt(focus.z);
    const style = map.landmarkStyle || 'rift';
    const windInfo = map.windAt(t, focus.z);
    const chillActive = t < team.chillUntil;
    const dawnAmt = (isBoss || style === 'aurora') ? 0 : (1 - THREE.MathUtils.smoothstep(focus.z, 310, 440));
    const storm = chillActive ? .92 : (seg.id === 3 ? .72 + windInfo.strength * .24 : (seg.id === 2 ? .38 : (isBoss && team.boss.phase === 3 ? .48 : 0)));
    const preAurora = style === 'aurora' ? .88 : (seg.id === 3 ? THREE.MathUtils.smoothstep(focus.z, 1520, 1790) * .42 : 0);
    const aurora = isBoss ? (team.boss.purified ? 1 : (team.boss.weakTimer > 0 ? .95 : .78)) : preAurora;

    landmarks.update(t, { status: curSim.status, countdown: curSim.countdown, focusX: focus.x, focusZ: focus.z, dawnAmt, auroraAmt: aurora });
    richBg.update(t, focus.x, focus.z, isBoss, seg.id, aurora);
    frontCourse.update(curSim, team, focus.z, t);
    for (const [id, mesh] of oilPoolMeshes) {
      mesh.visible = !team.clearedOilIds.has(id) && Math.abs(mesh.position.z - focus.z) < 150;
    }

    _cSky.set(isBoss ? (isGlobal ? seg.sky : (team.boss.phase === 3 ? '#1f1640' : seg.sky)) : seg.sky);
    _cSun.set(seg.sun || (isBoss ? '#d2ecff' : '#fff5de'));
    _cRim.set(seg.rim || (isBoss ? '#5effdc' : '#78ccff'));
    _cWater.set(seg.water || '#0d78a0');
    const targetSunInt = biomeIdx === 3
      ? 1.95
      : (biomeIdx === 1 ? 3.25 : (biomeIdx === 2 ? 2.65 : (isBoss ? 2.45 : (style === 'aurora' ? 2.55 : (seg.id === 0 ? 3.35 : (seg.id === 2 ? 2.35 : (seg.id === 3 ? 2.25 : 3.10)))))));

    const cLerp = Math.min(1, dt * 1.9);
    scene.background.lerp(_cSky, cLerp);
    scene.fog.color.copy(scene.background);
    const baseFog = biomeIdx === 1 ? .0038 : (biomeIdx === 2 ? .0048 : (biomeIdx === 3 ? .0046 : (seg.id === 3 ? .0088 : (seg.id === 2 ? .0068 : (isBoss ? .0048 : .0052)))));
    scene.fog.density = lerp(scene.fog.density, baseFog, Math.min(1, dt * 2.2));
    if (!isGlobal) waterMat.color.lerp(_cWater, cLerp);
    sun.color.lerp(_cSun, Math.min(1, dt * 2.0));
    sun.intensity = lerp(sun.intensity, targetSunInt, Math.min(1, dt * 2.0));
    rim.color.lerp(_cRim, Math.min(1, dt * 2.0));
    rim.intensity = lerp(rim.intensity, biomeIdx === 3 ? 1.45 : (biomeIdx === 5 ? 1.15 + lightningFlash * .95 : (biomeIdx === 4 ? 1.15 : (isBoss || style === 'aurora' ? 1.18 : (style === 'volcanic' || biomeIdx === 1 ? 1.05 : (seg.id === 0 ? .95 : .68))))), Math.min(1, dt * 2.0));
    hemi.intensity = lerp(hemi.intensity, biomeIdx === 3 ? .62 : (biomeIdx === 5 ? .82 + lightningFlash * .42 : (biomeIdx === 2 || biomeIdx === 4 ? .82 : (biomeIdx === 1 ? .96 : (isBoss ? .96 : (seg.id === 2 ? .92 : 1.24))))), Math.min(1, dt * 2.0));
    seaUni.uLightning.value = lightningFlash;

    trackUni.uTrackTime.value = t;
    trackUni.uTrackAurora.value = aurora;
    trackUni.uTrackDawn.value = dawnAmt;

    snowField.position.set(focus.x, 0, focus.z + 12);
    snowUni.clock.value = t;
    snowUni.gust.value = Math.max(.14, storm);

    // 2. Animate Blacktide Wave Wall, Tourist Gates + 3D Guides, Targets, Fish & Rescues
    collapseGroup.visible = !curSim.isTutorial;
    // A close wave rolls flat into a dark, glowing slick beneath the chase
    // camera. It still meets the same contact line and never hides the bird.
    const waveGap = Math.max(0,focus.z - team.collapseZ);
    const swell=THREE.MathUtils.smoothstep(waveGap, 14, 24);
    collapseGroup.scale.set(1, .084 + .916*swell, Math.min(1, waveGap*.24));
    collapseGroup.position.set(focus.x,.01 + Math.sin(t*3.8)*(.05+.30*swell),team.collapseZ);

    for (const { g, leaves, guide } of gateVisuals) {
      const vis = Math.abs(g.z - focus.z) < 130;
      if (!vis) continue;
      const blocked = map.isGateBlocked(g, t, team.touristCurseUntil);
      for (const { side, hinge } of leaves) {
        const targetRot = blocked ? 0 : -side * Math.PI * .48;
        hinge.rotation.y = lerp(hinge.rotation.y, targetRot, Math.min(1, dt * 7));
      }
      guide.pose({ kind: 'signal', time: t, motion: 1, phase: blocked ? 0 : 2.5 });
    }

    for (const [id, mesh] of targetMeshes) {
      mesh.visible = !team.brokenTargets.has(id) && Math.abs(mesh.position.z - focus.z) < 135;
      if (mesh.visible && mesh.geometry !== props.iceSpireGeo) {
        mesh.rotation.y = t * 1.7 + id;
        mesh.position.y = 1.12 + Math.sin(t * 2.8 + id) * .18;
      }
    }
    for (const [id, grp] of fishMeshes) {
      grp.visible = !team.caughtFishes.has(id) && Math.abs(grp.position.z - focus.z) < 120;
      if (grp.visible) {
        grp.position.y = WATER_LEVEL + .18 + Math.sin(t * 3.5 + id) * .08;
        grp.rotation.y = Math.sin(t * 5 + id) * .28;
      }
    }
    for (const bv of boostVisuals) {
      const vis = Math.abs(bv.g.z - focus.z) < 130;
      bv.grp.visible = vis;
      if (!vis) continue;
      for (let k = 0; k < 3; k++) {
        const phase = (t * 2.2 + k / 3) % 1;
        bv.chevrons[k].position.z = -1.6 + phase * 3.4;
        bv.chevrons[k].scale.setScalar(.68 + Math.sin(phase * Math.PI) * .42);
      }
    }

    for (const rv of rescueVisuals) {
      const rescued = team.rescuedIds.has(rv.r.id);
      rv.g.visible = !rescued && Math.abs(rv.r.z - focus.z) < 135;
      if (rv.g.visible) {
        rv.ring.scale.setScalar(1 + .14 * Math.sin(t * 5.2));
        rv.beacon.rotation.y = t * 1.5;
        rv.cross.rotation.y = t * 2.2;
        rv.cross.position.y = 3.15 + Math.sin(t * 3.6) * .28;
        rv.bird.left.rotation.z = -.52 - .36 * Math.sin(t * 7.5);
        rv.bird.right.rotation.z = .52 + .36 * Math.sin(t * 7.5);
      }
    }

    const cPickups = isBoss ? map.canyonPickupsNear(focus.z - 15, focus.z + 105) : [];
    for (let i = 0; i < canyonPool.length; i++) {
      const p = cPickups[i], mesh = canyonPool[i];
      if (!p || team.brokenTargets.has(p.id) || team.caughtFishes.has(p.id)) { mesh.visible = false; continue; }
      mesh.visible = true;
      mesh.geometry = p.kind === 'fish' ? props.fishGeo : (p.kind === 'crate' ? props.crateGeo : props.krillGeo);
      mesh.position.set(p.x, p.kind === 'fish' ? WATER_LEVEL + .20 : 1.15 + Math.sin(t * 3 + i) * .18, p.z);
      mesh.rotation.y = t * 1.9 + i;
      mesh.scale.setScalar(p.kind === 'crate' ? .92 : 1.05);
    }

    // 3. Animate Active Observed Team's Penguins with Silky Continuous Pose Blending
    const poseLerp = snapCamera ? 1 : Math.min(1, dt * 11.5);
    for (const a of activeActors) {
      const m = a.member, p = a.penguin;
      p.root.visible = !m.dead && !m.tutStandby;
      if (m.dead || m.tutStandby) continue;
      const inWater = m.terrain === 'water' && !m.airborne;
      a.slideBlend = lerp(a.slideBlend, (!inWater && (m.sliding || m.airborne)) ? 1 : 0, poseLerp);
      a.swimBlend = lerp(a.swimBlend, inWater ? 1 : 0, poseLerp);
      const prone = Math.max(a.slideBlend, a.swimBlend);
      a.visualY = lerp(a.visualY, (inWater ? -.12 : (.30 - a.slideBlend * .05)) + (m.y || 0), m.airborne ? Math.min(1, dt * 22) : poseLerp);
      p.root.position.set(m.x, a.visualY, m.z);
      p.root.rotation.y = m.heading;
      // Ground indicator halo tracks ground smoothly + breathes organically!
      a.ring.position.y = .06 - (m.y || 0);
      a.ring.scale.setScalar(clamp(1 - (m.y || 0) * .08, .45, 1));
      if (a.ringMat?.uniforms?.uTime) a.ringMat.uniforms.uTime.value = t;
      // Dynamic wet-feather sheen: saturates quickly in water, dries smoothly on ice/deck!
      a.wetness = lerp(a.wetness, inWater ? 1.0 : 0.0, Math.min(1, dt * (inWater ? 3.2 : .42)));
      p.setWetness?.(a.wetness);

      const walkBob = .08 * Math.sin(t * 10 + m.slot) * (m.moving ? 1 : .15);
      const jumpPitch = m.airborne ? clamp(-(m.vy || 0) * .055, -.42, .38) : 0;
      p.torso.rotation.x = lerp(walkBob, inWater ? 1.16 : 1.24, prone) + jumpPitch;
      // Smooth bank lean into turn (+vx = screen-left -> tilt left!)
      const targetBank = prone > .25
        ? clamp(m.vx * .045, -.38, .38)
        : Math.sin(t * 9 + m.slot) * (m.moving ? .10 : .02);
      a.bankAngle = lerp(a.bankAngle, targetBank, poseLerp);
      p.torso.rotation.z = a.bankAngle;
      const flap = Math.sin(t * (inWater ? 11 : 7) + m.slot) * lerp(.22, .65, a.swimBlend);
      p.left.rotation.z = -.32 - flap - a.slideBlend * .18;
      p.right.rotation.z = .32 + flap + a.slideBlend * .18;
      p.setOilOpacity(m.oil / 100);

      const showAura = m.ultActive > 0 || t < m.furyUntil || t < team.wardUntil || t < m.invulnUntil;
      a.aura.visible = showAura && !(m.ultActive > 0 && m.hero.ult.id === 'frost_aegis');
      if (a.aura.visible) {
        a.auraMat.uniforms.uTime.value = t;
        a.auraMat.uniforms.uColor.value.set(t < m.furyUntil ? '#ff5530' : (t < team.wardUntil ? '#ffe468' : m.hero.ult.color));
      }
      a.blades.visible = m.ultActive > 0 && (m.species === 'chinstrap' || m.species === 'macaroni');
      if (a.blades.visible) a.blades.rotation.y = t * 8.5;
    }

    // Update soft feathered spray / bubble / mist / mag-rail spark plume behind focus penguin
    const emitSpray = !focus.dead && !focus.airborne && (focus.sliding || focus.terrain === 'water') && focus.moving;
    sprayUni.uTime.value = t;
    sprayUni.uActive.value = lerp(sprayUni.uActive.value, emitSpray ? 1 : 0, Math.min(1, dt * 10));
    sprayUni.uOrigin.value.set(focus.x, focus.terrain === 'water' ? -.04 : .36, focus.z);

    // 4-7. Sculpted Hero Boss + Real 3D Ribbon Snow/Wake Trails + Full-Roster Mature Combat VFX Engine!
    ribbonTrails.update(activeActors, t);
    const showBossModel = team.inBoss && (isBoss || focus.z > bossStart - 105);
    bossVisual.root.visible = showBossModel;
    if (showBossModel) bossVisual.update(team.boss, t);
    else for (const pl of (bossVisual.lights || [])) pl.intensity = 0;
    vfxEngine.update({ team, blueActors: activeActors, isBoss: team.inBoss, t, dt });

    // 8. Cinema Action Third-Person Chase Camera (Dynamic Carve Roll + Trauma Impact Shake + Adaptive FOV!)
    camTrauma = Math.max(0, camTrauma - dt * 1.65);
    chromaPulse = Math.max(0, chromaPulse - dt * 1.85);
    const traumaSq = camTrauma * camTrauma;
    const shakeX = (Math.sin(t * 58) * .38 * traumaSq) + (focus.damageFlash > 0 ? Math.sin(t * 55) * .22 * (focus.damageFlash / .3) : 0);
    const shakeY = Math.cos(t * 47) * .24 * traumaSq;
    // On narrow screens leave a clear stretch of ice between the penguin and the touch dock.
    const narrow = clamp((1.0-camera.aspect)*1.75,0,1);
    const short = clamp((510-canvas.clientHeight)/170,0,1);
    const clearance = Math.max(narrow,short);
    const camBack = (isBoss ? 11.6 : (focus.airborne ? 10.2 : 8.5)) + clearance * 2.2;
    const camHeight = (isBoss ? 5.7 : (4.35 + (focus.y || 0) * .68)) + narrow * .64;
    const camAlpha = snapCamera ? 1 : Math.min(1, dt * 8.0);
    let targetCamX = focus.x * (isBoss ? .74 : .86) + shakeX;
    if (!isBoss) {
      const backLane = map.laneAt(Math.max(0, focus.z - camBack));
      targetCamX = clamp(targetCamX, backLane.x - backLane.halfWidth + 1.6, backLane.x + backLane.halfWidth - 1.6);
    }
    camPos.lerp(tmpVec.set(targetCamX, camHeight + shakeY + (focus.terrain === 'water' && !focus.airborne ? -.22 : 0), focus.z - camBack), camAlpha);
    camera.position.copy(camPos);

    camRoll = lerp(camRoll, clamp(-focus.vx * .0052, -.045, .045), Math.min(1, dt * 6.5));
    camera.up.set(Math.sin(camRoll), Math.cos(camRoll), 0);

    camLook.lerp(tmpVec.set(isBoss ? lerp(focus.x, team.boss.x, .36) : focus.x * .9, isBoss ? 2.65 : (1.52 + (focus.y || 0) * .45), isBoss ? team.boss.z - 2.0 : focus.z + 18), snapCamera ? 1 : Math.min(1, dt * 8.5));
    snapCamera = false;
    camera.lookAt(camLook);

    const isFast = focus.sliding || focus.airborne || t < focus.boostUntil || focus.ultActive > 0;
    const targetFov = (focus.airborne ? 72 : (t < focus.boostUntil ? 69 : (focus.sliding ? 65 : (isBoss ? 62 : 58)))) + narrow*8 + short*2;
    if (Math.abs(camera.fov - targetFov) > .05) {
      camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 5.2));
      camera.updateProjectionMatrix();
    }

    // 9. Dynamic Polar Sun Arc, Sky, Alpine Range, Real-Time Water Reflection & Ultra Depth PostFX!
    const sunElev = seg.id === 0 ? 30 : (seg.id === 2 ? 22 : 48);
    sun.position.set(focus.x - 28, sunElev, focus.z + (seg.id === 0 ? 34 : -26));
    sun.target.position.set(focus.x, 0, focus.z + 12);
    rim.position.set(focus.x + 26, 22, focus.z + 36); rim.target.position.set(focus.x, 0, focus.z + 12);
    scene.environmentIntensity = isGlobal ? (biomeIdx === 3 ? .54 : (biomeIdx === 2 ? .58 : (biomeIdx === 4 ? .76 : (biomeIdx === 5 ? .82 : .70)))) : lerp(.68 - .22 * storm, .42, aurora);
    range(true, focus.z, storm);
    sky(true, t, aurora, scene.background, camera.aspect, seg.id === 0 ? .04 : -.08, storm);
    seaClock.value = t;
    seaUni.uSeaTime.value = t;
    const focusLane = map.laneAt(focus.z);
    seaUni.uLaneX.value = isBoss ? 0 : focusLane.x;
    seaUni.uHalfW.value = isBoss ? 7.0 : focusLane.halfWidth;
    if (seaClock.weather) seaClock.weather.value = storm;
    if (seaClock.oilView) seaClock.oilView.value = 1;

    // Update decaying dynamic combat point lights!
    for (const pl of dynLights) {
      if (pl.userData.life > 0) {
        pl.userData.life = Math.max(0, pl.userData.life - dt);
        pl.intensity = pl.userData.peak * (pl.userData.life / pl.userData.maxLife);
      } else pl.intensity = 0;
    }

    // Auto-FPS Guard: smoothly step down only after sustained >3.2s stalls below ~18fps
    frameSeq++;
    // The physics clock caps dt at 50 ms. Use wall time to detect sustained rendering stalls.
    const paintTime=performance.now();
    const gap=paintTime-lastPaint;
    lastPaint=paintTime;
    const realMs=gap>0&&gap<300?Math.min(150,gap):16.67;
    smoothFrameMs = smoothFrameMs * 0.92 + realMs * 0.08;
    if (activeQuality !== 'low' && smoothFrameMs > 56) {
      slowStreak += dt;
      if (slowStreak > 3.2) {
        slowStreak = 0;
        const down = { ultra: 'high', high: 'medium', medium: 'low' };
        applyQuality(down[activeQuality] || 'low');
      }
    } else {
      slowStreak = Math.max(0, slowStreak - dt);
    }
    if (activeQuality === 'medium' && renderer?.shadowMap && (frameSeq & 1) === 0) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Ultra Real-Time Planar Mirror Water Reflection Pass (global ocean maps!)
    const useRefl = activeQuality === 'ultra' && isGlobal && Boolean(renderer);
    seaUni.uReflMix.value = useRefl ? (biomeIdx === 3 ? .55 : (biomeIdx === 5 ? .62 : .68)) : 0;
    if (useRefl) {
      reflCam.fov = camera.fov;
      reflCam.aspect = camera.aspect;
      reflCam.near = camera.near;
      reflCam.far = camera.far;
      reflCam.position.set(camera.position.x, 2 * WATER_LEVEL - camera.position.y, camera.position.z);
      reflCam.up.set(camera.up.x, -camera.up.y, camera.up.z);
      reflCam.lookAt(camLook.x, 2 * WATER_LEVEL - camLook.y, camLook.z);
      reflCam.updateMatrixWorld();
      reflCam.updateProjectionMatrix();
      reflMatrix.multiplyMatrices(reflCam.projectionMatrix, reflCam.matrixWorldInverse);
      const prevTarget = renderer.getRenderTarget();
      const prevShadow = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      waterPlane.visible = false; snowField.visible = false; sprayMesh.visible = false;
      renderer.setRenderTarget(reflRT);
      renderer.clear();
      renderer.render(scene, reflCam);
      waterPlane.visible = true; snowField.visible = true; sprayMesh.visible = true;
      renderer.shadowMap.autoUpdate = prevShadow;
      renderer.setRenderTarget(prevTarget);
    }

    // Compute projected sun screen position for Screen-Space Volumetric God Rays & Anamorphic Flare!
    const sunDirX = biomeIdx === 4 ? .14 : (biomeIdx === 3 ? 0 : -.32);
    const sunDirY = biomeIdx === 4 ? .15 : (biomeIdx === 3 ? .42 : .24);
    tmpVec.set(camera.position.x + sunDirX * 140, camera.position.y + sunDirY * 140, camera.position.z + 140);
    tmpVec.project(camera);
    const sunScreen = [tmpVec.x * .5 + .5, tmpVec.y * .5 + .5];
    const sunInFront = tmpVec.z < 1 && sunScreen[0] > -.25 && sunScreen[0] < 1.25 && sunScreen[1] > -.1 && sunScreen[1] < 1.2;
    const sunVis = sunInFront ? (biomeIdx === 5 ? .35 : (biomeIdx === 3 ? .25 : .92)) : 0;

    const speedFX = (t < focus.boostUntil ? .92 : (focus.sliding && focus.moving ? .36 : 0)) + (focus.ultActive > 0 ? .55 : 0) + (focus.bossCatchup ? .85 : 0);
    const frostFX = chillActive ? .92 : (seg.id === 3 ? .38 + windInfo.strength * .34 : 0);
    const furyFX = (t < focus.furyUntil ? .85 : 0) + (isBoss && team.boss.phase >= 3 ? .25 : 0);
    const isUltra = activeQuality === 'ultra';
    const rayCol = biomeIdx === 4 ? '#ffba66' : (biomeIdx === 2 ? '#ffe48a' : (biomeIdx === 3 ? '#58e8ff' : (biomeIdx === 5 ? '#9ce0ff' : '#fff0c4')));

    postFX.render(scene, camera, {
      enabled: activeQuality !== 'low',
      lite: activeQuality === 'medium',
      ultra: isUltra,
      ssao: isUltra ? .72 : 0,
      godRays: isUltra ? (biomeIdx === 4 ? .42 : (biomeIdx === 1 || biomeIdx === 2 ? .58 : (biomeIdx === 5 ? .35 : .42))) : 0,
      sunScreen, sunVis, rayColor: rayCol,
      flare: (isUltra || activeQuality === 'high') ? (biomeIdx === 4 ? .34 : (biomeIdx === 3 ? .55 : (biomeIdx === 1 ? .36 : .22))) : 0,
      rainLens: (biomeIdx === 5 && (isUltra || activeQuality === 'high')) ? .65 : 0,
      dof: isUltra ? .38 : 0,
      near: camera.near, far: camera.far,
      bloom: biomeIdx === 3 ? .58 : (biomeIdx === 4 ? .34 : (biomeIdx === 5 ? .46 : (biomeIdx === 1 ? .34 : (biomeIdx === 2 ? .38 : (isBoss ? .56 : (seg.id === 2 ? .52 : (seg.id === 0 ? .44 : .38))))))),
      threshold: biomeIdx === 3 ? .74 : (biomeIdx === 4 ? .86 : (biomeIdx === 5 ? .78 : (biomeIdx === 2 ? .84 : (biomeIdx === 1 ? .88 : (isBoss ? .74 : (seg.id === 2 ? .72 : (seg.id === 0 ? .84 : .84))))))),
      exposure: biomeIdx === 3 ? 1.08 : (biomeIdx === 4 ? 1.02 : (biomeIdx === 5 ? 1.04 : (biomeIdx === 1 ? 0.98 : (biomeIdx === 2 ? 0.94 : (isBoss ? 1.08 : (seg.id === 2 ? 1.02 : 1.07)))))),
      warmth: biomeIdx === 1 ? .18 : (biomeIdx === 2 ? .22 : (biomeIdx === 4 ? .30 : (biomeIdx === 5 ? -.06 : (biomeIdx === 3 ? -.10 : (isBoss && team.boss.purified ? .26 : (seg.id === 0 ? .28 : (seg.id === 2 ? .18 : .04))))))),
      vignette: focus.damageFlash > 0 ? .36 : (biomeIdx === 3 ? .28 : (biomeIdx === 2 ? .20 : (isBoss ? .22 : .16))),
      chroma: chromaPulse * .95,
      frost: clamp(frostFX, 0, 1),
      fury: clamp(furyFX, 0, 1),
      speed: clamp(speedFX, 0, 1),
      time: t,
    });
  }

  function dispose() {
    if (renderer?.setPixelRatio) {
      renderer.setPixelRatio(prevDpr);
      postFX?.resize?.(canvas.clientWidth || 1280, canvas.clientHeight || 720, prevDpr);
    }
    if (renderer?.shadowMap) {
      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.shadowMap.needsUpdate = true;
    }
    reflRT.dispose();
    ownedEnv?.dispose?.();
    for (const pl of (bossVisual.lights || [])) scene.remove(pl);
    bossVisual.dispose();
    heroOrca.dispose();
    landmarks.dispose();
    richBg.dispose();
    frontCourse.dispose();
    vfxEngine.dispose();
    ribbonTrails.dispose();
    fieldWorkers.dispose?.();
    const extraMats = new Set();
    const collectDispose = grp => grp.traverse(o => {
      o.geometry?.dispose?.();
      if (o.material && !ownedMats.includes(o.material)) extraMats.add(o.material);
    });
    collectDispose(bankGroup);
    collectDispose(canyonGroup);
    collectDispose(tankerRoot);
    for (const m of extraMats) m?.dispose?.();
    for (const g of ownedGeos) g?.dispose?.();
    for (const m of ownedMats) m?.dispose?.();
    seaTex.dispose(); snowTex.dispose(); oilTex.dispose();
    brashMesh.dispose();
  }

  return {
    render, resize, projectToScreen, onEvent, setWatchTarget, setSim,
    setQuality: applyQuality,
    getQuality: () => activeQuality,
    getWatchTarget: () => ({ teamId: watchTeam, slotIndex: watchSlot }),
    dispose,
  };
}
