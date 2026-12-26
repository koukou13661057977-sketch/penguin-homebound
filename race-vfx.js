// Mature-game-grade 3v3 Polar Landmarks & Full-Roster 3D Combat VFX Engine:
// 1. Landmarks: Towering Natural Glacial Ice Arches (with hanging icicles), Polar Tracked Snowcat + Radar Camp,
//    Rotating Offshore Maritime Beacons, Blacktide Offshore Flare Rig with animated flames, Blizzard Guide Towers,
//    and cheering coastal Penguins + breathing Weddell Seals!
// 2. Combat VFX: Trail-winged Ice Shards / Homing Spears / Fiery Meteors / Crescent Blades, 8-shard Impact Bursts,
//    6m Sculpted 3D Ice Hammer Slam, Helical High-Pressure Hydro Beam, Orca Water Plumes, 8 Unique Hero Ult VFX
//    (Mach Cone, Honeycomb Frost Aegis, Crescent Blades, Tri-Curtain Aurora, Fire Plume, Treasure Vortex,
//    Golden Resonance Mandala, Hydro Tornado), All 16 Card Cast VFX (including soaring Violet Curse Comets!),
//    and Upgraded Boss Tactical Telegraph Shaders + 3D Wave/Net Walls with Green Safe-Gap Beacons!

import * as THREE from './vendor/three.module.js';
import { createMeshKit, createKitMaterial } from './polar-art.js?v=4.0.0-release';
import { createFresnelMat } from './race-boss-models.js?v=4.0.0-release';
import { WATER_LEVEL } from './hazard-scene.js?v=4.0.0-release';

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

// --- 1. Sculpted Glacial Natural Arch Bridge (craggy asymmetrical Antarctic rock-ice strata + thick snow crown + double icicle curtain!) ---
function buildGlacialArchMesh(span, archHeight, thickness, mat, icicleMat) {
  const grp = new THREE.Group();
  const k = createMeshKit();
  const F_ICE = [.24, .10, 0], F_SNOW = [.84, .03, 0];
  const half = span * .5;
  const segU = 32, segV = 14;
  k.grid(segU, segV, (u, v) => {
    const a = u * Math.PI;
    const phi = v * Math.PI * 2;
    // Asymmetrical craggy natural glacial span (organic angular arch, NOT a smooth pipe!)
    const skew = Math.sin(a * 2) * .12 + Math.sin(a * 3) * .06;
    const cx = Math.cos(a) * half * (1 + .06 * Math.sin(a * 4));
    const cy = Math.pow(Math.sin(a), .82) * archHeight + skew * archHeight + .4;
    const taper = 1.85 - 1.05 * Math.pow(Math.sin(a), .72); // massive cliff roots tapering to craggy ridge
    // Sharp glacial facet striations along the arch!
    const facet = 1 + .26 * Math.sin(a * 11 + Math.cos(phi * 3)) + .16 * Math.cos(phi * 5 + a * 7);
    const rx = thickness * taper * facet * (.82 + .35 * Math.abs(Math.sin(phi)));
    const rz = thickness * 1.65 * taper * (1 + .22 * Math.sin(a * 9 - phi * 2));
    const nx = Math.cos(a), ny = Math.sin(a);
    const px = cx + nx * Math.cos(phi) * rx;
    const py = cy + ny * Math.cos(phi) * rx + (Math.cos(phi) * ny > .35 ? .45 * Math.sin(a * 8) : 0);
    const pz = Math.sin(phi) * rz;
    const up = Math.cos(phi) * ny;
    const isTopSnow = up > .24;
    const col = isTopSnow ? '#f3fbfe' : (up < -.18 ? '#12648c' : (Math.sin(a * 17 + phi * 4) > .3 ? '#8be4fa' : '#35a5cc'));
    return [px, py, pz, col, isTopSnow ? F_SNOW : F_ICE];
  }, { wrapV: true });
  // Massive tiered glacier buttresses & jagged crystal spurs at both bases
  for (const s of [-1, 1]) {
    k.ball([s * (half + 1.5), 1.8, 0], [4.5, 4.6, 5.4], '#5bc4e6', F_ICE, 12, 8);
    k.ball([s * (half + 1.2), 4.6, -.6], [3.9, 1.8, 4.6], '#f4fbfe', F_SNOW, 10, 6);
    k.rod([s * (half - 1.2), .2, -2.4], [s * (half - 2.1), 5.6, -2.1], 1.15, .18, '#7adcf7', 6, F_ICE);
    k.rod([s * (half - .8), .2, 2.5], [s * (half - 1.6), 4.8, 2.3], .95, .14, '#bcefff', 6, F_ICE);
  }
  const archMesh = new THREE.Mesh(k.build(), mat);
  archMesh.castShadow = true; archMesh.receiveShadow = true;
  grp.add(archMesh);

  // Double staggered curtains of crystalline hanging icicles beneath the craggy arch crown!
  const ik = createMeshKit();
  for (let i = 4; i <= 20; i++) {
    const a = (i / 24) * Math.PI;
    const ix = Math.cos(a) * (half - thickness * .72);
    const iy = Math.pow(Math.sin(a), .82) * (archHeight - thickness * .35) + .2;
    for (const row of [-1.25, 1.15]) {
      const iz = row + Math.sin(i * 3.1) * .45;
      const len = 1.2 + Math.abs(Math.sin(i * 2.3 + row)) * 2.4;
      ik.rod([ix, iy, iz], [ix, iy - len, iz], .14 + (i % 3) * .04, .012, (i + (row > 0 ? 1 : 0)) % 2 ? '#8ce8ff' : '#e6fbff', 6, [.08, .12, .05]);
    }
  }
  const icMesh = new THREE.Mesh(ik.build(), icicleMat);
  grp.add(icMesh);
  return grp;
}

// --- 2. Polar Tracked Snowcat Vehicle + Dome Expedition Tent + Weather Radar ---
function buildSnowcatCamp(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_RED = [.34, .16, 0], F_STEEL = [.28, .82, 0], F_RUB = [.76, .04, 0];
  const F_GLASS = [.06, .38, 0], F_WARM = [.14, .06, 1.85], F_TENT = [.56, .06, 0];
  // Tracked Antarctic Snowcat (facing +Z)
  for (const s of [-1, 1]) {
    k.bevelBox([s * 1.15, .52, 0], [.62, .86, 4.25], .16, '#1a232b', F_RUB);
    for (let w = -1.5; w <= 1.5; w += .75) {
      k.rod([s * 1.15, .48, w], [s * 1.48, .48, w], .26, .26, '#e66c28', 10, F_STEEL);
    }
  }
  // Insulated orange cab + cargo bed + slanted windshield + twin warm headlights + roof rack
  k.bevelBox([0, 1.38, .45], [2.15, 1.35, 2.35], .16, '#e85a24', F_RED);
  k.bevelBox([0, 1.18, -1.25], [2.25, .92, 1.85], .12, '#eef6fa', [.46, .08, 0]);
  k.bevelBox([0, 1.56, 1.64], [1.75, .64, .08], .02, '#102e42', F_GLASS, [-.18, 0, 0]);
  for (const s of [-1, 1]) {
    k.ball([s * .76, 1.05, 1.66], .16, '#fff0b2', F_WARM, 8, 6);
    k.bevelBox([s * 1.08, 1.56, .52], [.08, .58, 1.25], .02, '#102e42', F_GLASS);
  }
  // Expedition Dome Tent & Cargo Drums beside snowcat
  k.ball([3.8, .05, -1.4], [2.1, 1.65, 2.1], (u, v) => Math.sin(u * Math.PI * 10) > 0 ? '#f07428' : '#f4fafd', F_TENT, 16, 10);
  k.bevelBox([3.8, .65, .62], [.95, 1.18, .22], .06, '#1c3648', F_STEEL);
  k.crate([-2.4, .52, -1.2], [1.2, .95, 1.2], '#c89252', '#203c4e');
  // Radar mast
  k.rod([2.4, 0, 2.2], [2.4, 4.4, 2.2], .14, .09, '#dceaf2', 10, F_STEEL);
  const baseMesh = new THREE.Mesh(k.build(), kitMat);
  baseMesh.castShadow = true; baseMesh.receiveShadow = true;
  g.add(baseMesh);

  // Spinning radar dish atop mast
  const dk = createMeshKit();
  dk.lathe([[0, .05], [.18, .65], [.36, 1.05]], 14, '#f2f9fc', F_STEEL, { rot: [Math.PI / 2, 0, 0] });
  dk.rod([0, 0, 0], [0, 0, .75], .05, .03, '#e86824', 6, F_STEEL);
  const dish = new THREE.Mesh(dk.build(), kitMat);
  dish.position.set(2.4, 4.55, 2.2);
  g.add(dish);
  return { root: g, spinner: dish };
}

// --- 3. Offshore Maritime Beacon Buoy / Blizzard Guide Lighthouse Tower ---
function buildBeaconTower(kitMat, tall = false) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.28, .82, 0], F_GLOW = [.12, .06, 2.2];
  const h = tall ? 8.6 : 5.4;
  k.lathe([[0, 1.85], [.55, 1.95], [1.1, 1.45]], 14, '#e65428', F_STEEL);
  for (const [cx, cz] of [[-.85, -.85], [.85, -.85], [.85, .85], [-.85, .85]]) {
    k.rod([cx, 1.0, cz], [cx * .36, h, cz * .36], .09, .06, '#f4fafd', 6, F_STEEL);
  }
  for (let i = 1; i <= 3; i++) {
    const f = i / 4, y = 1.0 + f * (h - 1.0), r = lerp(1.15, .48, f);
    k.ring([0, y, 0], [0, 1, 0], r, r, .07, i % 2 ? '#e65428' : '#f4fafd', 12, 4, F_STEEL);
  }
  k.bevelBox([0, h + .25, 0], [1.15, .42, 1.15], .08, '#1e394c', F_STEEL);
  k.ball([0, h + .85, 0], .42, '#ffcf54', F_GLOW, 12, 8);
  const m = new THREE.Mesh(k.build(), kitMat);
  m.castShadow = true; g.add(m);

  // Soft feathered volumetric lighthouse beam shader (zero hard white cones blocking the sky!)
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#ffe284') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; varying vec3 vN, vV; void main(){ float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0); float edge = pow(ndv, 1.6); float uy = clamp(vUv.y, 0.0001, 1.0); float fade = pow(uy, 1.9) * smoothstep(0.02, 0.25, 1.0 - uy) * smoothstep(0.02, 0.16, uy); gl_FragColor = vec4(uColor, edge * fade * 0.26); }`,
  });
  const beamGeo = new THREE.ConeGeometry(1.45, 11.5, 16, 1, true);
  beamGeo.translate(0, -5.75, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, h + .85, 0);
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat); beamB.rotation.y = Math.PI;
  beamPivot.add(beamA, beamB);
  g.add(beamPivot);
  return { root: g, spinner: beamPivot, disposeExtra: () => { beamGeo.dispose(); beamMat.dispose(); } };
}

// --- 4. Blacktide Offshore Flare Drilling Rig (Segment 2 opposite Tanker!) ---
function buildOffshoreFlareRig(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.32, .80, 0], F_RUST = [.66, .34, 0], F_ORANGE = [.36, .14, 0], F_GLOW = [.12, .06, 2.2];
  // 4 inclined jacket legs rising from sea
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.rod([sx * 6.2, -1.5, sz * 6.2], [sx * 4.8, 6.2, sz * 4.8], .75, .58, '#203848', 10, F_STEEL);
    k.rod([sx * 5.6, 2.5, sz * 5.6], [-sx * 5.2, 5.8, sz * 5.2], .22, .22, '#344f62', 6, F_STEEL, false);
  }
  // Main offshore steel platform + twin crude tanks + living cabin
  k.bevelBox([0, 6.6, 0], [12.5, 1.35, 12.5], .22, '#243e50', F_STEEL);
  k.bevelBox([0, 7.35, 0], [12.8, .22, 12.8], .06, '#e67228', F_ORANGE);
  k.rod([-3.2, 7.4, -2.2], [-3.2, 10.6, -2.2], 2.1, 2.1, '#a6342a', 16, F_RUST);
  k.ball([-3.2, 10.6, -2.2], [2.1, .75, 2.1], '#c84232', F_RUST, 14, 8);
  k.bevelBox([2.8, 9.2, -2.5], [4.4, 3.2, 4.6], .16, '#ebf4f8', [.44, .1, 0]);
  for (const px of [1.6, 2.8, 4.0]) k.porthole([px, 9.5, -.16], [0, 0, 1], .32, '#c29a4c', '#ffe49e', 1.6, 8);
  // Towering angled gas flare boom!
  for (const s of [-1, 1]) {
    k.rod([s * 1.1, 7.4, 3.2], [s * .35, 20.5, 7.5], .16, .10, '#f2b82c', 6, F_STEEL);
  }
  k.rod([0, 7.4, 4.2], [0, 20.8, 7.8], .24, .18, '#283d4c', 8, F_STEEL);
  const rigMesh = new THREE.Mesh(k.build(), kitMat);
  rigMesh.castShadow = true; g.add(rigMesh);

  // Animated Multi-Tongue Sculpted HDR Industrial Flare Flame + Rising Dark Smoke Plume!
  const flameMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime; varying float vH;
      void main() {
        vH = clamp(position.y / 4.6, 0.0, 1.0);
        vec3 p = position;
        p.x += sin(uTime * 11.0 + position.y * 2.1) * 0.42 * vH;
        p.z += cos(uTime * 9.5 + position.y * 1.9) * 0.42 * vH;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying float vH;
      void main() {
        vec3 col = mix(vec3(1.0, 0.96, 0.72), mix(vec3(1.0, 0.48, 0.08), vec3(0.75, 0.14, 0.04), smoothstep(0.35, 0.9, vH)), smoothstep(0.0, 0.45, vH));
        float a = (1.0 - smoothstep(0.55, 1.0, vH)) * smoothstep(0.0, 0.12, vH) * 0.92;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const flameGeo = new THREE.SphereGeometry(1, 14, 12);
  flameGeo.scale(1.15, 2.35, 1.15);
  flameGeo.translate(0, 2.2, 0);
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#1b242c', transparent: true, opacity: .45, depthWrite: false });
  const smokeGeo = new THREE.SphereGeometry(1, 10, 8);
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 20.8, 7.8);
  flameGroup.userData.mat = flameMat;
  const f1 = new THREE.Mesh(flameGeo, flameMat);
  const f2 = new THREE.Mesh(flameGeo, flameMat); f2.position.set(.45, .3, -.2); f2.scale.set(.68, .85, .68);
  const f3 = new THREE.Mesh(flameGeo, flameMat); f3.position.set(-.42, .15, .35); f3.scale.set(.62, .78, .62);
  const s1 = new THREE.Mesh(smokeGeo, smokeMat); s1.position.set(.3, 5.2, -.4); s1.scale.set(1.6, 1.2, 1.6);
  const s2 = new THREE.Mesh(smokeGeo, smokeMat); s2.position.set(.9, 7.4, -1.1); s2.scale.set(2.3, 1.6, 2.3);
  flameGroup.add(f1, f2, f3, s1, s2);
  g.add(flameGroup);
  return { root: g, flame: flameGroup, disposeExtra: () => { flameGeo.dispose(); flameMat.dispose(); smokeGeo.dispose(); smokeMat.dispose(); } };
}

// --- 5. Coastal Weddell Seals (resting on scenic ice ledges!) ---
function buildCoastalSeal(kitMat) {
  const k = createMeshKit();
  const F_FUR = [.56, .06, 0];
  k.lathe([[-1.35, .14, .12], [-.75, .44, .34], [.05, .56, .42], [.78, .42, .34], [1.22, .24, .22], [1.46, .08, .08]], 16,
    (u, v, lp) => (Math.sin(lp[0] * 6 + lp[1] * 4) > .35 ? '#cfdbe2' : (-Math.cos(u * Math.PI * 2) > 0 ? '#4e5e6c' : '#b8c8d2')),
    F_FUR, { rot: [Math.PI / 2, 0, 0], center: [0, .34, 0] });
  k.ball([0, .46, 1.48], [.24, .20, .26], '#5a6b7a', F_FUR, 10, 8);
  for (const s of [-1, 1]) {
    k.ball([s * .14, .52, 1.66], .045, '#0e141c', [.08, .1, 0], 6, 4);
    k.pill([s * .52, .18, .48], [.26, .08, .18], '#3b4a58', F_FUR, { rot: [0, s * .4, 0] });
  }
  const m = new THREE.Mesh(k.build(), kitMat);
  m.castShadow = true;
  return m;
}

// --- 5b. 3v3 Ceremonial Starting Gantry with Live 3-2-1 Countdown Traffic Lights & Dual Team Flags! ---
function buildStartGantry(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.26, .82, 0], F_WHITE = [.42, .10, 0], F_BLUE = [.32, .14, .4], F_RED = [.32, .14, .4];
  const half = 10.6;
  for (const s of [-1, 1]) {
    k.bevelBox([s * half, .55, 0], [2.2, 1.1, 2.5], .14, '#1b3546', F_STEEL);
    k.rod([s * (half - .2), .9, -.4], [s * (half - .4), 8.8, -.2], .26, .18, '#eaf5fa', 10, F_STEEL);
    k.rod([s * (half + .2), .9, .4], [s * (half + .0), 8.8, .2], .26, .18, '#cfe4ee', 10, F_STEEL);
    for (let lv = 1; lv <= 5; lv++) {
      k.rod([s * (half - .2), .9 + lv * 1.45, -.35], [s * (half + .2), .9 + lv * 1.45, .35], .07, .07, s > 0 ? '#36c4ff' : '#ff5268', 6, F_STEEL);
    }
    // Dual waving team banners atop gantry!
    k.rod([s * half, 8.7, 0], [s * half, 11.6, 0], .08, .05, '#dcebf2', 6, F_STEEL);
    k.grid(5, 3, (u, v) => [s * half - s * u * 2.4, 10.4 + (v - .5) * 1.15 * (1 - u * .45), Math.sin(u * 6) * .28, s > 0 ? '#28b8ff' : '#ff4d64', s > 0 ? F_BLUE : F_RED], { flip: s > 0 });
  }
  // Overhead scoreboard gantry beam & 3 traffic light pods (elevated for sweeping cinema framing!)
  k.bevelBox([0, 8.5, 0], [half * 2.04, .95, 1.15], .14, '#183042', F_STEEL);
  k.bevelBox([0, 8.5, -.60], [11.2, .48, .08], .02, '#eef7fb', F_WHITE);
  for (const lx of [-2.4, 0, 2.4]) {
    k.bevelBox([lx, 7.55, -.35], [1.15, 1.05, .75], .10, '#101d28', F_STEEL);
  }
  const baseMesh = new THREE.Mesh(k.build(), kitMat);
  baseMesh.castShadow = true; g.add(baseMesh);

  // Live 3-2-1 Countdown Lamps (red -> amber -> vivid emerald GO!)
  const lampGeo = new THREE.SphereGeometry(.38, 14, 10);
  const lamps = [-2.4, 0, 2.4].map(lx => {
    const mat = new THREE.MeshBasicMaterial({ color: '#ff3842' });
    const m = new THREE.Mesh(lampGeo, mat);
    m.position.set(lx, 7.55, -.75);
    g.add(m);
    return { m, mat };
  });
  return { root: g, lamps, disposeExtra: () => { lampGeo.dispose(); lamps.forEach(l => l.mat.dispose()); } };
}

// --- 5c. Frozen Glacier Waterfalls & Sunken Industrial Shipping Container Wrecks ---
function buildFrozenWaterfall(icicleMat) {
  const k = createMeshKit();
  const F_ICE = [.08, .12, .22];
  for (let i = -3; i <= 3; i++) {
    const x = i * .72 + Math.sin(i * 2.3) * .18;
    const h = 7.5 + Math.cos(i * 1.4) * 2.2;
    k.rod([x, h, 0], [x * 1.08, -.2, .55], .36 - Math.abs(i) * .03, .52, i % 2 ? '#8ce8ff' : '#d8f9ff', 7, F_ICE);
  }
  const m = new THREE.Mesh(k.build(), icicleMat);
  return m;
}

function buildSunkenContainer(kitMat) {
  const k = createMeshKit();
  const F_RUST = [.68, .36, 0], F_STEEL = [.34, .76, 0];
  k.bevelBox([0, .9, 0], [2.6, 2.4, 5.8], .12, '#a6422c', F_RUST, [.28, .42, .34]);
  for (let i = -2; i <= 2; i++) {
    k.bevelBox([0, .9, i * 1.1], [2.72, 2.1, .16], .02, '#7d2e1e', F_RUST, [.28, .42, .34]);
  }
  k.bevelBox([0, 2.1, 0], [2.7, .24, 5.9], .04, '#e6b834', F_STEEL, [.28, .42, .34]);
  const m = new THREE.Mesh(k.build(), kitMat);
  m.castShadow = true;
  return m;
}

// --- 5d. Ceremonial Aurora Brazier Pillar (lines approach to 1800m Boss Gate!) ---
function buildAuroraBrazier(kitMat) {
  const g = new THREE.Group();
  const k = createMeshKit();
  const F_STEEL = [.28, .82, 0], F_GLOW = [.12, .06, 2.0];
  k.bevelBox([0, .4, 0], [1.65, .8, 1.65], .12, '#1a3546', F_STEEL);
  k.rod([0, .75, 0], [0, 3.8, 0], .55, .36, '#cde6f2', 8, F_STEEL);
  k.ring([0, 3.85, 0], [0, 1, 0], .75, .75, .14, '#ffe068', 14, 5, F_GLOW);
  const base = new THREE.Mesh(k.build(), kitMat);
  g.add(base);
  const fMat = new THREE.MeshBasicMaterial({ color: '#58ffd8', transparent: true, opacity: .88, blending: THREE.AdditiveBlending, depthWrite: false });
  const fGeo = new THREE.OctahedronGeometry(.58, 1); fGeo.scale(1, 2.2, 1);
  const flame = new THREE.Mesh(fGeo, fMat); flame.position.y = 4.9;
  g.add(flame);
  return { root: g, flame, disposeExtra: () => { fGeo.dispose(); fMat.dispose(); } };
}

// --- 5e. Volumetric Polar Sun God Rays + Floating Celestial Aurora Motes ---
function buildAtmosphereFX(scene) {
  // Diagonal volumetric sunbeams piercing the Golden Dawn ice canyon (Seg 0)!
  const rayMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: .38 }, uColor: { value: new THREE.Color('#ffe4ad') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uOpacity; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        float across = sin(vUv.x * 3.14159);
        float softBand = 0.62 + 0.24 * sin(vUv.x * 8.5 + uTime * 0.30) + 0.14 * cos(vUv.x * 13.0 - uTime * 0.22);
        float vertical = smoothstep(0.0, 0.32, vUv.y) * (1.0 - smoothstep(0.64, 1.0, vUv.y));
        float a = pow(max(across, 0.0001), 2.35) * softBand * vertical * uOpacity * 0.82;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const rayGeo = new THREE.PlaneGeometry(36, 48);
  const rayGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(rayGeo, rayMat);
    r.position.set(-10 + i * 11, 18, 28 + i * 24);
    r.rotation.set(0, .18, -.42);
    rayGroup.add(r);
  }
  scene.add(rayGroup);

  // 260 Floating Luminous Aurora Motes drifting gracefully in the Boss Canyon!
  const moteCount = 260;
  const motePlane = new THREE.PlaneGeometry(.24, .24);
  const moteGeo = new THREE.InstancedBufferGeometry().copy(motePlane);
  const mSeeds = new Float32Array(moteCount * 4);
  for (let i = 0; i < mSeeds.length; i++) mSeeds[i] = Math.abs(Math.sin(i * 78.233 + 1.3) * 43758.5453) % 1;
  moteGeo.setAttribute('seed', new THREE.InstancedBufferAttribute(mSeeds, 4));
  const moteMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 seed; uniform float uTime;
      varying vec2 vUv; varying float vHue; varying float vAlpha;
      void main() {
        vUv = uv * 2.0 - 1.0;
        vHue = seed.w;
        vec3 ctr = modelMatrix[3].xyz;
        float x = mod(seed.x * 44.0 + sin(uTime * 0.5 + seed.w * 6.28) * 3.0 - ctr.x + 22.0, 44.0) - 22.0;
        float z = mod(seed.z * 62.0 - ctr.z + 31.0, 62.0) - 31.0;
        float y = 1.2 + mod(seed.y * 16.0 + uTime * (0.45 + seed.w * 0.65), 16.0);
        vec4 eye = viewMatrix * vec4(x + ctr.x, y, z + ctr.z, 1.0);
        float sz = 0.6 + 0.9 * (0.5 + 0.5 * sin(uTime * 3.2 + seed.x * 20.0));
        eye.xy += position.xy * sz;
        vAlpha = smoothstep(2.0, 7.0, -eye.z) * (1.0 - smoothstep(22.0, 32.0, max(abs(x), abs(z))));
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float uOpacity; varying vec2 vUv; varying float vHue; varying float vAlpha;
      void main() {
        float d = dot(vUv, vUv);
        if (d > 1.0) discard;
        vec3 col = mix(vec3(0.35, 1.0, 0.85), mix(vec3(0.58, 0.78, 1.0), vec3(1.0, 0.88, 0.48), step(0.7, vHue)), smoothstep(0.2, 0.7, vHue));
        gl_FragColor = vec4(col, (1.0 - d) * (1.0 - d) * vAlpha * uOpacity);
      }`,
  });
  const moteField = new THREE.Mesh(moteGeo, moteMat);
  moteField.frustumCulled = false;
  scene.add(moteField);

  return {
    update(focusX, focusZ, t, dawnAmt, auroraAmt) {
      rayGroup.visible = dawnAmt > .02;
      if (rayGroup.visible) {
        rayGroup.position.set(focusX, 0, focusZ);
        rayMat.uniforms.uTime.value = t;
        rayMat.uniforms.uOpacity.value = dawnAmt * .24;
      }
      moteField.visible = auroraAmt > .05;
      if (moteField.visible) {
        moteField.position.set(focusX, 0, focusZ + 14);
        moteMat.uniforms.uTime.value = t;
        moteMat.uniforms.uOpacity.value = auroraAmt * .92;
      }
    },
    dispose() { rayGeo.dispose(); rayMat.dispose(); motePlane.dispose(); moteGeo.dispose(); moteMat.dispose(); },
  };
}

// --- 5f. Real Persistent 3D Snow/Water Wake Ribbon Trails behind all 3 Blue Penguins! ---
export function createPenguinRibbonTrails(scene) {
  const N = 22;
  const trails = [0, 1, 2].map(idx => {
    const pos = new Float32Array(N * 2 * 3);
    const uvs = new Float32Array(N * 2 * 2);
    const indices = [];
    for (let i = 0; i < N; i++) {
      uvs[i * 4 + 0] = 0; uvs[i * 4 + 1] = i / (N - 1);
      uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = i / (N - 1);
      if (i < N - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#dff8ff') }, uBoost: { value: 0 }, uOpacity: { value: .68 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uBoost, uOpacity; varying vec2 vUv;
        void main(){
          float fade = pow(max(1.0 - vUv.y, 0.0001), 1.65) * smoothstep(0.0, 0.08, vUv.y);
          float edgeRails = 0.45 + 0.55 * pow(max(abs(vUv.x - 0.5) * 2.0, 0.0001), 1.8);
          vec3 c = mix(uColor, vec3(0.45, 0.98, 1.0), uBoost * 0.75);
          gl_FragColor = vec4(c, fade * edgeRails * uOpacity);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const pts = Array.from({ length: N }, () => ({ x: 0, y: .32, z: 4, w: .6 }));
    return { mesh, geo, mat, pts, init: false };
  });

  function update(blueActors, t) {
    blueActors.forEach((a, idx) => {
      const tr = trails[idx], m = a.member;
      if (!tr) return;
      tr.mesh.visible = !m.dead && !m.tutStandby && m.moving;
      if (!tr.mesh.visible) { tr.init = false; return; }
      const y = (m.terrain === 'water' && !m.airborne ? WATER_LEVEL + .06 : .33) + (m.y || 0) * .9;
      const w = m.airborne ? .65 : (m.terrain === 'water' ? 1.15 : (m.sliding ? .82 : .42));
      if (!tr.init) {
        for (const p of tr.pts) { p.x = m.x; p.y = y; p.z = m.z; p.w = w; }
        tr.init = true;
      } else {
        const head = tr.pts[0];
        if (Math.hypot(m.x - head.x, m.z - head.z) > .38) {
          for (let i = N - 1; i > 0; i--) {
            tr.pts[i].x = tr.pts[i - 1].x; tr.pts[i].y = tr.pts[i - 1].y;
            tr.pts[i].z = tr.pts[i - 1].z; tr.pts[i].w = tr.pts[i - 1].w;
          }
          head.x = m.x; head.y = y; head.z = m.z - .35; head.w = w;
        }
      }
      const pos = tr.geo.attributes.position;
      for (let i = 0; i < N; i++) {
        const p = tr.pts[i];
        const spread = p.w * (1 + (i / N) * (m.terrain === 'water' ? 1.55 : .45));
        pos.setXYZ(i * 2,     p.x - spread, p.y, p.z);
        pos.setXYZ(i * 2 + 1, p.x + spread, p.y, p.z);
      }
      pos.needsUpdate = true;
      const boosting = t < m.boostUntil || m.ultActive > 0;
      tr.mat.uniforms.uBoost.value = boosting ? 1 : 0;
      tr.mat.uniforms.uColor.value.set(m.terrain === 'water' ? '#b8f4ff' : (boosting ? '#7cffea' : '#eaf9ff'));
      tr.mat.uniforms.uOpacity.value = m.sliding || m.terrain === 'water' || boosting ? .68 : .32;
    });
  }

  function dispose() {
    for (const tr of trails) { tr.geo.dispose(); tr.mat.dispose(); }
  }
  return { update, dispose };
}

// --- Public Builder: All Scenic 3v3 Landmarks across 4 Segments & Canyon ---
export function buildRaceLandmarks({ scene, bankGroup, canyonGroup, map, glacierMat, kitPropMat, icicleMat, penguins }) {
  const spinners = [];
  const flames = [];
  const seals = [];
  const braziers = [];
  const extras = [];

  const cheerBirds = [];
  const bossStart = map.bossStart || 1800;
  const isGlobal = map.themeGroup === 'global' || map.landmarkStyle === 'coral' || map.landmarkStyle === 'kelp' || map.landmarkStyle === 'abyss';

  // 0. Ceremonial 3v3 Starting Gantry with Live 3-2-1 Countdown Lamps at z = 16!
  const gantry = buildStartGantry(kitPropMat);
  gantry.root.position.set(map.laneAt(16).x, .24, 16);
  bankGroup.add(gantry.root);
  extras.push(gantry.disposeExtra);

  // 0e. Volumetric Dawn God Rays & Celestial Boss Canyon Aurora Motes (all biomes, tinted by scene!)
  const atmo = buildAtmosphereFX(scene);
  extras.push(() => atmo.dispose());

  // Polar-only landmarks skipped on Global Ocean maps (coral / kelp / abyss) to eliminate any Arctic leakage!
  if (!isGlobal) {
    // 0b. Ceremonial Aurora Brazier Corridor approaching Boss Gate (scales cleanly to 240m tutorial or 1800m race!)
    const bStart = Math.max(bossStart - 64, 174);
    for (let bz = bStart; bz <= bossStart - 12; bz += 22) {
      const lane = map.laneAt(bz);
      for (const side of [-1, 1]) {
        const br = buildAuroraBrazier(kitPropMat);
        br.root.position.set(lane.x + side * (lane.halfWidth - .3), .26, bz);
        bankGroup.add(br.root);
        braziers.push(br.flame);
        extras.push(br.disposeExtra);
      }
    }

    // 0c. Towering Frozen Glacier Waterfalls cascading down high ice cliffs!
    for (const [wz, side] of [[195, 1], [345, -1], [740, 1], [1485, -1], [1685, 1]]) {
      if (wz >= bossStart - 10) continue;
      const lane = map.laneAt(wz);
      const wf = buildFrozenWaterfall(icicleMat);
      wf.position.set(lane.x + side * (lane.halfWidth + 2.8), .5, wz);
      wf.rotation.y = side > 0 ? -Math.PI * .5 : Math.PI * .5;
      bankGroup.add(wf);
    }

    // 0d. Sunken Industrial Shipping Container Wrecks in Segment 2 Strait!
    for (const [sz, side] of [[955, 1], [1255, -1]]) {
      if (sz >= bossStart - 10) continue;
      const lane = map.laneAt(sz);
      const cont = buildSunkenContainer(kitPropMat);
      cont.position.set(lane.x + side * (lane.halfWidth + 3.2), WATER_LEVEL - .2, sz);
      bankGroup.add(cont);
    }

    // 1. Towering Natural Glacial Ice Arches across Seg 0, Seg 1, Seg 3 & Canyon!
    for (const [az, span, h] of [[268, 26, 14.5], [672, 26, 14.0], [1628, 27, 15.5]]) {
      if (az >= bossStart - 10) continue;
      const lane = map.laneAt(az);
      const arch = buildGlacialArchMesh(span, h, 2.15, glacierMat, icicleMat);
      arch.position.set(lane.x, -.2, az);
      bankGroup.add(arch);
    }
    // Dramatic Aurora Ice Arch inside looping Boss Pursuit Canyon!
    const canyonArch = buildGlacialArchMesh(29, 16.5, 2.35, glacierMat, icicleMat);
    canyonArch.position.set(0, -.2, 52);
    canyonGroup.add(canyonArch);

    // 2. Polar Tracked Snowcat + Expedition Tent + Radar Camps (Seg 0 & Seg 3 ledges)
    for (const [cz, side, ry] of [[122, -1, -.35], [1455, -1, -.25]]) {
      if (cz >= bossStart - 10) continue;
      const lane = map.laneAt(cz);
      const camp = buildSnowcatCamp(kitPropMat);
      camp.root.position.set(lane.x + side * (lane.halfWidth + 5.4), .88, cz);
      camp.root.rotation.y = ry;
      bankGroup.add(camp.root);
      spinners.push({ obj: camp.spinner, axis: 'y', speed: 1.8 });
    }

    // 3. Offshore Rotating Maritime Beacons (Seg 1 Plastic Channel) & Blizzard Guide Towers (Seg 3)
    for (const [bz, side, tall] of [[525, 1, false], [815, -1, false], [1475, 1, true], [1610, -1, true], [1735, 1, true]]) {
      if (bz >= bossStart - 10) continue;
      const lane = map.laneAt(bz);
      const b = buildBeaconTower(kitPropMat, tall);
      b.root.position.set(lane.x + side * (lane.halfWidth + (tall ? 4.2 : 3.2)), tall ? .85 : WATER_LEVEL - .15, bz);
      bankGroup.add(b.root);
      spinners.push({ obj: b.spinner, axis: 'y', speed: tall ? 1.45 : 1.15 });
      extras.push(b.disposeExtra);
    }

    // 4. Blacktide Offshore Flare Drilling Rig (Seg 2 left flank, balancing Tanker on right!)
    if (bossStart > 1200) {
      const lane = map.laneAt(1170);
      const rig = buildOffshoreFlareRig(kitPropMat);
      rig.root.position.set(lane.x + 28, WATER_LEVEL, 1170);
      rig.root.rotation.y = -2.3;
      bankGroup.add(rig.root);
      flames.push(rig.flame);
      extras.push(rig.disposeExtra);
    }

    // 5. Cheering Coastal Wild Penguins & Resting Weddell Seals near start bay & ledges!
    for (const [pz, side, sp, ry] of [[24, 1, 'adelie', -1.4], [28, 1, 'gentoo', -1.8], [32, -1, 'chinstrap', 1.4], [88, 1, 'emperor', -1.5], [92, 1, 'littleblue', -1.2]]) {
      if (pz >= bossStart - 10) continue;
      const lane = map.laneAt(pz);
      const bird = penguins.createPenguin({ species: sp, scale: sp === 'littleblue' ? .76 : .92, quality: 'low' });
      bird.root.position.set(lane.x + side * (lane.halfWidth + 2.6), .86, pz);
      bird.root.rotation.y = ry;
      bankGroup.add(bird.root);
      cheerBirds.push(bird);
    }
    for (const [sz, side, ry] of [[150, 1, -1.9], [312, -1, 1.3], [1372, -1, 1.6]]) {
      if (sz >= bossStart - 10) continue;
      const lane = map.laneAt(sz);
      const seal = buildCoastalSeal(kitPropMat);
      seal.position.set(lane.x + side * (lane.halfWidth + 3.2), .86, sz);
      seal.rotation.y = ry;
      bankGroup.add(seal);
      seals.push(seal);
    }
  }

  function update(t, ctx = {}) {
    for (const s of spinners) s.obj.rotation[s.axis] = t * s.speed;
    for (const f of flames) {
      if (f.userData.mat) f.userData.mat.uniforms.uTime.value = t;
      f.scale.set(1 + .08 * Math.sin(t * 11), 1 + .14 * Math.sin(t * 15 + 1), 1 + .08 * Math.cos(t * 10));
    }
    for (let i = 0; i < braziers.length; i++) {
      braziers[i].rotation.y = t * 3.5 + i;
      braziers[i].scale.y = 1 + .18 * Math.sin(t * 9 + i);
    }
    // Live 3-2-1 Countdown Lamps on Starting Gantry!
    if (ctx.status === 'countdown') {
      const rem = ctx.countdown ?? 3;
      gantry.lamps[0].mat.color.set('#ff3842');
      gantry.lamps[1].mat.color.set(rem <= 2 ? '#ffbe2e' : '#321014');
      gantry.lamps[2].mat.color.set(rem <= 1 ? '#ffe44c' : '#321014');
    } else {
      for (const l of gantry.lamps) l.mat.color.set('#3cf4b8');
    }
    atmo.update(ctx.focusX || 0, ctx.focusZ || 0, t, ctx.dawnAmt || 0, ctx.auroraAmt || 0);
    for (let i = 0; i < cheerBirds.length; i++) {
      const b = cheerBirds[i];
      const wave = Math.sin(t * 6.5 + i * 1.4);
      b.left.rotation.z = -.45 - Math.abs(wave) * .42;
      b.right.rotation.z = .45 + Math.abs(wave) * .42;
    }
    for (let i = 0; i < seals.length; i++) {
      seals[i].scale.y = 1 + .055 * Math.sin(t * 2.2 + i);
    }
  }

  function dispose() {
    for (const fn of extras) fn?.();
  }
  return { update, dispose };
}

// --- 6. Mature Combat VFX Shaders & 3D Effect Pools ---
function createTacticalRingMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uProg: { value: 0 }, uActive: { value: 0 }, uColor: { value: new THREE.Color('#ff425e') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uProg, uActive; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;
        float ang = atan(vUv.y, vUv.x);
        float outerRing = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.96, 1.0, r));
        float ticks = smoothstep(0.3, 0.7, sin(ang * 16.0 + uTime * 3.5)) * smoothstep(0.74, 0.84, r) * (1.0 - smoothstep(0.84, 0.88, r));
        float fill = (1.0 - smoothstep(uProg - 0.04, uProg + 0.02, r)) * (0.28 + 0.35 * uActive);
        float edge = smoothstep(uProg - 0.06, uProg, r) * (1.0 - smoothstep(uProg, uProg + 0.04, r)) * 0.85;
        float alpha = clamp(outerRing * 0.92 + ticks * 0.85 + fill + edge, 0.0, 0.95);
        vec3 col = mix(uColor, vec3(1.0, 0.94, 0.56), edge * 0.8 + uActive * 0.45);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

function createTacticalLaneMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uActive: { value: 0 }, uColor: { value: new THREE.Color('#ff4a38') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uActive; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
        float border = (1.0 - edge) * 0.95;
        float chev = sin((vUv.y * 18.0 - uTime * 7.0) + abs(vUv.x - 0.5) * 14.0);
        float stripe = smoothstep(0.25, 0.65, chev) * 0.45;
        float alpha = clamp((0.22 + stripe + border) * (0.65 + uActive * 0.55), 0.0, 0.92);
        vec3 col = mix(uColor, vec3(1.0, 0.92, 0.55), border * 0.7 + uActive * 0.55);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

function buildIceHammerGeo() {
  const k = createMeshKit();
  const F_ICE = [.10, .14, .35], F_STEEL = [.24, .85, 0], F_GLOW = [.12, .08, 1.6];
  // Long reinforced handle
  k.rod([0, 0, 0], [0, 4.4, 0], .18, .22, '#9a6838', 10, [.55, .15, 0]);
  k.ring([0, 3.6, 0], [0, 1, 0], .28, .28, .12, '#d8ebf4', 12, 5, F_STEEL);
  // Massive faceted glacial war-hammer head with steel collar & crystal spikes!
  k.bevelBox([0, 4.7, 0], [3.6, 1.85, 1.85], .28, '#6ce2ff', F_ICE);
  k.bevelBox([0, 4.7, 0], [1.15, 2.02, 2.02], .10, '#1d3c52', F_STEEL);
  for (const s of [-1, 1]) {
    k.rod([s * 1.75, 4.7, 0], [s * 2.55, 4.7, 0], .62, .12, '#d6faff', 6, F_GLOW);
  }
  return k.build();
}

function buildCrescentBladeGeo() {
  const k = createMeshKit();
  const F_GLOW = [.12, .08, 1.6];
  k.grid(10, 4, (u, v) => {
    const a = (u - .5) * 2.1;
    const r = .68 + v * .44 * Math.sin(u * Math.PI);
    return [Math.sin(a) * r, (v - .5) * .06, Math.cos(a) * r - .6, v > .55 ? '#e4ffff' : '#4ef4d8', F_GLOW];
  });
  return k.build();
}

function buildMachConeGeo() {
  const g = new THREE.ConeGeometry(1.75, 4.6, 20, 1, true);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, .8);
  return g;
}

export function createRaceVFXEngine({ scene, kitPropMat, heroOrca }) {
  const ownedGeos = [], ownedMats = [];
  const tG = g => { ownedGeos.push(g); return g; };
  const tM = m => { ownedMats.push(m); return m; };

  // --- A. Trail-Winged Projectiles (56 pooled: shard / homing / meteor / blade) ---
  const shardGeo = tG((() => {
    const k = createMeshKit();
    k.rod([0, 0, -.9], [0, 0, .25], .04, .24, '#5ce4ff', 6, [.12, .08, 1.8]);
    k.rod([0, 0, .25], [0, 0, 1.15], .24, .02, '#ffffff', 6, [.12, .08, 2.0]);
    for (const s of [-1, 1]) k.grid(3, 3, (u, v) => [s * (.16 + u * .34), (v - .5) * .04, .25 - u * .85, '#9ef6ff', [.12, .08, 1.8]]);
    return k.build();
  })());
  const bladeProjGeo = tG(buildCrescentBladeGeo());
  // Tapered feathered plasma trail shader (sharp head -> 100% transparent fade tail, zero boxy boards!)
  const trailGeo = tG(new THREE.PlaneGeometry(.42, 2.15).rotateX(-Math.PI / 2));
  trailGeo.translate(0, 0, -1.15);
  const trailGeoV = tG(new THREE.PlaneGeometry(.42, 2.15).rotateY(Math.PI / 2));
  trailGeoV.translate(0, 0, -1.15);
  const makeTrailMat = col => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(col) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying vec2 vUv; void main(){ float uy = clamp(vUv.y, 0.0001, 1.0); float along = pow(uy, 1.8) * smoothstep(0.0, 0.12, uy); float width = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5)); float a = along * width * 0.72; gl_FragColor = vec4(mix(uColor, vec3(1.0), along * 0.45), a); }`,
  });

  const projPool = Array.from({ length: 56 }, () => {
    const g = new THREE.Group(); g.visible = false;
    const coreMat = tM(new THREE.MeshBasicMaterial({ color: '#9ef6ff' }));
    const trailMat = tM(makeTrailMat('#58e4ff'));
    const head = new THREE.Mesh(shardGeo, kitPropMat);
    const blade = new THREE.Mesh(bladeProjGeo, kitPropMat); blade.visible = false;
    const glow = new THREE.Mesh(tG(new THREE.OctahedronGeometry(.20, 0)), coreMat);
    const trailH = new THREE.Mesh(trailGeo, trailMat);
    const trailV = new THREE.Mesh(trailGeoV, trailMat);
    const trail = new THREE.Group(); trail.add(trailH, trailV);
    g.add(head, blade, glow, trail);
    scene.add(g);
    return { g, head, blade, glow, trail, coreMat, trailMat };
  });

  // --- B. Upgraded Boss Tactical Hazards (Ring Shader + Eruption Pillar, Laser Lane Shader + Beam, 3D Cresting Tsunami Wave Walls + Safe-Gap Beacons, Spiked Orbs) ---
  const ringPlaneGeo = tG(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));
  const lanePlaneGeo = tG(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const beamCylGeo = tG(new THREE.CylinderGeometry(.55, .55, 1, 14, 1, true).rotateX(Math.PI / 2));
  const eruptGeo = tG(new THREE.CylinderGeometry(.35, 1.0, 7.5, 14, 1, true)); eruptGeo.translate(0, 3.75, 0);
  const orbCoreGeo = tG(new THREE.IcosahedronGeometry(.82, 1));
  const orbRingGeo = tG(new THREE.TorusGeometry(1.18, .12, 8, 20));
  const safeBeaconGeo = tG(new THREE.CylinderGeometry(.14, .22, 4.2, 10, 1, true)); safeBeaconGeo.translate(0, 2.1, 0);
  // 真正可透视的镂空 3D 铁丝网蟹笼模型（crab_cage 专属！）
  const wireCageGeo = tG((() => {
    const ck = createMeshKit();
    const hw = .95, h = 2.0, hd = .95, F_M = [.38, .82, 0], F_GL = [.14, .14, 1.8];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ck.rod([sx * hw, 0, sz * hd], [sx * hw, h, sz * hd], .06, .06, '#584434', 5, F_M);
    for (const ly of [0, h * .5, h]) {
      ck.rod([-hw, ly, -hd], [hw, ly, -hd], .05, .05, '#967c5c', 5, F_M, false);
      ck.rod([-hw, ly, hd], [hw, ly, hd], .05, .05, '#967c5c', 5, F_M, false);
      ck.rod([-hw, ly, -hd], [-hw, ly, hd], .05, .05, '#967c5c', 5, F_M, false);
      ck.rod([hw, ly, -hd], [hw, ly, hd], .05, .05, '#967c5c', 5, F_M, false);
    }
    for (let g = -1; g <= 1; g++) {
      ck.rod([g * hw * .48, 0, -hd], [g * hw * .48, h, -hd], .032, .032, '#8c7258', 4, F_M, false);
      ck.rod([g * hw * .48, 0, hd], [g * hw * .48, h, hd], .032, .032, '#8c7258', 4, F_M, false);
      ck.rod([-hw, 0, g * hd * .48], [-hw, h, g * hd * .48], .032, .032, '#8c7258', 4, F_M, false);
      ck.rod([hw, 0, g * hd * .48], [hw, h, g * hd * .48], .032, .032, '#8c7258', 4, F_M, false);
    }
    ck.ball([0, h * .5, 0], .26, '#58ff9c', F_GL, 7, 5);
    return ck.build();
  })());
  // 高速自旋多刺紫红海星飞轮模型（spine_chakram 专属！）
  const chakramGeo = tG((() => {
    const sk = createMeshKit();
    const F_S = [.26, .20, 1.35], F_C = [.14, .12, 2.2];
    sk.ring([0, 0, 0], [0, 1, 0], .92, .92, .16, '#8c2254', 10, 5, F_S);
    sk.ball([0, 0, 0], [.42, .24, .42], '#ff48b0', F_C, 8, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      sk.rod([Math.cos(a) * .72, 0, Math.sin(a) * .72], [Math.cos(a + .22) * 1.65, 0, Math.sin(a + .22) * 1.65], .24, .03, '#ff489a', 5, F_S);
    }
    return sk.build();
  })());
  // 高频锯齿闪电光束材质（plasma_laser / claw_slam 专属！）
  const boltBeamMat = tM(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#4cf2ff') } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float bolt = abs(sin(vUv.y * 28.0 - uTime * 34.0 + sin(vUv.x * 16.0) * 2.5));
        float streak = smoothstep(0.62, 0.96, bolt);
        float a = 0.55 + streak * 0.45;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), streak * 0.65), a);
      }`,
  }));
  const waveWallGeo = tG((() => {
    const k = createMeshKit();
    k.grid(32, 10, (u, v) => {
      const x = u - .5;
      const swell = Math.sin(u * Math.PI * 10) * .28 + Math.cos(u * Math.PI * 17) * .16 + Math.sin(u * Math.PI * 29) * .08;
      const y = v * (2.35 + swell);
      // Realistic curling cresting tsunami lip leaning forward (-Z toward players)!
      const curl = -Math.pow(v, 1.6) * 1.15 - Math.sin(v * Math.PI) * .65;
      const col = v > .84 ? '#d8f4ff' : (v > .62 ? '#4d2b78' : (v > .30 ? '#1b1a3a' : '#0c1022'));
      return [x, y, curl, col, [.16, .32, v > .84 ? 1.0 : .08]];
    }, { flip: true });
    return k.build();
  })());

  const hazardPool = Array.from({ length: 30 }, () => {
    const g = new THREE.Group(); g.visible = false;
    const rMat = tM(createTacticalRingMat());
    const lMat = tM(createTacticalLaneMat());
    const eMat = tM(createFresnelMat('#ff4c28', .85));
    const bMat = tM(new THREE.MeshBasicMaterial({ color: '#ff8a32', transparent: true, opacity: .82, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const oMat = tM(new THREE.MeshStandardMaterial({ color: '#421662', emissive: '#b832ff', emissiveIntensity: 1.4, roughness: .22 }));
    const oRingMat = tM(new THREE.MeshBasicMaterial({ color: '#ff64aa', transparent: true, opacity: .85, blending: THREE.AdditiveBlending }));
    const sMat = tM(new THREE.MeshBasicMaterial({ color: '#58ffd8', transparent: true, opacity: .68, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));

    const ring = new THREE.Mesh(ringPlaneGeo, rMat);
    const erupt = new THREE.Mesh(eruptGeo, eMat); erupt.visible = false;
    const wireCage = new THREE.Mesh(wireCageGeo, kitPropMat); wireCage.visible = false;
    const lane = new THREE.Mesh(lanePlaneGeo, lMat);
    const beam = new THREE.Mesh(beamCylGeo, bMat); beam.position.y = 1.45; beam.visible = false;
    const boltBeam = new THREE.Mesh(beamCylGeo, boltBeamMat); boltBeam.position.y = 1.48; boltBeam.visible = false;
    const orbGrp = new THREE.Group();
    const orbCore = new THREE.Mesh(orbCoreGeo, oMat);
    const orbR1 = new THREE.Mesh(orbRingGeo, oRingMat);
    const orbR2 = new THREE.Mesh(orbRingGeo, oRingMat); orbR2.rotation.x = Math.PI / 2;
    const chakram = new THREE.Mesh(chakramGeo, kitPropMat); chakram.visible = false;
    orbGrp.add(orbCore, orbR1, orbR2, chakram);
    const waveL = new THREE.Mesh(waveWallGeo, kitPropMat);
    const waveR = new THREE.Mesh(waveWallGeo, kitPropMat);
    const safeL = new THREE.Mesh(safeBeaconGeo, sMat);
    const safeR = new THREE.Mesh(safeBeaconGeo, sMat);
    g.add(ring, erupt, wireCage, lane, beam, boltBeam, orbGrp, waveL, waveR, safeL, safeR);
    scene.add(g);
    return { g, rMat, lMat, eMat, bMat, oMat, oRingMat, ring, erupt, wireCage, lane, beam, boltBeam, orbGrp, orbCore, orbR1, orbR2, chakram, waveL, waveR, safeL, safeR };
  });

  // --- C. Hero Signature 3D Skill Props (Hammer, Hydro Beam, Orca Plume, Curse Comet, Hero Ult Props) ---
  const hammerMesh = new THREE.Mesh(tG(buildIceHammerGeo()), kitPropMat);
  hammerMesh.visible = false; hammerMesh.castShadow = true;
  scene.add(hammerMesh);

  const hydroGrp = new THREE.Group(); hydroGrp.visible = false;
  const hydroCoreMat = tM(new THREE.MeshBasicMaterial({ color: '#e4ffff', transparent: true, opacity: .90, blending: THREE.AdditiveBlending, depthWrite: false }));
  const hydroWrapMat = tM(createFresnelMat('#3cf4d8', .85));
  const hydroCore = new THREE.Mesh(tG(new THREE.CylinderGeometry(.32, .48, 1, 14, 1, true).rotateX(Math.PI / 2)), hydroCoreMat);
  const hydroWrap = new THREE.Mesh(tG(new THREE.CylinderGeometry(.82, 1.15, 1, 18, 1, true).rotateX(Math.PI / 2)), hydroWrapMat);
  const hydroSplash = new THREE.Mesh(tG(new THREE.TorusGeometry(2.2, .38, 10, 22)), hydroCoreMat);
  hydroGrp.add(hydroCore, hydroWrap, hydroSplash);
  scene.add(hydroGrp);

  const orcaSplashMat = tM(createFresnelMat('#aef8ff', .82));
  const orcaSplash = new THREE.Mesh(tG(new THREE.CylinderGeometry(3.2, 1.2, 5.2, 18, 1, true)), orcaSplashMat);
  orcaSplash.visible = false; scene.add(orcaSplash);

  // Curse Comet (flies in glowing violet/ice/crimson arc from caster skyward toward enemy parallel track!)
  const cometGrp = new THREE.Group(); cometGrp.visible = false;
  const cometMat = tM(new THREE.MeshBasicMaterial({ color: '#d46bff', transparent: true, opacity: .92, blending: THREE.AdditiveBlending, depthWrite: false }));
  const cometOrb = new THREE.Mesh(tG(new THREE.OctahedronGeometry(.88, 1)), cometMat);
  const cometTail = new THREE.Mesh(tG(new THREE.ConeGeometry(.95, 5.5, 10, 1, true).rotateX(-Math.PI / 2)), cometMat);
  cometTail.position.z = -2.8;
  cometGrp.add(cometOrb, cometTail);
  scene.add(cometGrp);

  // --- C2. Epic High-Value Ace Card 3D Spectacles! ---
  // 1) Orbital Ice Cannon: 3 massive descending cyan-white satellite laser pillars + rotating lock reticle!
  const orbitalGrp = new THREE.Group(); orbitalGrp.visible = false;
  const orbBeamCoreMat = tM(new THREE.MeshBasicMaterial({ color: '#e6ffff', transparent: true, opacity: .94, blending: THREE.AdditiveBlending, depthWrite: false }));
  const orbBeamOuterMat = tM(createFresnelMat('#42f2ff', .88));
  const orbitalCoreGeo = tG(new THREE.CylinderGeometry(.68, .92, 46, 16, 1, true)); orbitalCoreGeo.translate(0, 23, 0);
  const orbitalOuterGeo = tG(new THREE.CylinderGeometry(1.75, 2.2, 46, 18, 1, true)); orbitalOuterGeo.translate(0, 23, 0);
  const orbPillars = [-3.4, 0, 3.4].map((ox, idx) => {
    const pg = new THREE.Group();
    pg.position.set(ox, 0, idx === 1 ? .8 : -1.2);
    pg.add(new THREE.Mesh(orbitalCoreGeo, orbBeamCoreMat), new THREE.Mesh(orbitalOuterGeo, orbBeamOuterMat));
    orbitalGrp.add(pg);
    return pg;
  });
  const orbReticle = new THREE.Mesh(tG(new THREE.RingGeometry(4.8, 5.5, 36).rotateX(-Math.PI / 2)), orbBeamCoreMat);
  orbReticle.position.y = .45;
  const orbReticleInner = new THREE.Mesh(tG(new THREE.RingGeometry(2.4, 2.85, 24).rotateX(-Math.PI / 2)), orbBeamCoreMat);
  orbReticleInner.position.y = .48;
  const orbShockMat = tM(new THREE.MeshBasicMaterial({ color: '#78fbff', transparent: true, opacity: .88, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  const orbShock = new THREE.Mesh(tG(new THREE.RingGeometry(1.4, 2.5, 36).rotateX(-Math.PI / 2)), orbShockMat);
  orbShock.position.y = .42;
  orbitalGrp.add(orbReticle, orbReticleInner, orbShock);
  scene.add(orbitalGrp);

  // 2) Emperor Stampede: 5 sculpted radiant golden-aurora Emperor Penguins diving in V-formation!
  const stampedeGrp = new THREE.Group(); stampedeGrp.visible = false;
  const stampBodyGeo = tG((() => {
    const k = createMeshKit();
    const F_BACK = [.20, .35, 1.1], F_BELLY = [.14, .18, 1.9], F_GOLD = [.12, .25, 2.2];
    // Streamlined diving Emperor Penguin torso (head forward +Z, tail -Z!)
    k.lathe([
      [-1.02, .06, .06], [-.75, .26, .24], [-.25, .42, .46], [.35, .38, .42], [.72, .24, .26], [.92, .16, .18],
    ], 14, (u, v) => {
      const up = -Math.cos(u * Math.PI * 2);
      if (v > .72 && up < .25) return '#ffbe28'; // Iconic golden Emperor ear/neck patch!
      return up > .15 ? '#1a4268' : '#fff8dc';
    }, F_BACK, { rot: [Math.PI / 2, 0, 0] });
    // Sculpted head + sharp golden-orange beak + glowing cyan eyes!
    k.ball([0, .14, .98], [.22, .22, .26], '#132c48', F_BACK, 10, 8);
    k.rod([0, .12, 1.15], [0, .06, 1.54], .085, .012, '#ff8e24', 6, F_GOLD);
    for (const s of [-1, 1]) {
      k.ball([s * .14, .20, 1.12], .042, '#78fbff', F_GOLD, 6, 4);
      // Swept-back diving flipper wings with golden aurora leading edges!
      k.grid(5, 4, (u, v) => [
        s * (.34 + u * .72), .02 - u * .08 + (v - .5) * .06, .28 - u * .64 + (v - .5) * .28,
        v > .62 ? '#ffe464' : '#266a9e', v > .62 ? F_GOLD : F_BACK,
      ], { flip: s < 0 });
      // Webbed feet trailing behind
      k.bevelBox([s * .16, -.12, -1.04], [.14, .06, .26], .02, '#ff982e', F_BELLY);
    }
    // Radiant golden sonic-boom chevron ring encircling each charging phantom emperor!
    k.ring([0, .05, .35], [0, 0, 1], .72, .72, .055, '#ffe874', 18, 5, F_GOLD);
    return k.build();
  })());
  const stampedeUnits = [
    [0, 0], [-2.8, -2.5], [2.8, -2.5], [-5.4, -5.0], [5.4, -5.0],
  ].map(([ox, oz]) => {
    const m = new THREE.Mesh(stampBodyGeo, kitPropMat);
    m.userData = { ox, oz };
    m.scale.setScalar(1.32);
    stampedeGrp.add(m);
    return m;
  });
  scene.add(stampedeGrp);

  // 3) Aurora Sanctuary Dome: Custom Hex-Honeycomb Luminous Protective Ark Dome + Golden Base Crown!
  const sanctMat = tM(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: .86 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN, vV, vLocal;
      void main() {
        vLocal = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime, uOpacity; varying vec3 vN, vV, vLocal;
      void main() {
        float fres = pow(1.0 - abs(dot(vN, vV)), 2.2);
        // Flowing hexagonal energy-lattice pattern pulsing upward across the sanctuary dome!
        vec2 gp = vec2(atan(vLocal.z, vLocal.x) * 6.0, vLocal.y * 1.4 - uTime * 2.2);
        float h1 = abs(sin(gp.x * 3.0) * cos(gp.y * 3.0));
        float hexLine = smoothstep(0.76, 0.96, h1) + smoothstep(0.84, 0.99, abs(sin(gp.y * 4.5 + gp.x)));
        float baseRing = 1.0 - smoothstep(0.0, 1.15, vLocal.y);
        vec3 col = mix(vec3(0.32, 0.98, 0.84), vec3(1.0, 0.88, 0.42), fres * 0.65 + hexLine * 0.45);
        float a = clamp((fres * 0.82 + hexLine * 0.42 + baseRing * 0.55) * uOpacity, 0.0, 0.95);
        gl_FragColor = vec4(col * 1.25, a);
      }`,
  }));
  const sanctDome = new THREE.Mesh(tG(new THREE.SphereGeometry(7.2, 28, 20, 0, Math.PI * 2, 0, Math.PI * .58)), sanctMat);
  sanctDome.visible = false;
  scene.add(sanctDome);

  // 4) Golden Krill Storm: 24 cascading luminous gold stars raining across the arena!
  const goldStormGrp = new THREE.Group(); goldStormGrp.visible = false;
  const goldStarMat = tM(new THREE.MeshBasicMaterial({ color: '#ffe44c', transparent: true, opacity: .94, blending: THREE.AdditiveBlending, depthWrite: false }));
  const goldStarGeo = tG(new THREE.OctahedronGeometry(.44, 0));
  const goldStars = Array.from({ length: 24 }, (_, k) => {
    const m = new THREE.Mesh(goldStarGeo, goldStarMat);
    m.userData = { x: ((k * 7) % 19 - 9) * 1.15, z: ((k * 11) % 21 - 10) * 1.15, ph: k * .43 };
    goldStormGrp.add(m);
    return m;
  });
  scene.add(goldStormGrp);

  // Boss Phase Dynamic Aura Rings (P2 violet dual rings, P3 crimson lightning rings) + 24-Shard Shield Shatter Burst!
  const bossAuraGrp = new THREE.Group(); bossAuraGrp.visible = false;
  const bRingGeo = tG(new THREE.TorusGeometry(6.4, .18, 10, 40));
  const bRingMat1 = tM(new THREE.MeshBasicMaterial({ color: '#b84cff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  const bRingMat2 = tM(new THREE.MeshBasicMaterial({ color: '#ff4838', transparent: true, opacity: .62, blending: THREE.AdditiveBlending, depthWrite: false }));
  const bRing1 = new THREE.Mesh(bRingGeo, bRingMat1); bRing1.rotation.x = Math.PI * .42;
  const bRing2 = new THREE.Mesh(bRingGeo, bRingMat2); bRing2.rotation.set(Math.PI * .32, .5, .45); bRing2.scale.setScalar(.84);
  bossAuraGrp.add(bRing1, bRing2);
  scene.add(bossAuraGrp);

  // 24-Shard Boss Shield Shatter + Expanding 360-deg Radiant Shockwave Ring!
  const shatterGrp = new THREE.Group(); shatterGrp.visible = false;
  const shatterMat = tM(new THREE.MeshBasicMaterial({ color: '#ffe574', transparent: true, opacity: .92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const shatterGeo = tG(new THREE.OctahedronGeometry(.48, 0));
  const shatterBits = Array.from({ length: 24 }, (_, k) => {
    const m = new THREE.Mesh(shatterGeo, shatterMat);
    const a = (k / 24) * Math.PI * 2;
    m.userData = { vx: Math.cos(a) * (6 + (k % 3) * 4), vy: 4 + (k % 4) * 2.5, vz: Math.sin(a) * (6 + (k % 3) * 4) };
    shatterGrp.add(m); return m;
  });
  const shatterWave = new THREE.Mesh(tG(new THREE.RingGeometry(1.1, 2.2, 36).rotateX(-Math.PI / 2)), shatterMat);
  shatterGrp.add(shatterWave);
  scene.add(shatterGrp);
  let shatterTimer = 0, shatterDuration = 1.1;

  // 双层十字星芒枪口焰（更具打击感！）
  const muzzleMat = tM(new THREE.MeshBasicMaterial({ color: '#c4fbff', transparent: true, opacity: .94, blending: THREE.AdditiveBlending, depthWrite: false }));
  const muzzleMesh = new THREE.Group();
  const mCore = new THREE.Mesh(tG(new THREE.OctahedronGeometry(.36, 0)), muzzleMat);
  const mSpikeH = new THREE.Mesh(tG(new THREE.OctahedronGeometry(.22, 0)), muzzleMat); mSpikeH.scale.set(3.8, .42, .42);
  const mSpikeV = new THREE.Mesh(tG(new THREE.OctahedronGeometry(.22, 0)), muzzleMat); mSpikeV.scale.set(.42, 3.8, .42);
  muzzleMesh.add(mCore, mSpikeH, mSpikeV);
  muzzleMesh.visible = false; scene.add(muzzleMesh);
  let muzzleTimer = 0;

  // --- D. Multi-Purpose Ethereal Pillars, Mandala Rings & 12-Shard Explosion Spark Pool ---
  const pillarGeo = tG(new THREE.CylinderGeometry(.68, 1.08, 17, 20, 1, true));
  const shockGeo = tG(new THREE.RingGeometry(.46, 1.0, 32).rotateX(-Math.PI / 2));
  const sparkShardGeo = tG(new THREE.OctahedronGeometry(.22, 0));

  const vfxPool = Array.from({ length: 22 }, () => {
    const g = new THREE.Group(); g.visible = false;
    const pMat = tM(createFresnelMat('#68ffdc', .62));
    const rMat = tM(new THREE.MeshBasicMaterial({ color: '#78ffe0', transparent: true, opacity: .78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    const sMat = tM(new THREE.MeshBasicMaterial({ color: '#b4f8ff', transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const pillar = new THREE.Mesh(pillarGeo, pMat); pillar.position.y = 8.4;
    const shock = new THREE.Mesh(shockGeo, rMat); shock.position.y = .42;
    const shock2 = new THREE.Mesh(shockGeo, rMat); shock2.position.y = .56;
    const sparks = new THREE.Group();
    const bits = Array.from({ length: 12 }, (_, k) => {
      const m = new THREE.Mesh(sparkShardGeo, sMat);
      m.userData = { a: (k / 12) * Math.PI * 2 + .24, lift: 2.0 + (k % 3) * 1.25 };
      sparks.add(m); return m;
    });
    g.add(pillar, shock, shock2, sparks);
    scene.add(g);
    return { g, pillar, shock, shock2, sparks, bits, pMat, rMat, sMat };
  });

  // Hero-specific persistent Ult attachments for Blue Team's 3 Penguins!
  const machConeGeo = tG(buildMachConeGeo());
  const aegisHexGeo = tG(new THREE.IcosahedronGeometry(1.78, 1));
  const heroAttachments = [0, 1, 2].map(() => {
    const machMat = tM(createFresnelMat('#5ef4ff', .82));
    const mach = new THREE.Mesh(machConeGeo, machMat); mach.position.y = .85; mach.visible = false;

    const aegisMat = tM(createFresnelMat('#aef7ff', .88));
    const aegis = new THREE.Mesh(aegisHexGeo, aegisMat); aegis.position.y = 1.05; aegis.visible = false;

    const vortexMat = tM(new THREE.MeshBasicMaterial({ color: '#ffe052', transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    const vortex = new THREE.Mesh(shockGeo, vortexMat); vortex.position.y = .22; vortex.visible = false;

    const tornadoMat = tM(createFresnelMat('#48f4c0', .80));
    const tornado = new THREE.Mesh(tG(new THREE.CylinderGeometry(2.1, .65, 4.4, 16, 1, true)), tornadoMat);
    tornado.position.y = 2.2; tornado.visible = false;

    const rushMat = tM(createFresnelMat('#6ef8ff', .82));
    const rushRing = new THREE.Mesh(tG(new THREE.TorusGeometry(1.15, .09, 8, 28)), rushMat);
    rushRing.position.set(0, .95, -.25); rushRing.visible = false;

    return { mach, machMat, aegis, aegisMat, vortex, vortexMat, tornado, tornadoMat, rushRing, rushMat };
  });

  function mountOnActors(blueActors) {
    blueActors.forEach((a, i) => {
      const att = heroAttachments[i];
      if (!att) return;
      a.penguin.root.add(att.mach, att.aegis, att.vortex, att.tornado, att.rushRing);
    });
  }

  function triggerShatter(x, y, z, color = '#ffe574') {
    shatterGrp.position.set(x, y, z);
    shatterMat.color.set(color);
    shatterTimer = shatterDuration;
  }
  function triggerMuzzle() { muzzleTimer = .09; }

  function update({ team, blueActors, isBoss, t, dt = .016 }) {
    // 0. Boss Phase Dynamic Aura + 24-Shard Shield Shatter + Firing Muzzle Flash!
    bossAuraGrp.visible = isBoss && !team.boss.purified && (team.boss.phase >= 2 || team.boss.weakTimer > 0);
    if (bossAuraGrp.visible) {
      bossAuraGrp.position.set(team.boss.x, 2.8, team.boss.z - .6);
      bRing1.rotation.z = t * (team.boss.phase >= 3 ? 2.6 : 1.4);
      bRing2.rotation.z = -t * (team.boss.phase >= 3 ? 3.2 : 1.8);
      bRingMat1.color.set(team.boss.weakTimer > 0 ? '#ffe052' : (team.boss.phase >= 3 ? '#ff4430' : '#c05cff'));
      bRingMat2.color.set(team.boss.weakTimer > 0 ? '#5cf4dc' : '#ff6832');
      bRing2.visible = team.boss.phase >= 3 || team.boss.weakTimer > 0;
    }
    if (shatterTimer > 0) {
      shatterTimer = Math.max(0, shatterTimer - dt);
      shatterGrp.visible = shatterTimer > 0;
      const frac = 1 - shatterTimer / shatterDuration;
      shatterMat.opacity = (1 - frac) * .95;
      shatterWave.scale.setScalar(1 + frac * 7.5);
      for (const b of shatterBits) {
        b.position.set(b.userData.vx * frac * 1.4, b.userData.vy * frac - 4.5 * frac * frac, b.userData.vz * frac * 1.4);
        b.rotation.set(t * 14, t * 11, frac * 6);
        b.scale.setScalar((1 - frac) * 1.45);
      }
    } else shatterGrp.visible = false;

    if (muzzleTimer > 0) {
      muzzleTimer = Math.max(0, muzzleTimer - dt);
      const h = team.members[0];
      muzzleMesh.visible = muzzleTimer > 0 && !h.dead;
      if (muzzleMesh.visible) {
        muzzleMesh.position.set(h.x, 1.25, h.z + 1.35);
        muzzleMesh.rotation.z = t * 25;
        muzzleMesh.scale.setScalar(.7 + (muzzleTimer / .09) * .9);
      }
    } else muzzleMesh.visible = false;

    // 1. Hero-specific Ult Signature VFX on each Penguin
    blueActors.forEach((a, i) => {
      const att = heroAttachments[i], m = a.member;
      if (!att || m.dead) { if (att) { att.mach.visible = att.aegis.visible = att.vortex.visible = att.tornado.visible = false; } return; }
      const uId = m.ultActive > 0 ? m.hero.ult.id : '';
      att.mach.visible = uId === 'torpedo';
      if (att.mach.visible) { att.machMat.uniforms.uTime.value = t; att.mach.rotation.z = t * 8; }
      att.aegis.visible = uId === 'frost_aegis';
      if (att.aegis.visible) { att.aegisMat.uniforms.uTime.value = t; att.aegis.rotation.y = t * 1.8; }
      att.vortex.visible = uId === 'treasure_vortex' || uId === 'crest_meteor' || t < m.furyUntil;
      if (att.vortex.visible) {
        att.vortexMat.color.set(t < m.furyUntil ? '#ff5228' : (uId === 'crest_meteor' ? '#ffbe38' : '#58d4ff'));
        const sc = 2.2 + .35 * Math.sin(t * 10);
        att.vortex.scale.setScalar(sc); att.vortex.rotation.z = t * 6;
      }
      att.tornado.visible = uId === 'hydro_cleanse';
      if (att.tornado.visible) { att.tornadoMat.uniforms.uTime.value = t; att.tornado.rotation.y = t * 9; }
      const rushing = m.airborne || t < m.boostUntil || t < m.stampedeUntil || m.bossCatchup;
      att.rushRing.visible = rushing;
      if (rushing) {
        att.rushMat.uniforms.uTime.value = t;
        att.rushMat.uniforms.uColor.value.set(m.bossCatchup ? '#ffe468' : (t < m.stampedeUntil ? '#ffbe42' : '#6ef8ff'));
        att.rushRing.rotation.z = t * 11;
        att.rushRing.scale.setScalar(.85 + .18 * Math.sin(t * 16));
      }
    });

    // 2. Trail-Winged Projectiles
    for (let i = 0; i < projPool.length; i++) {
      const pr = team.projectiles[i], slot = projPool[i];
      if (!pr) { slot.g.visible = false; continue; }
      slot.g.visible = true;
      slot.g.position.set(pr.x, pr.y ?? 1.32, pr.z);
      slot.g.rotation.y = Math.atan2(pr.vx, pr.vz);
      const isBlade = pr.kind === 'blade';
      slot.head.visible = !isBlade;
      slot.blade.visible = isBlade;
      if (isBlade) slot.blade.rotation.y = t * 22 + i;
      else slot.head.rotation.z = t * 14 + i;
      const col = pr.color || '#8cf4ff';
      slot.coreMat.color.set(col);
      slot.trailMat.uniforms.uColor.value.set(col);
      const sc = pr.radius * 2.85;
      slot.head.scale.setScalar(sc);
      slot.blade.scale.setScalar(sc * 1.15);
      slot.glow.scale.setScalar(sc * .9);
      slot.trail.scale.set(sc * .92, sc * .92, pr.kind === 'meteor' ? 1.45 : .95);
    }

    // 3. Boss Tactical Telegraphs & 3D Wave Walls
    for (let i = 0; i < hazardPool.length; i++) {
      const h = team.hazards[i], slot = hazardPool[i];
      if (!h) { slot.g.visible = false; continue; }
      slot.g.visible = true;
      const active = h.age >= h.warn;
      const prog = clamp(h.age / Math.max(.1, h.warn), 0, 1);

      slot.ring.visible = h.kind === 'ring';
      slot.erupt.visible = h.kind === 'ring' && active && h.subtype !== 'crab_cage';
      slot.wireCage.visible = h.kind === 'ring' && active && h.subtype === 'crab_cage';
      slot.lane.visible = h.kind === 'lane';
      slot.beam.visible = h.kind === 'lane' && active;
      slot.boltBeam.visible = h.kind === 'lane' && active && (h.subtype === 'plasma_laser' || h.subtype === 'claw_slam' || h.subtype === 'thunder_lane' || h.subtype === 'saw_slash' || h.subtype === 'harpoon_lane');
      slot.orbGrp.visible = h.kind === 'orb';
      slot.waveL.visible = slot.waveR.visible = slot.safeL.visible = slot.safeR.visible = h.kind === 'wave';

      if (h.kind === 'ring') {
        slot.g.position.set(h.x, .36, h.z);
        slot.ring.scale.setScalar(h.r);
        slot.rMat.uniforms.uTime.value = t;
        slot.rMat.uniforms.uProg.value = prog;
        slot.rMat.uniforms.uActive.value = active ? 1 : 0;
        const rCol = { oil_mine: '#b838ff', acid_bloom: '#ff38a8', crab_cage: '#52f09c', mag_mine: '#38e8ff', plastic_rain: '#ff7842', tire_quake: '#3ce8a4', ghost_smoke: '#48ff9c', sonar_ring: '#ffd858' }[h.subtype] || '#ff3c4e';
        slot.rMat.uniforms.uColor.value.set(rCol);
        if (active) {
          const ef = clamp((h.age - h.warn) / Math.max(.1, h.active || .45), 0, 1);
          if (h.subtype === 'crab_cage') {
            const drop = Math.max(0, 1 - ef * 4.5);
            slot.wireCage.position.y = drop * 6.5;
            slot.wireCage.scale.setScalar(h.r * .62);
          } else {
            slot.eMat.uniforms.uTime.value = t;
            slot.eMat.uniforms.uColor.value.set(rCol);
            slot.eMat.uniforms.uOpacity.value = (1 - ef) * .9;
            slot.erupt.scale.set(h.r * (h.subtype === 'acid_bloom' ? .88 : .72), .4 + Math.sin(ef * Math.PI) * (h.subtype === 'acid_bloom' ? 1.65 : 1.3), h.r * (h.subtype === 'acid_bloom' ? .88 : .72));
          }
        }
      } else if (h.kind === 'lane') {
        slot.g.position.set(h.x, .38, h.z);
        slot.lane.scale.set(h.width, h.length, 1);
        slot.lMat.uniforms.uTime.value = t;
        slot.lMat.uniforms.uActive.value = active ? 1 : 0;
        const lCol = { steam_laser: '#ff6424', claw_slam: '#ff7432', plasma_laser: '#38e8ff', thunder_lane: '#5ce8ff', saw_slash: '#ff9628', flame_oil: '#ff5228', wing_dive: '#ff7842', shell_spin: '#3ce8a4', harpoon_lane: '#48ff9c' }[h.subtype] || '#e83878';
        slot.lMat.uniforms.uColor.value.set(lCol);
        if (active) {
          slot.beam.scale.set(h.width * .42, h.width * .42, h.length);
          slot.bMat.color.set(lCol);
          if (slot.boltBeam.visible) {
            slot.boltBeam.scale.set(h.width * .62, h.width * .62, h.length);
            boltBeamMat.uniforms.uTime.value = t;
            boltBeamMat.uniforms.uColor.value.set(lCol);
          }
        }
      } else if (h.kind === 'orb') {
        slot.g.position.set(h.x, 1.38, h.z);
        slot.orbGrp.scale.setScalar(h.r * .82);
        const isChakram = h.subtype === 'spine_chakram';
        slot.orbCore.visible = slot.orbR1.visible = slot.orbR2.visible = !isChakram;
        slot.chakram.visible = isChakram;
        if (isChakram) {
          slot.chakram.rotation.y = t * 18 + i;
          slot.chakram.rotation.z = Math.sin(t * 9 + i) * .22;
        } else {
          slot.orbR1.rotation.set(t * 7, t * 5, 0);
          slot.orbR2.rotation.set(0, t * -6, t * 8);
          const oCol = { oil: '#9632f0', jelly_orb: '#ff78ea', plasma_orb: '#38eeff', redtide_bubble: '#ff346c', microplastic_orb: '#ff7a48', saw_spark: '#ff9628', sonar_orb: '#ffd858' }[h.subtype] || '#ff2e7a';
          slot.oMat.emissive.set(oCol);
          slot.oRingMat.color.set(h.shootable ? '#ffe458' : oCol);
        }
      } else if (h.kind === 'wave') {
        slot.g.position.set(0, .28, h.z);
        const leftEnd = h.gapX - h.gapW * .5, rightStart = h.gapX + h.gapW * .5;
        const leftW = Math.max(.2, leftEnd - (-12)), rightW = Math.max(.2, 12 - rightStart);
        slot.waveL.position.set(-12 + leftW * .5, 0, 0); slot.waveL.scale.set(leftW, 1, 1);
        slot.waveR.position.set(rightStart + rightW * .5, 0, 0); slot.waveR.scale.set(rightW, 1, 1);
        slot.safeL.position.set(leftEnd, 0, 0);
        slot.safeR.position.set(rightStart, 0, 0);
      }
    }

    // 4. Signature 3D Hammer Slam, High-Pressure Hydro Beam, Leaping Orca + Splash & Soaring Curse Comet!
    const hammerFx = team.vfx.find(fx => fx.kind === 'hammer');
    hammerMesh.visible = !!hammerFx;
    if (hammerFx) {
      const u = clamp(hammerFx.age / hammerFx.life, 0, 1);
      const tx = isBoss ? team.boss.x : hammerFx.x, tz = isBoss ? team.boss.z : hammerFx.z;
      const slamU = clamp(u / .36, 0, 1);
      hammerMesh.position.set(tx, .4 + (1 - slamU * slamU) * 11.5, tz - 1.5);
      hammerMesh.rotation.set(-1.35 + slamU * 2.45, 0, .18);
      hammerMesh.scale.setScalar(1.25 * (u > .75 ? (1 - (u - .75) / .25) : 1));
    }

    const hydroFx = team.vfx.find(fx => fx.kind === 'hydro_beam');
    hydroGrp.visible = !!hydroFx;
    if (hydroFx) {
      const caster = team.members.find(m => m.id === hydroFx.memberId) || team.members[0];
      const sx = caster.x, sz = caster.z + 1.2;
      const tx = isBoss ? team.boss.x : sx, tz = isBoss ? team.boss.z - 2.0 : sz + 22;
      const dx = tx - sx, dz = tz - sz, dist = Math.max(2, Math.hypot(dx, dz));
      hydroGrp.position.set((sx + tx) * .5, 1.45, (sz + tz) * .5);
      hydroGrp.rotation.y = Math.atan2(dx, dz);
      const pulse = 1 + .16 * Math.sin(t * 28);
      hydroCore.scale.set(pulse, pulse, dist);
      hydroWrap.scale.set(pulse, pulse, dist);
      hydroWrap.rotation.z = t * 14;
      hydroWrapMat.uniforms.uTime.value = t;
      hydroSplash.position.set(0, 0, dist * .5);
      hydroSplash.scale.setScalar(.85 + .35 * Math.sin(t * 22));
    }

    const orcaFx = team.vfx.find(fx => fx.kind === 'orca_slam' || fx.kind === 'orca_horn');
    heroOrca.mesh.visible = !!orcaFx;
    orcaSplash.visible = !!orcaFx;
    if (orcaFx) {
      const u = clamp(orcaFx.age / orcaFx.life, 0, 1);
      const tx = isBoss ? team.boss.x : orcaFx.x, tz = isBoss ? team.boss.z : orcaFx.z;
      heroOrca.mesh.position.set(tx - 7.8 + u * 13.5, 1.2 + Math.sin(u * Math.PI) * 7.8, tz - 4.8 + u * 3.8);
      heroOrca.mesh.rotation.set(0, Math.PI * .42, (.5 - u) * 1.35);
      heroOrca.mesh.scale.setScalar(1.38);
      // Giant water splash plume at impact!
      orcaSplash.position.set(tx, 2.0, tz - 2.2);
      orcaSplashMat.uniforms.uTime.value = t;
      orcaSplashMat.uniforms.uOpacity.value = Math.sin(u * Math.PI) * .78;
      const sp = .6 + u * 1.45;
      orcaSplash.scale.set(sp, .4 + Math.sin(u * Math.PI) * 1.25, sp);
    }

    const curseFx = team.vfx.find(fx => fx.kind === 'curse_cast');
    cometGrp.visible = !!curseFx;
    if (curseFx) {
      const caster = team.members.find(m => m.id === curseFx.memberId) || team.members[0];
      const u = clamp(curseFx.age / curseFx.life, 0, 1);
      cometMat.color.set(curseFx.color || '#d46bff');
      cometGrp.position.set(caster.x - u * 18, 1.8 + Math.sin(u * Math.PI * .85) * 14, caster.z + u * 26);
      cometGrp.rotation.set(-.45, -.55, t * 12);
      cometGrp.scale.setScalar(1.25 * (1 - u * .35));
    }

    // 4b. Epic High-Value Ace Card 3D Spectacles (Orbital Cannon / Emperor Stampede / Sanctuary Dome / Gold Storm!)
    const orbFx = team.vfx.find(fx => fx.kind === 'orbital_cannon');
    orbitalGrp.visible = !!orbFx;
    if (orbFx) {
      const u = clamp(orbFx.age / orbFx.life, 0, 1);
      const tx = isBoss ? team.boss.x : orbFx.x, tz = isBoss ? team.boss.z : orbFx.z;
      orbitalGrp.position.set(tx, .25, tz);
      orbBeamOuterMat.uniforms.uTime.value = t;
      const beamScale = u < .18 ? (u / .18) : (u > .72 ? (1 - (u - .72) / .28) : 1.0);
      orbReticle.rotation.z = t * 4.5;
      orbReticle.scale.setScalar(1.0 + Math.sin(t * 16) * .08);
      orbReticleInner.rotation.z = -t * 7.2;
      orbReticleInner.scale.setScalar(1.0 + Math.cos(t * 18) * .12);
      orbShock.scale.setScalar(1.0 + u * 6.8);
      orbShockMat.opacity = (1 - u) * .88;
      orbPillars.forEach((pg, idx) => {
        const delay = idx * .09;
        const local = clamp((u - delay) / .75, 0, 1);
        const s = Math.sin(local * Math.PI) * beamScale;
        pg.visible = local > 0 && local < 1;
        pg.scale.set(Math.max(.05, s * 1.15), 1, Math.max(.05, s * 1.15));
        pg.rotation.y = t * 5 + idx;
      });
    }

    const stampFx = team.vfx.find(fx => fx.kind === 'emperor_stampede');
    stampedeGrp.visible = !!stampFx;
    if (stampFx) {
      const u = clamp(stampFx.age / stampFx.life, 0, 1);
      const caster = team.members.find(m => m.id === stampFx.memberId) || team.members[0];
      const tx = isBoss ? team.boss.x : stampFx.x, tz = isBoss ? team.boss.z : stampFx.z + 18;
      stampedeGrp.position.set(lerp(caster.x, tx, u), 1.45 + Math.sin(u * Math.PI) * 1.6, lerp(caster.z - 2, tz + 2, u));
      stampedeUnits.forEach((su, i) => {
        su.position.set(su.userData.ox, Math.sin(t * 18 + i) * .28, su.userData.oz);
        su.rotation.z = Math.sin(t * 14 + i) * .18;
      });
    }

    const sanctFx = team.vfx.find(fx => fx.kind === 'sanctuary_dome');
    sanctDome.visible = !!sanctFx;
    if (sanctFx) {
      const u = clamp(sanctFx.age / sanctFx.life, 0, 1);
      const caster = team.members.find(m => m.id === sanctFx.memberId) || team.members[0];
      sanctDome.position.set(caster.x, .25, caster.z);
      sanctDome.rotation.y = t * 1.6;
      sanctDome.scale.setScalar(.4 + Math.sin(Math.min(1, u * 1.4) * Math.PI * .5) * .92);
      sanctMat.uniforms.uTime.value = t;
      sanctMat.uniforms.uOpacity.value = (1 - u * .65) * .82;
    }

    const goldFx = team.vfx.find(fx => fx.kind === 'gold_storm');
    goldStormGrp.visible = !!goldFx;
    if (goldFx) {
      const u = clamp(goldFx.age / goldFx.life, 0, 1);
      const caster = team.members.find(m => m.id === goldFx.memberId) || team.members[0];
      goldStormGrp.position.set(caster.x, 0, caster.z + 6);
      goldStarMat.opacity = (1 - u * .65) * .94;
      goldStars.forEach((gs, k) => {
        const y = 13.5 - ((u * 2.2 + gs.userData.ph) % 1.0) * 13.0;
        gs.position.set(gs.userData.x, Math.max(.4, y), gs.userData.z);
        gs.rotation.set(t * 7 + k, t * 9, 0);
        gs.scale.setScalar(.8 + .4 * Math.sin(t * 12 + k));
      });
    }

    // 5. General Ethereal Pillars, Mandala Shockwaves & 8-Shard Impact Bursts
    for (let i = 0; i < vfxPool.length; i++) {
      const fx = team.vfx[i], slot = vfxPool[i];
      if (!fx) { slot.g.visible = false; continue; }
      slot.g.visible = true;
      const frac = clamp(fx.age / Math.max(.05, fx.life), 0, 1);
      const caster = fx.memberId ? team.members.find(m => m.id === fx.memberId) : null;
      const onBoss = isBoss && (fx.kind === 'ult_aurora_pillar' || fx.kind === 'thunder' || fx.kind === 'orca_horn' || fx.kind === 'orca_slam' || fx.kind === 'hammer' || fx.kind === 'ult_resonance_field' || fx.kind === 'orbital_cannon' || fx.kind === 'emperor_stampede');
      const onCaster = caster && (fx.kind === 'fury' || fx.kind === 'ward' || fx.kind === 'warm' || fx.kind === 'energy_surge' || fx.kind === 'rapid_gear' || fx.kind === 'clone_mirror' || fx.kind === 'homing_burst' || fx.kind === 'aegis_burst' || fx.kind === 'sanctuary_dome' || fx.kind === 'gold_storm');
      const gx = onBoss ? team.boss.x : (onCaster ? caster.x : fx.x);
      const gz = onBoss ? team.boss.z : (onCaster ? caster.z : fx.z);
      slot.g.position.set(gx, 0, gz);

      const isPillar = fx.kind === 'ult_aurora_pillar' || fx.kind === 'thunder' || fx.kind === 'ult_resonance_field' || fx.kind === 'energy_surge' || fx.kind === 'ward' || fx.kind === 'airdrop_claim' || fx.kind === 'sanctuary_dome';
      const isBurst = fx.kind === 'hit' || fx.kind === 'pop' || fx.kind === 'hammer' || fx.kind === 'aegis_burst' || fx.kind === 'warm' || fx.kind === 'barrel_blast' || fx.kind === 'ramp_launch' || fx.kind === 'orbital_cannon';

      slot.pillar.visible = isPillar;
      if (isPillar) {
        slot.pMat.uniforms.uTime.value = t;
        slot.pMat.uniforms.uColor.value.set(fx.color || '#68ffdc');
        slot.pMat.uniforms.uOpacity.value = (1 - frac) * (fx.kind === 'thunder' ? .88 : .54);
        const rad = fx.kind === 'ult_resonance_field' ? 4.4 : (fx.kind === 'thunder' ? .72 : (1.15 + frac * .75));
        slot.pillar.scale.set(rad, 1, rad);
        slot.pillar.rotation.y = t * 2.8;
      }

      slot.shock.visible = true;
      slot.shock2.visible = onBoss || fx.kind === 'ward' || fx.kind === 'hammer' || fx.kind === 'aegis_burst';
      slot.rMat.color.set(fx.color || '#78ffe0');
      slot.rMat.opacity = (1 - frac) * .80;
      const rScale = (fx.kind === 'hit' ? .8 : 1.3) + frac * (onBoss ? 8.2 : (fx.kind === 'hit' ? 2.2 : 4.6));
      slot.shock.scale.setScalar(rScale);
      slot.shock2.scale.setScalar(rScale * .68);
      slot.shock.rotation.z = t * 2.2;

      slot.sparks.visible = isBurst;
      if (isBurst) {
        slot.sMat.color.set(fx.color || '#b8f8ff');
        slot.sMat.opacity = (1 - frac) * .95;
        const spread = (fx.kind === 'hammer' || fx.kind === 'aegis_burst') ? 7.2 : 3.2;
        for (const b of slot.bits) {
          const dist = frac * spread;
          b.position.set(Math.cos(b.userData.a) * dist, 1.0 + Math.sin(frac * Math.PI) * b.userData.lift, Math.sin(b.userData.a) * dist);
          b.rotation.set(t * 11, t * 8, b.userData.a);
          b.scale.setScalar((1 - frac) * (fx.kind === 'hammer' ? 1.85 : 1.05));
        }
      }
    }
  }

  function dispose() {
    for (const g of ownedGeos) g?.dispose?.();
    for (const m of ownedMats) m?.dispose?.();
  }

  return { mountOnActors, update, triggerShatter, triggerMuzzle, dispose };
}
