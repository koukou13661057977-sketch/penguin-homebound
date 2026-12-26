// Hero-grade procedural 3D Boss models & combat VFX assets for 3v3 Polar & Global Boss Race.
// Built to match the icebreaker tanker & marine.js meshKit standard + 1:1 concept art fidelity:
//   1. Oil-Mutated Leopard Seal ("蚀油巨豹 · 斑影")
//   2. Net-Entangled Colossal Squid ("缠网巨鱿 · 幽触")
//   3. Blacktide Drill Leviathan ("黑潮钻舰 · 利维坦")
//   4. Crown-of-Thorns Starfish ("棘冠魔星 · 绯噬") — calcified coral dome, 16-fang vortex maw, 10 thorny writhing arms, 4 orbiting glowing jellies
//   5. Kelp Colossus King Crab ("森海巨螯 · 锈钳") — tilted rusty trawler wheelhouse shell, hanging crab cages, dual chained/electrified claws, 6 articulated legs
//   6. Abyssal Drillwhale MK-IX ("深渊掘鲸 · 矿噬 MK-IX") — 20m armored mechanical sperm whale, triple counter-rotating molten diamond drills, volumetric dual searchlights, 6 violet plasma dorsal fins, 6 hex energy cores
//   7. Unified Boss Ground Water-Energy Surge Ring Shader + Theme PointLight on ALL 6 Bosses!

import * as THREE from './vendor/three.module.js';
import { createMeshKit, createKitMaterial } from './polar-art.js?v=4.0.0-release';

// Unified cinematic water-energy ripple surge ring beneath every Boss (eliminates flat floating look!)
export function createBossGroundAuraMat(colorHex, accentHex = '#ffffff') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uAccent: { value: new THREE.Color(accentHex) },
      uTime: { value: 0 },
      uWeak: { value: 0 },
      uOpacity: { value: .82 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor, uAccent;
      uniform float uTime, uWeak, uOpacity;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;
        float ang = atan(vUv.y, vUv.x);
        float swell = sin(r * 19.0 - uTime * 4.8 + sin(ang * 5.0 + uTime * 1.4) * 1.15);
        float ring1 = smoothstep(0.18, 0.92, swell) * smoothstep(0.16, 0.42, r) * (1.0 - smoothstep(0.76, 1.0, r));
        float rim = smoothstep(0.62, 0.84, r) * (1.0 - smoothstep(0.88, 1.0, r));
        float swirl = 0.5 + 0.5 * sin(ang * 6.0 - uTime * 2.6 + r * 8.0);
        float foam = smoothstep(0.68, 0.96, sin(r * 28.0 - uTime * 6.2 + ang * 4.0)) * (1.0 - smoothstep(0.78, 0.99, r)) * 0.65;
        vec3 baseCol = mix(uColor, vec3(1.0, 0.82, 0.24), uWeak * 0.65);
        vec3 col = mix(baseCol, uAccent, swirl * 0.42 + foam * 0.55);
        float alpha = clamp((ring1 * 0.58 + rim * 0.72 + foam * 0.48) * uOpacity, 0.0, 0.90);
        gl_FragColor = vec4(col * 1.25, alpha);
      }`,
  });
}

// Feathered volumetric searchlight beam material (soft edges, zero hard plastic cones!)
function createVolBeamMat(colorHex, opacity = .30) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: opacity } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0001, 1.0);
        float edge = pow(ndv, 1.55);
        float uy = clamp(vUv.y, 0.0001, 1.0);
        float along = pow(uy, 1.7) * smoothstep(0.0, 0.14, 1.0 - uy) * smoothstep(0.0, 0.12, uy);
        gl_FragColor = vec4(uColor * 1.35, clamp(edge * along * uOpacity, 0.0, 0.65));
      }`,
  });
}

// Swirling acid vortex mouth core shader for Crown Starfish
function createVortexMawMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uWeak: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime, uWeak; varying vec2 vUv;
      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;
        float a = atan(vUv.y, vUv.x);
        float sp = 0.5 + 0.5 * sin(a * 6.0 - r * 14.0 + uTime * 5.8);
        float core = exp(-r * r * 5.2);
        vec3 outer = vec3(0.42, 0.05, 0.45);
        vec3 mid = mix(vec3(1.0, 0.22, 0.78), vec3(1.0, 0.78, 0.22), uWeak * 0.65);
        vec3 hot = vec3(1.0, 0.90, 0.98);
        vec3 col = mix(outer, mid, sp * (1.0 - r * 0.4) + core * 0.5);
        col = mix(col, hot, core * 0.95);
        gl_FragColor = vec4(col * 1.45, smoothstep(1.0, 0.78, r));
      }`,
  });
}

// Crisp Fresnel rim-glow shield material (completely transparent in center so penguins/Bosses stay crisp, vivid rim glow!)
export function createFresnelMat(colorHex, opacity = .78) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vNorm;
      varying vec3 vView;
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNorm = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNorm;
      varying vec3 vView;
      varying vec3 vLocal;
      void main() {
        float ndv = clamp(abs(dot(normalize(vNorm), normalize(vView))), 0.0, 0.9999);
        float rim = pow(max(1.0 - ndv, 0.0001), 3.15);
        float scan = 0.72 + 0.28 * sin(vLocal.y * 11.0 - uTime * 6.5 + vLocal.x * 4.0);
        float hex = 0.84 + 0.16 * sin(vLocal.x * 16.0) * cos(vLocal.z * 16.0);
        float alpha = (rim * 0.96) * scan * hex * uOpacity;
        vec3 col = uColor * (0.95 + rim * 1.15);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
      }`,
  });
}

// High-detail 3D leaping Orca for Orca Whistle gear & Ocean Horn card!
export function buildHeroOrca() {
  const mat = createKitMaterial({ clearcoat: .62, clearcoatRoughness: .16, envMapIntensity: 1.35, side: THREE.DoubleSide, key: 'race-orca-v2', microGrain: .012 });
  const F_ORCA = [.14, .08, 0];
  const ok = createMeshKit();
  const prof = [
    [-3.1, .14, .16, 0], [-2.3, .30, .38, 0], [-1.3, .58, .72, 0], [-.3, .82, .94, -.02],
    [.72, .86, .92, -.04], [1.65, .70, .68, -.02], [2.4, .42, .40, .04], [2.9, .14, .14, .08],
  ];
  ok.lathe(prof, 24, (u, v, lp) => {
    const a = u * Math.PI * 2, up = -Math.cos(a), side = Math.abs(Math.sin(a));
    const jaw = up < -.15 && lp[1] > -1.5;
    const flank = lp[1] > -1.9 && lp[1] < -.4 && up < .32 && side > .65;
    const eye = lp[1] > 1.35 && lp[1] < 2.05 && up > .05 && up < .46 && side > .72;
    const saddle = lp[1] > -.9 && lp[1] < -.15 && up > .42;
    if (jaw || flank || eye) return '#f6fbfe';
    if (saddle) return '#6f8798';
    return '#0d1722';
  }, F_ORCA, { rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    ok.grid(8, 10, (u, v) => {
      const h = v * 1.52, lead = .38 - v * .58 - .16 * v * v, chord = .96 * (1 - v * .78);
      return [s * .12 * (1 - v * .76) * Math.sin(u * Math.PI), .74 + h, lead - u * chord, '#0f1924', F_ORCA];
    }, { flip: s > 0 });
    ok.grid(10, 8, (u, v) => {
      const span = u * 1.25, chord = .70 * Math.sin(Math.PI * (.12 + u * .82));
      return [s * (.72 + span), -.26 - u * .30 + .05 * Math.sin(v * Math.PI), .82 - u * .62 + (v - .5) * chord, '#0f1924', F_ORCA];
    }, { flip: s < 0 });
    ok.grid(10, 6, (u, v) => {
      const span = u * 1.32, chord = .62 * (1 - u * .72);
      return [s * (.05 + span), .04 * Math.sin(v * Math.PI), -3.02 - u * .50 - (v - .5) * chord, v > .5 ? '#0f1924' : '#e6f2f6', F_ORCA];
    }, { flip: s > 0 });
  }
  const mesh = new THREE.Mesh(ok.build(), mat);
  mesh.castShadow = true;
  return { mesh, dispose: () => { mesh.geometry.dispose(); mat.dispose(); } };
}

// 实时高频跳动 3D 锯齿电弧条带生成器（外层光晕带 + 内层高光白芯，确保 1280×720 下清晰锐利！）
function createLightningArcGroup(start, end, segs = 10, colorHex = '#3ceeff', coreHex = '#f2ffff', width = .24) {
  const grp = new THREE.Group();
  const buildRibbonGeo = () => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      uvs[i * 4] = 0; uvs[i * 4 + 1] = i / segs;
      uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = i / segs;
      if (i < segs) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    return geo;
  };
  const outerGeo = buildRibbonGeo();
  const innerGeo = buildRibbonGeo();
  const outerMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: .72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const innerMat = new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: .96, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  const inner = new THREE.Mesh(innerGeo, innerMat);
  outer.frustumCulled = false; inner.frustumCulled = false;
  grp.add(outer, inner);

  const sVec = new THREE.Vector3(...start), eVec = new THREE.Vector3(...end);
  const dir = new THREE.Vector3().subVectors(eVec, sVec).normalize();
  const up = Math.abs(dir.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const sideA = new THREE.Vector3().crossVectors(dir, up).normalize();
  const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

  const update = (t, seed = 0) => {
    const step = Math.floor(t * 22);
    const oPos = outerGeo.attributes.position, iPos = innerGeo.attributes.position;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const j1 = Math.sin(step * 17.3 + i * 9.7 + seed * 3.1) * .62 * env;
      const j2 = Math.cos(step * 23.1 + i * 11.3 - seed * 2.4) * .56 * env;
      const cx = sVec.x + (eVec.x - sVec.x) * u + sideA.x * j1 + sideB.x * j2;
      const cy = sVec.y + (eVec.y - sVec.y) * u + sideA.y * j1 + sideB.y * j2;
      const cz = sVec.z + (eVec.z - sVec.z) * u + sideA.z * j1 + sideB.z * j2;
      const ow = width * (.65 + .65 * env), iw = width * .28 * (.65 + .65 * env);
      oPos.setXYZ(i * 2,     cx - sideA.x * ow, cy - sideA.y * ow, cz - sideA.z * ow);
      oPos.setXYZ(i * 2 + 1, cx + sideA.x * ow, cy + sideA.y * ow, cz + sideA.z * ow);
      iPos.setXYZ(i * 2,     cx - sideA.x * iw, cy - sideA.y * iw, cz - sideA.z * iw);
      iPos.setXYZ(i * 2 + 1, cx + sideA.x * iw, cy + sideA.y * iw, cz + sideA.z * iw);
    }
    oPos.needsUpdate = true; iPos.needsUpdate = true;
    const flick = .68 + .32 * Math.sin(t * 48 + seed * 7);
    outerMat.opacity = .62 * flick; innerMat.opacity = .95 * flick;
  };
  update(0, 0);
  return {
    grp, update,
    dispose: () => { outerGeo.dispose(); innerGeo.dispose(); outerMat.dispose(); innerMat.dispose(); },
  };
}

// 高速旋转半透明白水空化螺旋涡流罩 Shader（掘鲸钻头专属！）
function createCavitationVortexMat(colorHex = '#b8f6ff') {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(colorHex) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float spiral = sin(vUv.x * 25.13 + vUv.y * 16.0 - uTime * 24.0);
        float rib = smoothstep(0.05, 0.85, spiral);
        float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float a = clamp(rib * fade * 0.42, 0.0, 0.52);
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.82, 0.45), vUv.y * 0.35), a);
      }`,
  });
}

// --- 3 Sculpted Hero-Grade Randomized Bosses ---
export function buildSculptedBoss(bossId) {
  const root = new THREE.Group();
  const isMechBoss = bossId === 'drill_leviathan' || bossId === 'abyss_drillwhale' || bossId === 'ghost_trawler';
  // 材质物理分流去塑料化：生物/锈铁 Boss 压低清漆并强化岩石/甲壳凹凸微腔 AO！
  const kitMat = createKitMaterial({
    clearcoat: isMechBoss ? .32 : .14,
    clearcoatRoughness: isMechBoss ? .24 : .42,
    envMapIntensity: isMechBoss ? .78 : .55,
    bumpStrength: isMechBoss ? .16 : .24,
    cavityAO: isMechBoss ? .18 : .22,
    noiseFreq: isMechBoss ? 4.0 : 3.4,
    side: THREE.DoubleSide,
    key: `boss-hero-${bossId}-v3`,
    microGrain: .020,
  });
  const k = createMeshKit();
  const F_FUR = [.58, .04, 0], F_OIL = [.16, .52, .16], F_CRUST = [.32, .34, .06];
  const F_GLOW = [.14, .06, 2.3], F_WEAK = [.12, .08, 2.6], F_STEEL = [.28, .82, 0];
  const F_RUST = [.78, .28, 0], F_WHITE = [.52, .06, 0], F_ORANGE = [.44, .10, 0], F_GLASS = [.06, .38, 0];

  const anim = {
    limbs: [],
    rotors: [],
    satellites: [],
    arcs: [],
    core: null,
    weakGlow: null,
    shield: null,
    shieldMat: null,
    hitMats: [kitMat],
    extraMats: [],
    extraGeos: [],
    shaderMats: [],
    pointLights: [],
  };

  if (bossId === 'oil_leopard') {
    // =========================================================================
    // BOSS 1: 蚀油巨豹 · 斑影 (Sculpted 15m Oil-Mutated Leopard Seal Predator)
    // Faces -Z toward the chasing penguins so players see its snarling jaws,
    // glowing amber eyes, jagged iridescent oil carapace & sweeping fore-flippers!
    // =========================================================================
    // Sleek organic predator torso along Z (-6.2 neck to +7.8 hind tail)
    const bodyProf = [
      [-5.6, 1.38, 1.18, -.32], [-4.2, 2.15, 1.68, -.28], [-2.0, 2.78, 1.98, -.16],
      [.5, 2.68, 1.92, -.06], [2.8, 2.18, 1.56, .04], [4.9, 1.42, 1.05, .14],
      [6.6, .78, .60, .20], [7.8, .28, .22, .22],
    ];
    k.lathe(bodyProf, 28, (u, v, lp) => {
      const a = u * Math.PI * 2, up = -Math.cos(a);
      const spot = Math.sin(lp[0] * 3.8 + lp[1] * 2.6) * Math.cos(lp[2] * 3.5 + lp[0] * 2.1);
      const oilPatch = up > -.08 && Math.sin(lp[1] * .85 + Math.cos(a * 3) * 1.4) > -.22;
      if (oilPatch) {
        const irid = Math.sin(lp[1] * 2.4 + a * 5);
        return irid > .45 ? '#5b288e' : (irid < -.45 ? '#1b5c6e' : '#181426');
      }
      if (up < -.30) return '#cfdce4';
      return spot > .35 ? '#8ca2b0' : (spot < -.40 ? '#2b3946' : '#4a5e6d');
    }, (u, v, lp) => (-Math.cos(u * Math.PI * 2) > -.08) ? F_OIL : F_FUR, { rot: [Math.PI / 2, 0, 0], center: [0, 1.75, 0] });

    // Sculpted Fierce Leopard Seal Head, Muzzle, Snarling Upper/Lower Jaws & White Fangs (facing -Z!)
    k.ball([0, 2.35, -6.1], [1.46, 1.24, 1.75], (u, v) => v > .52 ? '#1f1a30' : '#586c7c', F_FUR, 20, 12);
    // Upper snout & dark wet nose
    k.pill([0, 2.18, -7.85], [.96, .58, 1.18], '#3b4a58', F_FUR, { exp: .48, rot: [.08, 0, 0] });
    k.ball([0, 2.32, -8.98], [.34, .24, .22], '#11161e', F_OIL, 10, 8);
    // Sculpted lower jaw slightly ajar in fierce roar + crimson interior + 6 sharp ivory fangs!
    k.pill([0, 1.38, -7.55], [.78, .36, 1.02], '#5e707e', F_FUR, { exp: .45, rot: [-.26, 0, 0] });
    k.pill([0, 1.62, -7.45], [.62, .22, .80], '#8e2c3e', F_FUR, { exp: .5, rot: [-.16, 0, 0] });
    for (const s of [-1, 1]) {
      // Prominent canine fangs & smaller side teeth
      k.rod([s * .48, 1.88, -8.35], [s * .46, 1.38, -8.46], .13, .025, '#f6fbff', 7, F_WHITE);
      k.rod([s * .44, 1.48, -8.12], [s * .42, 1.84, -8.20], .10, .022, '#f6fbff', 7, F_WHITE);
      k.rod([s * .72, 1.92, -7.75], [s * .70, 1.56, -7.82], .09, .022, '#eaf4fa', 6, F_WHITE);
      // Heavy brow ridge + glowing amber predator eyes with slit pupils (completely unobstructed!)
      k.pill([s * .98, 2.84, -6.95], [.48, .20, .62], '#221b33', F_CRUST, { exp: .42, rot: [0, s * .32, -s * .22] });
      k.ball([s * 1.02, 2.55, -7.05], [.28, .24, .22], '#ffb82e', F_GLOW, 12, 8);
      k.ball([s * 1.08, 2.55, -7.24], [.07, .19, .08], '#120808', F_OIL, 8, 6);
      // Long stiff whiskers sweeping outward
      for (let w = 0; w < 4; w++) {
        k.tube([
          [s * .85, 2.02 + w * .10, -8.4 + w * .15],
          [s * 1.75, 1.92 + w * .08, -8.3 + w * .15],
          [s * 2.55, 1.72 + w * .04, -7.9 + w * .15],
        ], .032, '#d8eef8', 5, F_WHITE);
      }
    }

    // Jagged Iridescent Crude-Oil Hardened Carapace Plates & Spines along shoulders & spine
    for (let i = 0; i < 9; i++) {
      const z = -4.2 + i * 1.25;
      const h = 1.65 - Math.abs(i - 3) * .18;
      const col = i % 2 === 0 ? '#55218a' : '#24687a';
      k.rod([0, 3.15, z], [0, 3.15 + h, z + .55], .48, .08, col, 6, F_OIL);
      for (const s of [-1, 1]) {
        if (i < 6) {
          k.bevelBox([s * (1.85 - i * .12), 2.85 - i * .08, z], [.95, .42, 1.15], .12, i % 2 ? '#291a3d' : '#1d3b4c', F_OIL, [0, s * .25, -s * .45]);
          // Dripping iridescent oil icicles hanging off shoulder carapace
          k.rod([s * (2.35 - i * .12), 2.45, z], [s * (2.42 - i * .12), 1.35 - (i % 2) * .35, z], .14, .03, '#4e1f7c', 6, F_OIL);
        }
      }
    }

    // Glowing cracked oil-crust chest vent (subtle & integrated into chest, flares bright when Weak!)
    k.ring([0, 1.28, -5.85], [0, -.25, -1], .85, .62, .16, '#28163a', 14, 6, F_CRUST);
    const bodyMesh = new THREE.Mesh(k.build(), kitMat);
    bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
    root.add(bodyMesh);

    // Animated Sweeping Fore-Flippers & Split Hind-Flippers (articulated!)
    for (const s of [-1, 1]) {
      const fk = createMeshKit();
      fk.grid(12, 8, (u, v) => {
        const span = u * 4.4, sweep = u * 2.5 + u * u * 1.1;
        const chord = 2.05 * Math.sin(Math.PI * (.08 + u * .86));
        const thick = .24 * (1 - u * .65) * Math.sin(v * Math.PI);
        const ridge = Math.sin(v * Math.PI * 5) * .05;
        return [s * span, -.25 * u + thick + ridge, sweep + (v - .5) * chord, u > .5 ? '#2c1b44' : '#3d4f5f', u > .5 ? F_OIL : F_FUR];
      }, { flip: s < 0 });
      const fin = new THREE.Mesh(fk.build(), kitMat);
      fin.position.set(s * 2.35, 1.25, -2.4);
      fin.castShadow = true; root.add(fin);
      anim.limbs.push({ mesh: fin, phase: s > 0 ? 0 : Math.PI * .35, kind: 'fin', side: s });

      // Hind tail fluke
      const hk = createMeshKit();
      hk.grid(10, 6, (u, v) => {
        const span = u * 2.8, spread = s * (.35 + u * 1.65 + (v - .5) * 1.4);
        return [spread, .35 * Math.sin(v * Math.PI), span, '#2d3d4d', F_FUR];
      }, { flip: s > 0 });
      const hind = new THREE.Mesh(hk.build(), kitMat);
      hind.position.set(0, 1.65, 7.2);
      root.add(hind);
      anim.limbs.push({ mesh: hind, phase: s > 0 ? 0 : Math.PI, kind: 'tail', side: s });
    }

    // Chest weak-spot fissure crystal (compact & crisp, glows bright gold on weak state without blowing out!)
    const coreMat = new THREE.MeshStandardMaterial({ color: '#e85a18', emissive: '#c83408', emissiveIntensity: 1.15, roughness: .24 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.56, 0), coreMat);
    core.scale.set(1.25, .85, .65);
    core.position.set(0, 1.28, -5.95);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);

  } else if (bossId === 'net_squid') {
    // =========================================================================
    // BOSS 2: 缠网巨鱿 · 幽触 (Sculpted Colossal Deep-Sea Squid Tangled in Ghost Nets & Debris)
    // Dramatic reared-up silhouette so its towering glowing mantle, scalloped arrow fins,
    // piercing golden eyes & 8 net-tangled suckered tentacles command the full horizon!
    // =========================================================================
    // Reared-up bioluminescent torpedo mantle (angles steeply upward toward +Z so mantle towers above head!)
    const mantleProf = [
      [-2.8, 1.75, 1.65, 0], [-1.4, 2.25, 2.02, 0], [.6, 2.72, 2.28, 0],
      [3.0, 2.84, 2.34, 0], [5.6, 2.38, 1.98, 0], [8.0, 1.56, 1.30, 0],
      [10.0, .72, .62, 0], [11.2, .14, .14, 0],
    ];
    k.lathe(mantleProf, 28, (u, v, lp) => {
      const a = u * Math.PI * 2;
      const biolum = Math.sin(lp[1] * 2.2 + Math.cos(a * 6) * 1.8);
      const stripe = Math.sin(a * 12 + lp[1] * .6);
      if (biolum > .64) return '#ff6ca8';
      if (stripe > .52) return '#88286b';
      return v > .72 ? '#3e1848' : '#581e54';
    }, F_OIL, { rot: [Math.PI / 2 - .52, 0, 0], center: [0, 5.4, 1.6] });

    // Sculpted scalloped muscular arrow fins towering near rear mantle apex
    for (const s of [-1, 1]) {
      k.grid(12, 8, (u, v) => {
        const span = u * 5.2, along = 5.4 + u * 2.8 + (v - .5) * 4.8 * Math.sin(Math.PI * (.1 + u * .8));
        const y = 5.4 + along * Math.sin(.52) + .35 * Math.sin(u * 5 + v * 3);
        const z = 1.6 + along * Math.cos(.52);
        return [s * (1.45 + span), y, z, u > .58 ? '#ff5c96' : '#8a2a6c', F_OIL];
      }, { flip: s < 0 });
    }

    // Muscular Head Crown, Huge Deep-Sea Eyelids + Piercing Golden Horizontal-Pupil Eyes + Dark Beak!
    k.ball([0, 3.85, -2.5], [2.35, 2.05, 2.10], '#4d1a4c', F_OIL, 20, 12);
    for (const s of [-1, 1]) {
      // Heavy arched brow & prominent glowing golden deep-sea eyes facing straight toward players!
      k.ring([s * 1.65, 4.15, -3.55], [s * .38, .08, -.92], .95, .86, .18, '#2b0e32', 18, 6, F_CRUST);
      k.ball([s * 1.60, 4.15, -3.65], [.76, .70, .56], '#ffd844', [.14, .06, 1.35], 14, 10);
      k.ball([s * 1.72, 4.15, -4.16], [.42, .15, .14], '#0e0a14', F_OIL, 10, 6);
    }
    // Curved dark chitin parrot beak nestled beneath head
    k.rod([0, 2.85, -4.35], [0, 1.92, -4.95], .52, .10, '#181020', 8, F_STEEL);
    k.rod([0, 2.55, -4.45], [0, 3.10, -4.85], .36, .08, '#24182e', 8, F_STEEL);

    // Dense Tangled Ghost-Net Rope Strands, Multi-Ribbed Maritime Buoys & Crushed Plastic Debris Wrapped Around Reared Mantle!
    for (let i = 0; i < 7; i++) {
      const along = -1.2 + i * 1.55;
      const yc = 5.4 + along * Math.sin(.52), zc = 1.6 + along * Math.cos(.52);
      const rx = 2.75 - Math.abs(i - 2.5) * .22, ry = 2.30 - Math.abs(i - 2.5) * .18;
      k.ring([0, yc, zc], [Math.sin(i) * .18, -Math.sin(.52), Math.cos(.52)], rx + .14, ry + .14, .15, i % 2 ? '#e4b35e' : '#b87d34', 24, 6, F_RUST);
      for (const s of [-1, 1]) {
        k.rod([s * rx, yc + ry * .55, zc], [s * rx * .85, yc - ry * .55, zc + 1.3], .08, .08, '#e8c074', 6, F_RUST, false);
      }
      const bx = (i % 2 ? 1 : -1) * (rx + .36), by = yc + ((i % 3) - 1) * .95;
      k.ball([bx, by, zc], [.56, .48, .56], i % 2 ? '#f07834' : '#fff0cb', F_ORANGE, 12, 8);
      k.ring([bx, by, zc], [0, 1, 0], .59, .59, .09, '#204e64', 12, 5, F_STEEL);
    }
    // Crushed blue PET bottle & floating debris stuck in net webbing
    k.rod([-2.7, 6.2, 2.2], [-2.0, 7.1, 3.0], .36, .34, '#64d4de', 10, F_GLASS);
    k.rod([-2.0, 7.1, 3.0], [-1.82, 7.35, 3.22], .19, .19, '#ee7c30', 8, F_ORANGE);

    const squidBody = new THREE.Mesh(k.build(), kitMat);
    squidBody.castShadow = true; squidBody.receiveShadow = true;
    root.add(squidBody);

    // 8 Articulated Thick S-Curved Suckered Tentacles (sweeping wide & low so face & mantle stay dramatic and crisp!)
    for (let t = 0; t < 8; t++) {
      const tk = createMeshKit();
      const ang = ((t / 7) - .5) * 2.55;
      const isClub = t === 1 || t === 6;
      const len = isClub ? 8.8 : 6.8;
      const pts = [], rads = [];
      for (let j = 0; j < 11; j++) {
        const u = j / 10;
        const flareX = Math.sin(ang) * (1.6 + u * (isClub ? 5.2 : 4.2)) + Math.sin(u * Math.PI * 2 + t) * .55;
        const archY = Math.cos(ang * .8) * .55 - u * 2.15 + Math.sin(u * Math.PI * 1.4) * .85;
        const reachZ = -u * len;
        pts.push([flareX, archY, reachZ]);
        const clubBulge = isClub && u > .72 && u < .92 ? .42 : 0;
        rads.push(Math.max(.14, .66 * (1 - u * .76) + clubBulge));
      }
      tk.tube(pts, rads, t % 2 ? '#a82e70' : '#7a205c', 12, F_OIL);
      for (let j = 2; j < 10; j++) {
        const p = pts[j], r = rads[j] * .44;
        tk.ball([p[0], p[1] - rads[j] * .75, p[2]], [r, r * .65, r], '#ffd6e6', F_WHITE, 7, 5);
      }
      tk.ring(pts[4], [0, 0, 1], rads[4] + .14, rads[4] + .14, .09, '#e8bc66', 12, 5, F_RUST);
      tk.ring(pts[7], [0, 0, 1], rads[7] + .12, rads[7] + .12, .08, '#e8bc66', 10, 4, F_RUST);
      if (t % 2 === 0) tk.ball([pts[6][0], pts[6][1] + .38, pts[6][2]], .36, '#f47832', F_ORANGE, 8, 6);

      const limb = new THREE.Mesh(tk.build(), kitMat);
      limb.position.set(Math.sin(ang) * 1.65, 2.75, -3.5);
      limb.castShadow = true; root.add(limb);
      anim.limbs.push({ mesh: limb, phase: t * .85, kind: 'tentacle', baseAng: ang });
    }

    // Compact faceted bio-luminescent weak gem tucked cleanly under beak (rich magenta glow, zero white washout!)
    const coreMat = new THREE.MeshStandardMaterial({ color: '#e62e7a', emissive: '#c4125e', emissiveIntensity: 1.15, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.58, 0), coreMat);
    core.position.set(0, 2.55, -4.85);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);

  } else if (bossId === 'drill_leviathan') {
    // =========================================================================
    // BOSS 3: 黑潮钻舰 · 利维坦 (Icebreaker-Tanker-Grade Industrial Oil-Rig Dreadnought!)
    // Twin-pontoon icebreaker hulls, lattice oil derrick, cylindrical storage tanks,
    // pipe manifolds, 6-spoke red valves, brass riveted portholes, twin cannon arms & spinning drill!
    // =========================================================================
    // 1. Twin Sculpted Curved Icebreaker Pontoon Hulls (anti-fouling red + navy steel + white waterline + rubber fenders)
    for (const s of [-1, 1]) {
      const px = s * 4.35;
      for (const side of [-1, 1]) {
        k.grid(16, 10, (u, v) => {
          const z = -5.8 + u * 11.6;
          const bowTaper = u < .28 ? Math.pow(u / .28, .55) : (u > .84 ? Math.pow((1 - u) / .16, .62) : 1);
          const halfW = (1.65 * bowTaper) * (.45 + .55 * Math.pow(v, .65));
          const y = -.35 + v * 2.55 + (u < .25 ? (1 - u / .25) * .45 * v : 0);
          const col = v < .30 ? '#8e2824' : (v < .37 ? '#e6f0f4' : (v > .90 ? '#e67428' : '#1b3548'));
          return [px + side * halfW, y, z, col, v < .30 ? F_RUST : F_STEEL];
        }, { flip: side > 0 });
      }
      // Flat deck cap + rubber fenders + bollards
      k.bevelBox([px, 2.24, 0], [2.95, .24, 9.6], .08, '#365062', F_STEEL);
      for (let f = -3; f <= 3; f += 2) {
        k.bevelBox([px + s * 1.72, 1.35, f * 1.2], [.28, .62, .85], .08, '#141e26', F_RUST);
      }
    }
    // 2. Massive Cross-Deck Platform + Oil Storage Tanks + Pipe Manifold + 6-Spoke Red Valves!
    k.bevelBox([0, 2.75, .4], [11.6, 1.15, 8.8], .22, '#213c4f', F_STEEL);
    k.bevelBox([0, 3.38, .4], [11.9, .18, 9.1], .05, '#e8782c', F_ORANGE);
    // Twin pressurized crude oil dome tanks on rear deck
    for (const s of [-1, 1]) {
      k.rod([s * 3.4, 3.45, 2.6], [s * 3.4, 4.95, 2.6], 1.55, 1.55, '#d8702c', 18, F_ORANGE);
      k.ball([s * 3.4, 4.95, 2.6], [1.55, .62, 1.55], '#e9883a', F_ORANGE, 16, 8);
      k.ring([s * 3.4, 4.2, 2.6], [0, 1, 0], 1.60, 1.60, .09, '#233c4e', 18, 5, F_STEEL);
      // Curved crude-oil transfer pipes with red 6-spoke industrial valves!
      k.tube([[s * 3.4, 5.4, 2.6], [s * 2.8, 5.8, .8], [s * 1.6, 4.2, -1.8]], .22, '#7d95a4', 10, F_STEEL);
      k.valve([s * 2.6, 4.35, -1.2], [0, 1, 0], .42, '#dc3e2e');
      k.valve([s * 4.4, 3.85, -2.6], [0, 0, -1], .38, '#dc3e2e');
    }
    // 3. Armored Command Bridge with Panoramic Slanted Glass, Brass Riveted Portholes, Handrails & Twin Smokestacks
    k.bevelBox([0, 4.55, .2], [5.8, 2.25, 4.8], .18, '#ebf4f8', F_WHITE);
    k.bevelBox([0, 5.75, .2], [6.2, .22, 5.2], .06, '#233e52', F_STEEL);
    // Slanted dark bridge windshield facing -Z with mullions
    k.bevelBox([0, 4.95, -2.24], [4.6, 1.02, .12], .03, '#102b3d', F_GLASS, [.16, 0, 0]);
    for (const mx of [-1.5, 0, 1.5]) k.bevelBox([mx, 4.95, -2.28], [.12, 1.06, .14], .02, '#eef5f8', F_WHITE, [.16, 0, 0]);
    // 4 Brass riveted glowing warm portholes facing -Z
    for (const px of [-2.0, -.7, .7, 2.0]) k.porthole([px, 3.92, -2.24], [0, 0, -1], .34, '#c29a4c', '#ffe49e', 1.75, 8);
    // Steel double safety railings along front deck
    for (let p = -5; p <= 5; p++) k.rod([p * 1.05, 3.45, -3.95], [p * 1.05, 4.35, -3.95], .045, .045, '#d6e6ee', 6, F_STEEL);
    k.rod([-5.3, 4.32, -3.95], [5.3, 4.32, -3.95], .05, .05, '#eef6fa', 6, F_STEEL);
    k.rod([-5.3, 3.90, -3.95], [5.3, 3.90, -3.95], .04, .04, '#d6e6ee', 6, F_STEEL);

    // 4. Tall 4-Chord Z-Braced Steel Lattice Drilling Derrick Tower + Twin Marine Smokestacks + Searchlights
    const dCorners = [[-1.65, -1.1], [1.65, -1.1], [1.65, 1.7], [-1.65, 1.7]];
    for (const [cx, cz] of dCorners) {
      k.rod([cx, 5.8, cz], [cx * .32, 12.6, .3 + (cz - .3) * .32], .14, .09, '#f2b82c', 7, F_STEEL);
    }
    for (let lv = 0; lv < 4; lv++) {
      const t0 = lv / 4, t1 = (lv + 1) / 4;
      const y0 = 5.8 + t0 * 6.8, y1 = 5.8 + t1 * 6.8;
      const s0 = 1 - t0 * .68, s1 = 1 - t1 * .68;
      for (let i = 0; i < 4; i++) {
        const a = dCorners[i], b = dCorners[(i + 1) % 4];
        const pA0 = [a[0] * s0, y0, .3 + (a[1] - .3) * s0], pB0 = [b[0] * s0, y0, .3 + (b[1] - .3) * s0];
        const pB1 = [b[0] * s1, y1, .3 + (b[1] - .3) * s1];
        k.rod(pA0, pB0, .065, .065, '#f2b82c', 5, F_STEEL, false);
        k.rod(pA0, pB1, .055, .055, '#d69820', 5, F_STEEL, false);
      }
    }
    // Crown pulley block & HDR beacon atop derrick
    k.bevelBox([0, 12.75, .3], [1.45, .45, 1.35], .08, '#e86826', F_ORANGE);
    k.ball([0, 13.35, .3], .36, '#ff6832', F_GLOW, 10, 8);
    // Twin angled industrial exhaust smokestacks
    for (const s of [-1, 1]) {
      k.rod([s * 2.2, 5.75, 1.85], [s * 2.5, 8.6, 2.3], .52, .44, '#e66c28', 14, F_ORANGE);
      k.ring([s * 2.48, 8.5, 2.28], [s * .1, 1, .15], .48, .48, .12, '#1c2b36', 14, 5, F_STEEL);
      // Armored floodlight pods
      k.bevelBox([s * 3.1, 5.95, -2.1], [.65, .52, .55], .08, '#1e3545', F_STEEL);
      k.ball([s * 3.1, 5.95, -2.4], .26, '#fff0b2', F_GLOW, 10, 6);
    }
    // Armored Reactor Grill Frame facing -Z (cross-barred steel louver so glowing furnace reads crisp!)
    k.ring([0, 2.65, -4.16], [0, 0, -1], 1.55, 1.55, .28, '#1a3040', 18, 6, F_STEEL);
    for (let g = -2; g <= 2; g++) {
      k.rod([g * .48, 1.38, -4.38], [g * .48, 3.92, -4.38], .075, .075, '#1e3545', 6, F_STEEL);
      k.rod([-1.25, 2.65 + g * .48, -4.38], [1.25, 2.65 + g * .48, -4.38], .065, .065, '#1e3545', 6, F_STEEL);
    }

    const rigMesh = new THREE.Mesh(k.build(), kitMat);
    rigMesh.castShadow = true; rigMesh.receiveShadow = true;
    root.add(rigMesh);

    // 5. Twin Articulated Hydraulic Oil-Cannon Arms (animate sway & recoil!)
    for (const s of [-1, 1]) {
      const ak = createMeshKit();
      ak.bevelBox([0, 0, 0], [1.65, 1.65, 2.4], .18, '#264256', F_STEEL);
      ak.bevelBox([0, .92, .2], [1.2, .42, 1.6], .08, '#e8742a', F_ORANGE);
      ak.rod([0, .08, -1.0], [0, -.06, -4.8], .46, .34, '#1a2c38', 14, F_STEEL);
      ak.ring([0, -.06, -4.65], [0, 0, 1], .44, .44, .11, '#ff6824', 14, 6, F_GLOW);
      ak.rod([0, .55, -.8], [0, .42, -3.2], .14, .14, '#a2b8c6', 8, F_STEEL);
      const arm = new THREE.Mesh(ak.build(), kitMat);
      arm.position.set(s * 6.3, 3.25, -2.2);
      arm.castShadow = true; root.add(arm);
      anim.limbs.push({ mesh: arm, phase: s > 0 ? 0 : Math.PI, kind: 'cannon', side: s });
    }

    // 6. High-Speed Spinning Helical Steel Ice-Breaker Drill Cone + Rotating Bridge Radar
    const dk = createMeshKit();
    dk.rod([0, 0, -3.2], [0, 0, 2.4], .18, 1.65, '#8fa6b5', 14, F_STEEL);
    for (let i = 0; i < 6; i++) {
      const z = -2.7 + i * .92, r = .36 + i * .26;
      dk.ring([0, 0, z], [.15, .15, 1], r, r, .15, i % 2 ? '#ff7426' : '#d6e6ee', 14, 5, F_STEEL);
    }
    const drill = new THREE.Mesh(dk.build(), kitMat);
    drill.position.set(0, 1.05, -6.2);
    root.add(drill);
    anim.rotors.push({ mesh: drill, axis: 'z', speed: 7.5 });

    const rk = createMeshKit();
    rk.bevelBox([0, 0, 0], [2.4, .18, .28], .04, '#f2f8fc', F_WHITE);
    rk.bevelBox([0, .14, 0], [.5, .14, .36], .03, '#e86c28', F_ORANGE);
    const radar = new THREE.Mesh(rk.build(), kitMat);
    radar.position.set(0, 6.25, -.95);
    root.add(radar);
    anim.rotors.push({ mesh: radar, axis: 'y', speed: 3.2 });

    // Glowing Overload Oil-Core Furnace nested deep inside front armor grill (rich molten amber, zero white washout!)
    const coreMat = new THREE.MeshStandardMaterial({ color: '#e85214', emissive: '#c82806', emissiveIntensity: 1.25, roughness: .22 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.12, 18, 14), coreMat);
    core.position.set(0, 2.65, -3.72);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);
  } else if (bossId === 'crown_starfish') {
    // =========================================================================
    // BOSS 4: 棘冠魔星 · 绯噬（电影级精雕：18片碎裂骨片+肉褶牙床+24根弯钩双排骨牙+18冠刺+14藤壶+吸盘鳞列触腕+双层裙边口腕水母！）
    // =========================================================================
    const F_CORAL = [.84, .05, 0], F_FLESH = [.46, .12, .08], F_THORN = [.22, .22, 1.35];
    // 钙化珊瑚背甲穹顶（凹凸褶皱+石灰岩肌理）
    k.grid(30, 14, (u, v) => {
      const a = u * Math.PI * 2;
      const rScale = 1 + .10 * Math.sin(a * 5) + .06 * Math.cos(a * 10);
      const r = Math.sin(v * Math.PI * .78) * 4.55 * rScale;
      const z = Math.cos(v * Math.PI * .78) * 2.75;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * .92;
      const isEdge = v > .64;
      const bump = Math.sin(a * 14 + v * 10) * .20 + Math.cos(a * 7 - v * 13) * .10;
      const col = isEdge ? '#6e2846' : (Math.sin(a * 7 + v * 11) > .38 ? '#d4c3ac' : '#ece4d6');
      return [x, 4.9 + y + bump, z + .55, col, isEdge ? F_FLESH : F_CORAL];
    }, { wrapU: true });
    // 18 根粗细参差弯折钙化冠刺
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + .08;
      const len = 1.05 + (i % 3) * .58 + (i % 5 === 0 ? .5 : 0);
      const r0 = 2.65 + (i % 2) * .45;
      const bx = Math.cos(a) * r0, by = 4.9 + Math.sin(a) * (r0 * .9);
      const mid = [bx * 1.15, by + Math.sin(a) * .42 + len * .45, .35];
      const tip = [bx * 1.32, by + (Math.sin(a) > -.2 ? len : .15), -.35 - (i % 2) * .35];
      k.tube([[bx, by, .65], mid, tip], [.40 + (i % 2) * .08, .22, .055], i % 2 ? '#e8dcc8' : '#d0beaa', 6, F_CORAL);
    }
    // 14 枚火山口状多孔藤壶簇
    for (let b = 0; b < 14; b++) {
      const ba = b * .47 + .2;
      const br = 2.4 + (b % 3) * .68;
      const bx = Math.cos(ba) * br, by = 4.9 + Math.sin(ba) * (br * .88);
      k.lathe([[0, .38], [.22, .32], [.40, .18]], 8, '#cbbca6', F_CORAL, { rot: [-Math.PI * .5, 0, ba], center: [bx, by, -.22] });
      k.ball([bx, by, -.24], [.14, .14, .08], '#3b242c', F_FLESH, 6, 4);
    }
    // 拆掉方正积木骨片！改为 20 块大小交错起伏的圆润有机钙化骨结节 + 暗绯肉褶牙床 + 双排 24 根弯钩骨牙！
    for (let p = 0; p < 20; p++) {
      const pa = (p / 20) * Math.PI * 2;
      const rr = 2.38 + Math.sin(p * 3.7) * .12;
      const px = Math.cos(pa) * rr, py = 4.95 + Math.sin(pa) * (rr * .86);
      k.ball([px, py, -1.84 - (p % 3) * .08], [.44 + (p % 2) * .12, .38 + (p % 3) * .06, .34], p % 2 ? '#e2d3bc' : '#c8b69d', F_CORAL, 8, 6);
      k.ball([Math.cos(pa) * 2.04, 4.95 + Math.sin(pa) * 1.74, -1.66], [.38, .34, .32], p % 2 ? '#4d102c' : '#641838', F_FLESH, 7, 5);
      if (p % 2 === 0) k.rod([px * 1.08, py + .08, -1.96], [px * 1.18, py + .14, -2.28], .14, .04, '#efe4d0', 5, F_CORAL);
    }
    // 外排 16 根弯钩长骨牙
    for (let f = 0; f < 16; f++) {
      const fa = (f / 16) * Math.PI * 2;
      const fx = Math.cos(fa) * 2.15, fy = 4.95 + Math.sin(fa) * 1.84;
      const mx = Math.cos(fa) * 1.68, my = 4.95 + Math.sin(fa) * 1.42;
      const tx = Math.cos(fa + .10) * 1.12, ty = 4.95 + Math.sin(fa + .10) * .94;
      k.tube([[fx, fy, -1.88], [mx, my, -2.42], [tx, ty, -2.68]], [.24 + (f % 2) * .05, .14, .025], f % 2 ? '#f7f1e4' : '#ded0b6', 6, F_WHITE);
    }
    // 内排 8 根参差交错内钩毒牙
    for (let f = 0; f < 8; f++) {
      const fa = (f / 8) * Math.PI * 2 + .2;
      const fx = Math.cos(fa) * 1.76, fy = 4.95 + Math.sin(fa) * 1.48;
      const tx = Math.cos(fa - .12) * .94, ty = 4.95 + Math.sin(fa - .12) * .78;
      k.tube([[fx, fy, -1.78], [Math.cos(fa) * 1.32, 4.95 + Math.sin(fa) * 1.12, -2.18], [tx, ty, -2.35]], [.18, .11, .02], '#f2cbd8', 6, F_WHITE);
    }
    const starBody = new THREE.Mesh(k.build(), kitMat);
    starBody.castShadow = true; starBody.receiveShadow = true;
    root.add(starBody);

    // Swirling Magenta Acid Vortex Maw Disc + Inner Core Gem
    const mawMat = createVortexMawMat();
    const mawGeo = new THREE.CircleGeometry(1.92, 28);
    mawGeo.rotateY(Math.PI);
    const mawDisc = new THREE.Mesh(mawGeo, mawMat);
    mawDisc.position.set(0, 4.85, -1.66);
    root.add(mawDisc);
    anim.shaderMats.push(mawMat);
    anim.extraMats.push(mawMat);
    anim.extraGeos.push(mawGeo);

    const coreMat = new THREE.MeshStandardMaterial({ color: '#ff3ca8', emissive: '#e01482', emissiveIntensity: 1.35, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.42, 0), coreMat);
    core.position.set(0, 4.85, -1.78);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);

    // 10 条精雕触腕（腹面双列吸盘肉瘤 + 背甲条纹梯度 + 粗壮弯钩紫红毒刺鳞列！）
    for (let i = 0; i < 10; i++) {
      const ak = createMeshKit();
      const ang = (i / 10) * Math.PI * 2 + .18;
      const isLow = Math.sin(ang) < -.15;
      const reach = isLow ? 8.8 : 9.6;
      const pts = [], rads = [];
      for (let j = 0; j < 11; j++) {
        const u = j / 10;
        const dx = Math.cos(ang) * (2.5 + u * reach);
        const dy = Math.sin(ang) * (1.8 + u * 4.4) - (isLow ? u * 2.1 : 0) + Math.sin(u * Math.PI * 1.45 + i) * 1.15;
        const dz = -u * (isLow ? 4.4 : 2.1) + Math.cos(u * Math.PI * 1.2 + i) * 1.25;
        pts.push([dx, dy, dz]);
        rads.push(Math.max(.14, 1.02 * (1 - u * .80)));
      }
      ak.tube(pts, rads, (u, v) => (v > .65 ? '#7c244c' : (i % 2 ? '#4d1432' : '#641c40')), 11, F_FLESH);
      for (let j = 1; j < 10; j++) {
        const p = pts[j], r = rads[j];
        // 腹面双列吸盘肉瘤（面对玩家）
        for (const s of [-1, 1]) {
          ak.ball([p[0] + s * r * .36, p[1] - r * .55, p[2] - r * .48], [r * .28, r * .24, r * .22], '#f0a6be', F_FLESH, 6, 4);
        }
        // 背面环状鳞片压条 + 粗壮弯钩毒刺
        ak.ring(p, [Math.cos(ang), Math.sin(ang), 0], r * 1.04, r * 1.04, .09, '#8c2a54', 9, 4, F_FLESH);
        for (let s = 0; s < 3; s++) {
          const sa = s * 2.1 + j * 1.3;
          const ox = Math.cos(sa) * r * .72, oy = Math.sin(sa) * r * .72;
          ak.tube([
            [p[0] + ox, p[1] + oy, p[2]],
            [p[0] + ox * 1.65, p[1] + oy * 1.65 + .18, p[2] - .26],
            [p[0] + ox * 2.35, p[1] + oy * 2.35, p[2] - .52],
          ], [.16, .095, .022], '#ff489a', 5, F_THORN);
        }
      }
      const arm = new THREE.Mesh(ak.build(), kitMat);
      arm.position.set(0, 4.65, .2);
      arm.castShadow = true;
      root.add(arm);
      anim.limbs.push({ mesh: arm, phase: i * .68, kind: 'star_arm', side: Math.cos(ang) >= 0 ? 1 : -1 });
    }

    // 4 颗升级双层伞盖 + 波浪垂裙 + 4 瓣褶皱口腕 + 8 条细腻 S 形触须水母卫星！
    const jellyBellMat = createFresnelMat('#ff72ea', .92);
    const jellyInnerMat = createFresnelMat('#64f6ff', .72);
    const jellyBellGeo = new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI * .62);
    const jellyInnerGeo = new THREE.SphereGeometry(.66, 12, 9, 0, Math.PI * 2, 0, Math.PI * .64);
    const jellySkirtGeo = (() => {
      const sk = createMeshKit();
      sk.grid(18, 3, (u, v) => {
        const a = u * Math.PI * 2, r = .92 + v * .18 + Math.sin(a * 9) * .10 * v;
        return [Math.cos(a) * r, -v * .42, Math.sin(a) * r, '#ff92ee', F_THORN];
      }, { wrapU: true });
      return sk.build();
    })();
    const jellyTentGeo = (() => {
      const tk = createMeshKit();
      for (let o = 0; o < 4; o++) {
        const oa = (o / 4) * Math.PI * 2 + .35;
        tk.grid(5, 3, (u, v) => {
          const y = -.15 - u * 1.65, r = .16 + Math.sin(u * 6 + o) * .11, w = (v - .5) * .25 * (1 - u * .45);
          return [Math.cos(oa) * r - Math.sin(oa) * w, y, Math.sin(oa) * r + Math.cos(oa) * w, '#ffd4fa', F_THORN];
        });
      }
      for (let t = 0; t < 8; t++) {
        const ta = (t / 8) * Math.PI * 2;
        tk.tube([
          [Math.cos(ta) * .56, -.10, Math.sin(ta) * .56],
          [Math.cos(ta + .32) * .72, -.98, Math.sin(ta + .32) * .72],
          [Math.cos(ta - .28) * .42, -1.95, Math.sin(ta - .28) * .42],
          [Math.cos(ta + .20) * .26, -2.75, Math.sin(ta + .20) * .26],
        ], [.040, .032, .024, .014], t % 2 ? '#ff88ee' : '#74f8ff', 5, F_THORN);
      }
      return tk.build();
    })();
    anim.shaderMats.push(jellyBellMat, jellyInnerMat);
    anim.extraMats.push(jellyBellMat, jellyInnerMat);
    anim.extraGeos.push(jellyBellGeo, jellyInnerGeo, jellySkirtGeo, jellyTentGeo);
    for (let j = 0; j < 4; j++) {
      const jg = new THREE.Group();
      const bell = new THREE.Mesh(jellyBellGeo, jellyBellMat);
      const inner = new THREE.Mesh(jellyInnerGeo, jellyInnerMat); inner.position.y = .14;
      const skirt = new THREE.Mesh(jellySkirtGeo, jellyBellMat); skirt.position.y = -.04;
      const jTent = new THREE.Mesh(jellyTentGeo, kitMat);
      jg.add(bell, inner, skirt, jTent);
      jg.scale.setScalar(.86 + (j % 2) * .22);
      root.add(jg);
      anim.satellites.push({ mesh: jg, phase: (j / 4) * Math.PI * 2, rad: 8.8 + (j % 2) * 1.4, baseY: 5.4 + (j % 2) * 2.4 });
    }

  } else if (bossId === 'kelp_kingcrab') {
    // =========================================================================
    // BOSS 5: 森海巨螯 · 锈钳（电影级精雕：多面棱角甲壳+真铁链缠绕+锯齿剪刀刃+镂空铁丝蟹笼+碎窗格栅+铜舷窗+实时 3D 电弧！）
    // =========================================================================
    const F_SHELL = [.42, .22, 0], F_KELP = [.42, .14, .18], F_EYE = [.12, .08, 2.8];
    const F_DARKSHELL = [.56, .22, 0], F_CHAIN = [.26, .88, 0];
    k.pill([0, 2.85, -1.2], [3.6, 1.55, 2.85], '#6c2416', F_DARKSHELL, { exp: .55 });
    k.bevelBox([0, 2.25, -3.45], [2.4, 1.15, .95], .22, '#4e180e', F_DARKSHELL);
    for (const s of [-1, 1]) {
      k.bevelBox([s * .45, 2.05, -3.95], [.65, .75, .42], .14, '#88341c', F_DARKSHELL, [0, s * .18, -s * .14]);
      k.rod([s * 1.25, 3.8, -3.2], [s * 1.38, 4.95, -3.65], .16, .12, '#782a18', 8, F_DARKSHELL);
      k.ball([s * 1.42, 5.15, -3.72], [.38, .44, .36], '#58ff88', F_EYE, 12, 10);
      k.rod([s * 2.1, 3.9, -2.8], [s * 2.8, 4.5, -3.8], .26, .04, '#46140c', 6, F_DARKSHELL);
    }

    // 锈蚀渔船驾驶舱（增雕拼板缝、碎玻璃窗框横竖 mullions、铆钉铜舷窗、滑轮吊臂与真正镂空铁丝网蟹笼！）
    const sh = { rx: -.08, ry: .06, rz: -.11 };
    k.bevelBox([0, 4.95, .8], [7.8, 2.4, 8.2], .52, '#3d4c4c', F_RUST, [sh.rx, sh.ry, sh.rz]);
    // 船体侧甲板防撞木条与铆钉接缝
    for (let st = -3; st <= 3; st += 2) {
      k.bevelBox([st * 1.15, 5.05, -3.32], [.16, 2.1, .16], .02, '#5a3022', F_RUST, [sh.rx, sh.ry, sh.rz]);
    }
    k.bevelBox([0, 6.25, .6], [8.3, .38, 8.6], .08, '#9e4428', F_RUST, [sh.rx, sh.ry, sh.rz]);
    // 船头双铆钉铜舷窗
    for (const px of [-2.4, 2.4]) k.porthole([px, 5.45, -3.38], [0, 0, -1], .44, '#c29648', '#52f69c', 1.45, 10);
    // 主驾驶舱与锈木拼缝
    k.bevelBox([0, 7.35, .15], [5.8, 2.4, 5.4], .16, '#8f462c', F_RUST, [sh.rx, sh.ry, sh.rz]);
    for (let py = 6.7; py <= 8.0; py += .45) {
      k.bevelBox([0, py, -2.56], [5.7, .06, .10], .01, '#4c2618', F_RUST, [sh.rx, sh.ry, sh.rz]);
    }
    k.bevelBox([0, 9.25, -.35], [4.6, 1.9, 4.1], .14, '#7a503a', F_RUST, [sh.rx, sh.ry, sh.rz]);
    k.bevelBox([0, 10.35, -.35], [5.2, .26, 4.6], .06, '#3b4a4a', F_STEEL, [sh.rx, sh.ry, sh.rz]);
    // 破碎翡翠玻璃窗 + 横竖窗框 mullions + 锯齿裂纹片！
    for (const wx of [-1.25, 0, 1.25]) {
      k.bevelBox([wx, 9.35, -2.42], [.98, .92, .08], .02, '#4eff9c', [.10, .12, 2.2], [sh.rx, sh.ry, sh.rz]);
      k.rod([wx - .50, 9.35, -2.47], [wx + .50, 9.35, -2.47], .038, .038, '#2b241e', 5, F_STEEL);
      k.rod([wx, 8.88, -2.47], [wx, 9.82, -2.47], .038, .038, '#2b241e', 5, F_STEEL);
      // 碎裂三角形窗渣角（使用 k.v + k.tri 顶点索引）
      const v0 = k.v([wx - .48, 9.80, -2.48], [0, 0, -1], '#2b3a34', F_STEEL);
      const v1 = k.v([wx - .18, 9.80, -2.48], [0, 0, -1], '#2b3a34', F_STEEL);
      const v2 = k.v([wx - .48, 9.38, -2.48], [0, 0, -1], '#2b3a34', F_STEEL);
      k.tri(v0, v1, v2);
    }
    // 滑轮吊臂与铁丝吊缆
    k.rod([1.6, 10.2, .8], [3.9, 13.4, -1.8], .22, .16, '#5c3c2e', 8, F_RUST);
    k.ring([3.9, 13.1, -1.8], [0, 0, 1], .36, .36, .08, '#9aa8aa', 10, 4, F_STEEL);
    k.chain([3.9, 12.7, -1.8], [4.55, 5.8, 1.65], 9, .22, '#2d3438');
    // 护栏与烟囱、雷达桅杆
    for (let p = -3; p <= 3; p++) {
      k.rod([p * 1.1, 6.4, -3.55], [p * 1.1, 7.45, -3.55], .048, .048, '#a66238', 6, F_RUST);
    }
    k.rod([-3.3, 7.42, -3.55], [3.3, 7.42, -3.55], .055, .055, '#c27a48', 6, F_RUST);
    k.rod([-1.6, 10.2, 1.4], [-1.9, 12.6, 1.8], .42, .36, '#5c3c2e', 10, F_RUST);
    k.rod([.6, 10.4, -.5], [.8, 13.8, -.4], .12, .08, '#9aa8aa', 8, F_STEEL);
    k.rod([-.2, 12.8, -.4], [1.8, 12.8, -.4], .08, .08, '#a66238', 6, F_RUST);
    for (let b = 0; b < 10; b++) {
      const bx = -3.2 + b * .72;
      k.lathe([[0, .28], [.16, .24], [.28, .12]], 8, '#cbbba2', F_RUST, { rot: [-Math.PI * .5, 0, 0], center: [bx, 5.0 + Math.sin(b * 2) * .45, -3.32] });
      if (b % 2 === 0) k.tube([[bx, 6.1, -3.5], [bx + .2, 4.7, -3.8], [bx - .15, 3.6, -3.9]], .14, '#3da858', 5, F_KELP);
    }
    // 2 只真正可透视的镂空铁丝网框架蟹笼（四角钢柱+顶底钢框+细密纵横栅栏，告别实心方块！）
    for (const s of [-1, 1]) {
      const cx = s * 4.55, cy = 4.65, cz = 1.65;
      const hw = .82, hh = .74, hd = .96;
      k.rod([s * 3.85, 6.4, cz], [cx, cy + hh, cz], .06, .06, '#584438', 6, F_RUST);
      // 4 角立柱
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        k.rod([cx + sx * hw, cy - hh, cz + sz * hd], [cx + sx * hw, cy + hh, cz + sz * hd], .055, .055, '#54463b', 5, F_STEEL);
      }
      // 顶、中、底矩形钢框与网线
      for (const ly of [-hh, 0, hh]) {
        k.rod([cx - hw, cy + ly, cz - hd], [cx + hw, cy + ly, cz - hd], .042, .042, '#8c7258', 5, F_STEEL, false);
        k.rod([cx - hw, cy + ly, cz + hd], [cx + hw, cy + ly, cz + hd], .042, .042, '#8c7258', 5, F_STEEL, false);
        k.rod([cx - hw, cy + ly, cz - hd], [cx - hw, cy + ly, cz + hd], .042, .042, '#8c7258', 5, F_STEEL, false);
        k.rod([cx + hw, cy + ly, cz - hd], [cx + hw, cy + ly, cz + hd], .042, .042, '#8c7258', 5, F_STEEL, false);
      }
      for (let g = -2; g <= 2; g++) {
        const ox = g * hw * .36;
        k.rod([cx + ox, cy - hh, cz - hd], [cx + ox, cy + hh, cz - hd], .028, .028, '#9a8066', 4, F_STEEL, false);
        k.rod([cx + ox, cy - hh, cz + hd], [cx + ox, cy + hh, cz + hd], .028, .028, '#9a8066', 4, F_STEEL, false);
        const oz = g * hd * .36;
        k.rod([cx - hw, cy - hh, cz + oz], [cx - hw, cy + hh, cz + oz], .028, .028, '#9a8066', 4, F_STEEL, false);
        k.rod([cx + hw, cy - hh, cz + oz], [cx + hw, cy + hh, cz + oz], .028, .028, '#9a8066', 4, F_STEEL, false);
      }
      // 笼内荧光绿诱饵浮球增强透视层次
      k.ball([cx, cy - .12, cz], .24, '#4eff9c', [.10, .14, 1.8], 7, 5);
    }
    const crabBody = new THREE.Mesh(k.build(), kitMat);
    crabBody.castShadow = true; crabBody.receiveShadow = true;
    root.add(crabBody);

    // 3. 多面棱角甲壳巨螯 + 密集藤壶 + 锯齿剪刀咬合刃 + 一环扣一环紧缠铁链（k.chain）+ 波浪海藻 + 实时 3D 电弧！
    for (const s of [-1, 1]) {
      const big = s > 0;
      const ck = createMeshKit();
      ck.rod([0, 0, 0], [s * 2.2, -.2, -1.6], .92, 1.05, '#a83c24', 8, F_SHELL);
      ck.ball([s * 2.2, -.2, -1.6], [1.18, 1.08, 1.18], '#b84226', F_SHELL, 9, 7);
      const sc = big ? 1.24 : 1.06;
      // 圆弧拱顶多层覆瓦状甲壳（暗锈铁铜红，告别生硬红砖方盒！）
      ck.pill([s * 3.1, -.35, -3.9], [1.72 * sc, 1.34 * sc, 2.28 * sc], '#5c1f12', F_DARKSHELL, { exp: .46, rot: [0, -s * .28, s * .12] });
      ck.pill([s * 3.1, .34 * sc, -3.7], [1.46 * sc, .62 * sc, 1.92 * sc], '#7c2b18', F_DARKSHELL, { exp: .42, rot: [0, -s * .28, s * .12] });
      ck.pill([s * 3.1, -.88 * sc, -3.8], [1.42 * sc, .54 * sc, 1.82 * sc], '#42140c', F_DARKSHELL, { exp: .42, rot: [0, -s * .28, s * .12] });
      // 钳侧护脊锐齿增强轮廓张力
      for (let sp = 0; sp < 4; sp++) {
        ck.rod([s * (4.15 - sp * .2), .18 * sc, -2.9 - sp * .65], [s * (4.65 - sp * .2), .58 * sc, -3.1 - sp * .65], .22, .035, '#3b120a', 5, F_DARKSHELL);
      }
      // 钳背钙化藤壶
      for (let b = 0; b < 5; b++) {
        ck.lathe([[0, .24], [.14, .20], [.22, .10]], 7, '#d4c4aa', F_RUST, { center: [s * (2.6 + b * .32), .88 * sc, -2.9 - b * .48] });
      }
      // 上下弯钩剪刀刃 + 5 对锯齿咬合臼齿
      ck.tube([[s * 3.1, .38 * sc, -5.0], [s * 2.4, .98 * sc, -6.5], [s * 1.4, .32 * sc, -7.5]], [.72 * sc, .56 * sc, .18 * sc], '#98321c', 9, F_DARKSHELL);
      ck.tube([[s * 3.1, -.95 * sc, -5.0], [s * 2.35, -1.04 * sc, -6.4], [s * 1.5, -.28 * sc, -7.3]], [.66 * sc, .48 * sc, .16 * sc], '#5c1c10', 9, F_DARKSHELL);
      for (let t = 0; t < 5; t++) {
        const u = t / 4;
        ck.rod([s * (2.8 - u * 1.1), .25 * sc, -5.2 - u * 1.8], [s * (2.7 - u * 1.1), -.18 * sc, -5.3 - u * 1.8], .19 * sc, .04 * sc, '#ede0c2', 5, F_WHITE);
        ck.rod([s * (2.75 - u * 1.1), -.68 * sc, -5.25 - u * 1.7], [s * (2.65 - u * 1.1), -.22 * sc, -5.35 - u * 1.7], .18 * sc, .04 * sc, '#e6d6b6', 5, F_WHITE);
      }
      for (let t = 0; t < 3; t++) {
        ck.rod([s * (3.55 + t * .2), .85 * sc, -3.1 - t * .7], [s * (3.92 + t * .25), 1.75 * sc, -3.2 - t * .7], .24, .035, '#4c160e', 5, F_DARKSHELL);
      }
      // 真正一环扣一环紧缠巨螯铁链（k.chain）
      for (let l = 0; l < 6; l++) {
        const a0 = (l / 6) * Math.PI * 2, a1 = ((l + 1) / 6) * Math.PI * 2;
        ck.chain(
          [s * 3.1 + Math.cos(a0) * 1.1 * sc, -.35 + Math.sin(a0) * 1.32 * sc, -3.9 + Math.cos(a0) * .9 * sc],
          [s * 3.1 + Math.cos(a1) * 1.1 * sc, -.35 + Math.sin(a1) * 1.32 * sc, -3.9 + Math.cos(a1) * .9 * sc],
          3, .22, '#22282d'
        );
      }
      // 波浪宽幅海藻飘带
      ck.grid(7, 3, (u, v) => [
        s * (2.1 + u * 2.8), .85 - u * 2.4 + Math.sin(u * 10) * .25, -3.6 + (v - .5) * .95 * (1 - u * .35),
        u > .5 ? '#4cd468' : '#267c3c', F_KELP,
      ]);
      ck.ball([s * 2.9, .95, -4.7], .28, '#7cffec', [.10, .10, 2.8], 8, 6);
      const claw = new THREE.Mesh(ck.build(), kitMat);
      claw.position.set(s * 2.6, 2.75, -2.2);
      claw.castShadow = true;
      root.add(claw);
      // 跨巨螯实时跳动 3D 锯齿电弧！
      const arc = createLightningArcGroup([s * 2.9, .95, -4.7], [s * 1.6, .35, -7.2], 9, '#48ffea', '#f4ffff', .22);
      claw.add(arc.grp);
      anim.arcs.push({ update: arc.update, seed: s * 3.7 });
      anim.extraGeos.push(); // disposed via arc.dispose
      anim.extraMats.push({ dispose: arc.dispose });
      anim.limbs.push({ mesh: claw, phase: s > 0 ? 0 : Math.PI * .7, kind: 'claw', side: s });
    }

    // 4. 6 Heavy Articulated Crab Walking Legs (3 per side!)
    for (const s of [-1, 1]) {
      for (let idx = 0; idx < 3; idx++) {
        const lk = createMeshKit();
        const zOff = -.6 + idx * 1.9;
        lk.rod([0, 0, 0], [s * 3.2, 1.5, -.4], .56, .46, '#963420', 8, F_SHELL);
        lk.rod([s * 3.2, 1.5, -.4], [s * 5.8, -.4, -.2], .46, .34, '#a83c24', 8, F_SHELL);
        lk.rod([s * 5.8, -.4, -.2], [s * 6.9, -2.6, -.1], .34, .09, '#702418', 7, F_SHELL);
        const leg = new THREE.Mesh(lk.build(), kitMat);
        leg.position.set(s * 3.0, 2.7, zOff);
        leg.castShadow = true;
        root.add(leg);
        anim.limbs.push({ mesh: leg, phase: idx * 1.2 + (s > 0 ? 0 : Math.PI), kind: 'crab_leg', side: s });
      }
    }

    // Glowing emerald wheelhouse furnace core nestled in crab mouthplate
    const coreMat = new THREE.MeshStandardMaterial({ color: '#4cff9c', emissive: '#1cc86c', emissiveIntensity: 1.45, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.58, 0), coreMat);
    core.position.set(0, 3.05, -3.78);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);

  } else if (bossId === 'abyss_drillwhale') {
    // =========================================================================
    // BOSS 6: 深渊掘鲸 · 矿噬 MK-IX (1:1 Concept Fidelity!)
    // 20m armored black-titanium & brushed-gold mechanical sperm whale facing -Z,
    // TRIPLE counter-rotating molten diamond drillheads, dual volumetric cyan
    // searchlights, 6 violet plasma dorsal fins, 6 hex cyan reactor cores & sparking tail cables!
    // =========================================================================
    const F_DARK = [.28, .84, 0], F_BRASS = [.24, .88, .12], F_PLASMA = [.10, .12, 2.5], F_MOLTEN = [.14, .22, 2.7], F_HEX = [.10, .14, 2.6];
    // 1. Armored Mechanical Whale Hull along Z (-6.2 brow to +12.5 tail)
    const whaleProf = [
      [-6.0, 2.55, 2.55, .35], [-4.2, 3.15, 3.10, .25], [-1.0, 3.38, 3.22, .12],
      [2.6, 3.05, 2.86, .08], [5.8, 2.24, 2.15, .14], [8.5, 1.50, 1.45, .35],
      [10.8, .92, .88, .75], [12.4, .45, .42, 1.15],
    ];
    k.lathe(whaleProf, 22, (u, v, lp) => {
      const a = u * Math.PI * 2, up = -Math.cos(a);
      if (v > .22 && v < .34 && up > -.2) return '#c89b3c'; // Brushed gold collar band!
      if (v < .20 && Math.abs(Math.sin(a)) > .7 && up < -.15) return '#f2b824'; // Hazard stripe jaw band
      return up > .35 ? '#1b2632' : (up < -.32 ? '#343c48' : '#263442');
    }, (u, v) => (v > .22 && v < .34) ? F_BRASS : F_DARK, { rot: [Math.PI / 2, 0, 0], center: [0, 3.85, 1.2] });

    // 装甲接缝压条、铆钉线、侧翼液压连杆、散热百叶格栅 + 护栏十字防护探照灯 + 背鳍钛底座！
    k.bevelBox([0, 4.95, -3.55], [5.2, 2.65, 4.8], .36, '#1e2834', F_DARK);
    for (const seamZ of [-4.6, -2.2, 1.4, 4.6, 7.6]) {
      k.ring([0, 3.85, seamZ], [0, 0, 1], seamZ < 0 ? 3.22 : (seamZ > 5 ? 1.9 : 3.26), seamZ < 0 ? 3.12 : (seamZ > 5 ? 1.85 : 3.14), .09, '#3d4c5a', 18, 4, F_DARK);
    }
    k.bevelBox([0, 6.28, -2.1], [2.4, .75, 2.4], .18, '#364654', F_DARK);
    k.bevelBox([0, 6.38, -3.28], [1.75, .42, .12], .03, '#70f2ff', F_HEX);
    // Gold shoulder armor collar plates + 侧翼液压连杆 + 6片散热百叶格栅！
    for (const s of [-1, 1]) {
      k.bevelBox([s * 2.95, 4.35, -1.65], [1.15, 3.45, 2.6], .18, '#c6983c', F_BRASS, [0, 0, -s * .16]);
      // 侧翼液压连杆
      k.rod([s * 2.75, 3.2, -1.0], [s * 3.75, 2.75, .6], .16, .16, '#9cb0bc', 7, F_DARK);
      k.rod([s * 3.05, 3.75, -.8], [s * 3.85, 3.0, .4], .12, .12, '#c89a3e', 7, F_BRASS);
      // 6 片斜置钛合金散热百叶格栅
      for (let g = 0; g < 6; g++) {
        k.bevelBox([s * 3.25, 3.35 + g * .28, -2.65], [.22, .08, 1.35], .02, '#141d26', F_DARK, [0, 0, s * .35]);
      }
      // 铆钉线（沿着上脊两侧）
      for (let r = 0; r < 6; r++) {
        k.ball([s * 2.45, 5.45 - r * .22, -4.4 + r * 1.45], .09, '#9baab4', F_DARK, 5, 4);
      }
      // Jagged serrated jaw teeth under snout
      for (let t = 0; t < 4; t++) {
        k.rod([s * (1.85 + t * .1), 3.35, -5.2 + t * .75], [s * (1.75 + t * .1), 2.75, -5.3 + t * .75], .22, .03, '#b8c4cc', 5, F_DARK);
      }
      // 3x2 Glowing Hexagonal Electric-Cyan Reactor Cores embedded in armored flanks!
      for (let h = 0; h < 3; h++) {
        const hz = -.2 + h * 2.25;
        const hx = s * (3.25 - h * .34);
        k.ring([hx, 3.85 - h * .14, hz], [s, 0, 0], .92, .92, .18, '#162430', 6, 5, F_DARK);
        k.rod([hx - s * .14, 3.85 - h * .14, hz], [hx + s * .08, 3.85 - h * .14, hz], .72, .72, '#3ceeff', 6, F_HEX);
      }
      // Heavy external coolant transfer pipes sweeping toward tail
      k.tube([[s * 2.8, 4.4, -1.6], [s * 3.4, 3.2, 1.5], [s * 2.5, 3.0, 5.2], [s * 1.4, 3.6, 8.2]], .18, '#6f8290', 7, F_DARK);
      // Armored black-gold pectoral flipper fins
      k.bevelBox([s * 4.4, 2.35, 1.2], [3.6, .34, 1.85], .10, '#222f3c', F_DARK, [.08, s * .25, -s * .28]);
      k.bevelBox([s * 5.8, 1.92, 1.55], [1.1, .38, 1.9], .06, '#c89a3e', F_BRASS, [.08, s * .25, -s * .28]);
      // 双探照灯 + 金属十字防护格栅！
      k.rod([s * 1.45, 6.25, -3.55], [s * 1.45, 6.25, -5.85], .68, .76, '#263442', 14, F_DARK);
      k.ball([s * 1.45, 6.25, -5.85], [.62, .62, .18], '#e6ffff', F_HEX, 12, 8);
      k.rod([s * 1.45 - .64, 6.25, -6.02], [s * 1.45 + .64, 6.25, -6.02], .055, .055, '#1d2934', 5, F_DARK);
      k.rod([s * 1.45, 5.61, -6.02], [s * 1.45, 6.89, -6.02], .055, .055, '#1d2934', 5, F_DARK);
      // 4 根断裂尾缆接入实时高频跳动 3D 锯齿电弧！
      k.tube([[s * 2.1, 3.3, 6.2], [s * 3.6, 2.6, 8.4], [s * 4.2, 3.8, 10.6]], .11, '#263442', 6, F_DARK);
      k.tube([[s * 1.5, 4.1, 7.2], [s * 3.1, 4.8, 9.6], [s * 4.0, 5.2, 11.4]], .09, '#c6983c', 6, F_BRASS);
      k.ball([s * 4.2, 3.8, 10.6], .24, '#7cf6ff', F_HEX, 6, 4);
      const tArc = createLightningArcGroup([s * 4.2, 3.8, 10.6], [s * 4.0, 5.2, 11.4], 8, '#3ceeff', '#ffffff', .24);
      root.add(tArc.grp);
      anim.arcs.push({ update: tArc.update, seed: s * 4.2 });
      anim.extraMats.push({ dispose: tArc.dispose });
    }

    // 6 Towering Trapezoidal Violet-Blue Plasma Dorsal Cooling Fins + 金属底座与冷却导管!
    for (let f = 0; f < 6; f++) {
      const fz = -1.2 + f * 1.68;
      const fh = 2.65 - Math.abs(f - 2.2) * .28;
      k.bevelBox([0, 6.45 - f * .14, fz], [.92, .56, 1.38], .08, '#1a2530', F_DARK);
      k.bevelBox([0, 6.8 + fh * .35 - f * .14, fz], [.38, fh, 1.05], .06, '#263444', F_DARK, [-.24, 0, 0]);
      k.bevelBox([0, 6.9 + fh * .38 - f * .14, fz - .06], [.22, fh * .88, .72], .04, '#b85eff', F_PLASMA, [-.24, 0, 0]);
    }
    // Wide armored whale tail fluke sweeping upward!
    for (const s of [-1, 1]) {
      k.bevelBox([s * 2.6, 5.2, 13.4], [4.6, .34, 2.4], .12, '#1d2936', F_DARK, [.48, -s * .28, s * .14]);
      k.bevelBox([s * 4.6, 5.65, 13.9], [.8, .38, 2.1], .08, '#c6983c', F_BRASS, [.48, -s * .28, s * .14]);
    }

    const whaleBody = new THREE.Mesh(k.build(), kitMat);
    whaleBody.castShadow = true; whaleBody.receiveShadow = true;
    root.add(whaleBody);

    // 2. 三联熔金钻头 + 机械传动主轴 + 护领法兰盘 + 高速旋转半透明白水空化螺旋涡流罩！
    const F_DRILL_HOT = [.16, .32, 1.38];
    const cavMat = createCavitationVortexMat('#b8f6ff');
    const cavGeo = new THREE.CylinderGeometry(1.56, .22, 4.6, 18, 1, true);
    cavGeo.rotateX(Math.PI * .5);
    cavGeo.translate(0, 0, -1.8);
    anim.shaderMats.push(cavMat);
    anim.extraMats.push(cavMat);
    anim.extraGeos.push(cavGeo);
    const drillPositions = [[0, 4.15, -6.15, 1.08, 1], [-1.72, 2.35, -5.85, .94, -1], [1.72, 2.35, -5.85, .94, 1]];
    for (const [dx, dy, dz, sc, dir] of drillPositions) {
      const dk = createMeshKit();
      // 护领螺栓法兰盘与传动主轴
      dk.ring([0, 0, 1.35], [0, 0, 1], 1.56, 1.56, .22, '#c89a3e', 14, 5, F_BRASS);
      dk.rod([0, 0, 1.8], [0, 0, 1.1], .62, .62, '#2d3b48', 10, F_DARK);
      dk.rod([0, 0, 1.2], [0, 0, -4.2], 1.38, .12, '#1d2228', 12, F_DARK);
      for (let r = 0; r < 6; r++) {
        const rz = .8 - r * .78;
        const rad = Math.max(.26, 1.44 - r * .21);
        dk.ring([0, 0, rz], [.18, .18, 1], rad, rad, .16, r % 2 ? '#d8761c' : '#963814', 12, 5, F_DRILL_HOT);
        for (let t = 0; t < 4; t++) {
          const ta = (t / 4) * Math.PI * 2 + r * .55;
          dk.rod([Math.cos(ta) * rad, Math.sin(ta) * rad, rz], [Math.cos(ta) * (rad + .38), Math.sin(ta) * (rad + .38), rz - .18], .14, .03, '#ffbc48', 5, F_DRILL_HOT);
        }
      }
      const dGrp = new THREE.Group();
      dGrp.add(new THREE.Mesh(dk.build(), kitMat), new THREE.Mesh(cavGeo, cavMat));
      dGrp.position.set(dx, dy, dz);
      dGrp.scale.setScalar(sc);
      root.add(dGrp);
      anim.rotors.push({ mesh: dGrp, axis: 'z', speed: dir * 9.5 });
    }

    // 3. Dual Volumetric Cyan Searchlight Beams projecting ahead (-Z)!
    const beamMat = createVolBeamMat('#7cf0ff', .18);
    const beamGeo = new THREE.ConeGeometry(2.6, 18.0, 16, 1, true);
    beamGeo.translate(0, -9.0, 0);
    beamGeo.rotateX(-Math.PI / 2);
    for (const s of [-1, 1]) {
      const bm = new THREE.Mesh(beamGeo, beamMat);
      bm.position.set(s * 1.45, 6.25, -5.85);
      bm.rotation.set(.18, s * .08, 0);
      root.add(bm);
    }
    anim.extraMats.push(beamMat);
    anim.extraGeos.push(beamGeo);

    // Core furnace diamond tucked inside jaw throat
    const coreMat = new THREE.MeshStandardMaterial({ color: '#42f2ff', emissive: '#18b8ff', emissiveIntensity: 1.5, roughness: .20 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.72, 0), coreMat);
    core.position.set(0, 3.05, -5.6);
    root.add(core);
    anim.core = core;
    anim.hitMats.push(coreMat);

  } else if (bossId === 'scrap_albatross') {
    // =========================================================================
    // BOSS 7: 废港巨鸥 · 塑翼王 (Sculpted Raptor-Beak Albatross + Layered Steel/Tarp Wings + Integrated Rainbow Sac!)
    // =========================================================================
    const F_BONE = [.84, .05, 0], F_IRON = [.36, .78, 0], F_RED = [.16, .16, 2.5], F_TAPE = [.68, .12, 0];
    // Sculpted raptor torso sloping smoothly down into chest cavity
    k.lathe([
      [-5.8, .20, .18, .2], [-3.6, 1.65, 1.35, .1], [-.4, 2.55, 2.05, 0],
      [2.4, 2.25, 1.85, -.1], [4.6, 1.40, 1.25, .12], [6.0, .86, .82, .32],
    ], 18, (u, v) => (v > .74 ? '#6e2e24' : (-Math.cos(u * Math.PI * 2) > .2 ? '#d2c9bc' : '#2e2a2c')), F_BONE, { rot: [Math.PI / 2, 0, 0], center: [0, 5.2, .4] });
    // Industrial oil-barrel & netting collar framing the translucent chest sac seamlessly!
    k.ring([0, 4.15, -2.1], [0, .28, -1], 2.05, 1.85, .28, '#2f2928', 16, 5, F_IRON);
    k.bevelBox([0, 5.55, -2.65], [3.1, .34, 1.4], .06, '#e2b62c', F_TAPE, [.35, 0, 0]);
    // Fierce crested raptor head, twin-segment hooked bronze beak & glowing slit scarlet eyes facing -Z
    k.ball([0, 6.38, -5.25], [1.36, 1.12, 1.56], '#c8bfb2', F_BONE, 14, 10);
    k.bevelBox([0, 7.15, -4.95], [1.15, .32, 1.75], .06, '#3c3430', F_IRON, [.22, 0, 0]);
    k.tube([[0, 6.32, -6.55], [0, 6.12, -8.35], [0, 5.18, -9.25], [0, 4.55, -8.95]], [.64, .42, .22, .05], '#b87f2c', 9, F_IRON);
    k.tube([[0, 5.68, -6.45], [0, 5.58, -8.05]], [.38, .12], '#4a3228', 7, F_IRON);
    for (const s of [-1, 1]) {
      k.bevelBox([s * .84, 6.62, -6.12], [.54, .22, .28], .04, '#ff2e18', F_RED, [0, -s * .32, -s * .24]);
      k.bevelBox([s * .88, 6.90, -6.08], [.78, .18, .62], .04, '#241e1e', F_IRON, [.15, -s * .2, -s * .36]);
    }
    // Tail fan + hazard plates
    for (let tf = -3; tf <= 3; tf++) {
      k.bevelBox([tf * .68, 4.90, 6.9], [.62, .12, 3.4], .04, tf % 2 ? '#4d2c26' : '#c8a228', F_TAPE, [.14, tf * .14, 0]);
    }
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));

    const sacMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
          float swirl = 0.5 + 0.5 * sin(vUv.x * 20.0 + vUv.y * 14.0 - uTime * 3.8);
          vec3 c1 = vec3(1.0, 0.34, 0.56), c2 = vec3(0.24, 0.92, 0.90), c3 = vec3(1.0, 0.80, 0.24);
          vec3 col = mix(mix(c1, c2, swirl), c3, pow(1.0 - ndv, 1.45));
          gl_FragColor = vec4(col * 1.18, 0.54 + (1.0 - ndv) * 0.42);
        }`,
    });
    const sacGeo = new THREE.SphereGeometry(1.68, 22, 16); sacGeo.scale(1.08, .88, 1.18);
    const sac = new THREE.Mesh(sacGeo, sacMat); sac.position.set(0, 4.18, -2.35); root.add(sac);
    anim.shaderMats.push(sacMat); anim.extraMats.push(sacMat); anim.extraGeos.push(sacGeo);

    // Dual 9.8m Layered Steel-Frame & Jagged Scrap-Feather Wings!
    for (const s of [-1, 1]) {
      const wk = createMeshKit();
      wk.rod([0, 0, 0], [s * 4.8, 1.5, -.8], .42, .28, '#2d323a', 8, F_IRON);
      wk.rod([s * 4.8, 1.5, -.8], [s * 10.2, .1, 1.4], .28, .14, '#5a3224', 7, F_IRON);
      wk.grid(12, 6, (u, v) => {
        const span = u * 9.8;
        const arch = Math.sin(u * Math.PI * .72) * 1.45;
        const jag = v > .78 ? Math.abs(Math.sin(u * 26.0)) * .95 : 0;
        const z = -.9 + u * 2.2 + v * (3.9 - u * 1.7) + jag;
        const stripe = Math.floor(u * 8) % 2 === 0;
        const col = v > .72 ? (stripe ? '#e6b824' : '#18181c') : (stripe ? '#9c3c24' : '#3a586a');
        return [s * span, arch - v * .65, z, col, F_TAPE];
      }, { flip: s < 0 });
      // Multi-tiered corrugated primary wing feathers & dangling chains
      for (let f = 0; f < 6; f++) {
        const fx = s * (1.8 + f * 1.42);
        wk.bevelBox([fx, .2 + (f % 2) * .35 - f * .08, 3.0 - f * .22], [.82, .10, 3.2 - f * .18], .02, f % 2 ? '#b84226' : '#2e687c', F_TAPE, [.22, s * .18, 0]);
        if (f % 2 === 0) wk.bevelBox([fx, .35, 1.8 - f * .16], [.64, .12, 1.6], .02, '#e2b824', F_TAPE, [.12, s * .12, 0]);
      }
      const wing = new THREE.Mesh(wk.build(), kitMat);
      wing.position.set(s * 1.9, 5.7, -1.2); wing.castShadow = true; root.add(wing);
      anim.limbs.push({ mesh: wing, phase: s > 0 ? 0 : .4, kind: 'wing', side: s });
    }
    const coreMat = new THREE.MeshStandardMaterial({ color: '#ff6c38', emissive: '#e03e12', emissiveIntensity: 1.4, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.56, 0), coreMat); core.position.set(0, 4.18, -3.95); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'tempest_manta') {
    // =========================================================================
    // BOSS 8: 雷暴蝠鲼 · 沧溟 (22m Sculpted Diamond Lightning Manta — Zero Soapbox Body!)
    // =========================================================================
    const F_SKIN = [.28, .48, .12], F_ARC = [.10, .12, 2.8], F_DARK = [.30, .82, 0], F_COP = [.28, .86, 0];
    const mantaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uWeak: { value: 0 } }, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; varying vec3 vP, vN, vV; void main(){ vUv=uv; vP=position; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime, uWeak; varying vec2 vUv; varying vec3 vP, vN, vV;
        void main(){
          float fres = pow(1.0 - clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.1);
          float vein = pow(max(1.0 - abs(sin(vP.x * 1.1 + sin(vP.z * 0.9 - uTime * 3.4) * 1.85)), 0.0), 7.5);
          vec3 body = mix(vec3(0.03, 0.11, 0.24), vec3(0.09, 0.25, 0.48), 0.5 + 0.5 * vUv.y);
          vec3 bolt = mix(vec3(0.32, 0.94, 1.0), vec3(1.0, 0.84, 0.32), uWeak * 0.7);
          vec3 col = body + bolt * (vein * 1.45 + fres * 0.82);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    anim.shaderMats.push(mantaMat); anim.extraMats.push(mantaMat);
    // Sleek sculpted hydrofoil central ridge fuselage (no boxy pill!)
    const spineK = createMeshKit();
    spineK.lathe([
      [-5.2, .42, .22, 0], [-3.2, 2.15, .86, .18], [0.0, 2.85, 1.25, .28], [3.6, 1.65, .72, .08], [6.4, .58, .32, -.12],
    ], 18, () => '#16345c', F_SKIN, { rot: [Math.PI / 2, 0, 0], center: [0, 4.45, .4] });
    const spineMesh = new THREE.Mesh(spineK.build(), mantaMat); spineMesh.castShadow = true; root.add(spineMesh);
    // Graceful forward cephalic horns, wide-set lightning eyes, 4 dorsal Tesla coils & whip tail!
    for (const s of [-1, 1]) {
      k.tube([[s * 1.9, 4.35, -3.6], [s * 2.45, 4.25, -6.2], [s * 1.75, 4.55, -8.2]], [.62, .38, .12], '#18365e', 10, F_SKIN);
      k.ball([s * 2.85, 4.72, -3.85], [.40, .30, .30], '#86faff', F_ARC, 10, 7);
      // Twin dorsal copper Tesla coil pylons arcing energy!
      for (const tz of [-1.4, 1.2]) {
        const tx = s * 1.35;
        k.rod([tx, 5.15, tz], [tx, 6.75, tz], .24, .18, '#283644', 8, F_DARK);
        k.ring([tx, 5.85, tz], [0, 1, 0], .38, .38, .08, '#c88c38', 10, 4, F_COP);
        k.ring([tx, 6.32, tz], [0, 1, 0], .34, .34, .08, '#c88c38', 10, 4, F_COP);
        k.ball([tx, 6.95, tz], .26, '#84faff', F_ARC, 8, 6);
      }
      k.tube([[s * 1.6, 3.6, -.8], [s * 2.7, 2.0, .6], [s * 2.2, .9, 2.4]], .10, '#2a3440', 6, F_DARK);
    }
    const tailPts = Array.from({ length: 12 }, (_, i) => [Math.sin(i * .55) * .65, 4.3 - i * .15, 3.2 + i * 1.15]);
    k.tube(tailPts, tailPts.map((_, i) => Math.max(.08, .48 * (1 - i / 12))), '#142a48', 7, F_SKIN);
    k.ball(tailPts[11], .36, '#7cf6ff', F_ARC, 8, 6);
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));

    // Sweeping 22m Thick Curved Double-Sided Diamond Lightning Wings (raised cleanly in front view!)
    for (const s of [-1, 1]) {
      const wk = createMeshKit();
      wk.grid(16, 10, (u, v) => {
        const span = u * 11.4;
        const chord = (1.0 - Math.pow(u, 1.15) * .88) * 8.6;
        const sweep = -2.8 + u * 2.6 + (v - .35) * chord;
        const cam = Math.sin(v * Math.PI) * (.72 * (1 - u * .7));
        const glide = Math.sin(u * Math.PI * .72) * 1.65;
        return [s * span, glide + cam, sweep, '#1a3a66', F_SKIN];
      }, { flip: s < 0 });
      const wg = wk.build();
      const wing = new THREE.Mesh(wg, mantaMat);
      wing.position.set(s * .8, 4.45, -.4); wing.rotation.x = .22; wing.castShadow = true; root.add(wing);
      anim.limbs.push({ mesh: wing, phase: s > 0 ? 0 : .25, kind: 'manta_wing', side: s });
      const arc = createLightningArcGroup([s * 1.35, 6.95, -1.4], [s * 9.8, 5.4, .2], 12, '#62f2ff', '#ffffff', .30);
      root.add(arc.grp); anim.arcs.push({ update: arc.update, seed: s * 5.1 }); anim.extraMats.push({ dispose: arc.dispose });
    }
    const pOrbMat = new THREE.MeshStandardMaterial({ color: '#5ce8ff', emissive: '#38b8ff', emissiveIntensity: 1.9, roughness: .15 });
    const pOrbGeo = new THREE.IcosahedronGeometry(.82, 1);
    anim.extraMats.push(pOrbMat); anim.extraGeos.push(pOrbGeo);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(pOrbGeo, pOrbMat); root.add(m);
      anim.satellites.push({ mesh: m, phase: (i / 4) * Math.PI * 2, rad: 9.2, baseY: 5.0 + (i % 2) * 1.8 });
    }
    const coreMat = new THREE.MeshStandardMaterial({ color: '#78fbff', emissive: '#22d0ff', emissiveIntensity: 1.7, roughness: .18 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.64, 0), coreMat); core.position.set(0, 4.25, -4.65); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'plastic_turtle') {
    // =========================================================================
    // ROAMING BOSS ①: 塑潮巨龟 · 厄壳 (Sculpted Hex-Plate Ancient Carapace + Hawk-Beak Head + Trash Mountain!)
    // =========================================================================
    const F_SHELL = [.68, .18, 0], F_BRONZE = [.36, .68, 0], F_GLOW = [.12, .14, 2.3], F_RUB = [.94, .03, 0], F_PLAS = [.44, .18, 0];
    // Dark weathered carapace shell inner glow bed
    k.grid(24, 12, (u, v) => {
      const a = u * Math.PI * 2, phi = v * Math.PI * .62;
      const r = Math.sin(phi) * 5.05;
      const y = 2.6 + Math.cos(phi) * 3.55;
      return [Math.cos(a) * r, y, Math.sin(a) * r * 1.15 + .8, '#1d362d', F_SHELL];
    }, { wrapU: true });
    // 19 Raised 3D Sculpted Geometric Scute Plates sitting over sharp emerald glow seams!
    const scuteSpots = [[0, 6.22, .6, 1.85, .42, 2.05]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      scuteSpots.push([Math.cos(a) * 2.55, 5.42, Math.sin(a) * 2.95 + .8, 1.48, .38, 1.62]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + .26;
      scuteSpots.push([Math.cos(a) * 4.45, 3.65, Math.sin(a) * 5.05 + .8, 1.18, .34, 1.26]);
    }
    for (const [sx, sy, sz, rx, ry, rz] of scuteSpots) {
      const tiltX = (sz - .8) * .11, tiltZ = -sx * .11;
      k.bevelBox([sx, sy, sz], [rx * 1.55, ry, rz * 1.55], .12, '#284a3d', F_BRONZE, [tiltX, 0, tiltZ]);
      k.bevelBox([sx, sy + .22, sz], [rx * 1.0, ry * .55, rz * 1.0], .06, '#386250', F_SHELL, [tiltX, 0, tiltZ]);
    }
    // Crisp glowing emerald seam rings nestled subtly beneath plates
    k.ring([0, 5.8, .6], [0, 1, 0], 1.95, 1.95, .07, '#42ffbc', 18, 4, F_GLOW);
    k.ring([0, 4.45, .75], [0, 1, 0], 3.85, 4.25, .08, '#42ffbc', 22, 4, F_GLOW);
    // Fierce Sculpted Hawk-Beak Sea Turtle Head, jaw line, brow ridges & neck wrinkles facing -Z!
    k.tube([[0, 2.7, -4.2], [0, 3.1, -5.8], [0, 3.25, -7.2]], [1.65, 1.42, 1.22], '#2c4a3e', 12, F_SHELL);
    k.ball([0, 3.35, -7.4], [1.45, 1.05, 1.42], '#335848', F_SHELL, 14, 10);
    // Hooked upper & lower jaws + nostril slits
    k.tube([[0, 3.22, -8.3], [0, 2.95, -9.2], [0, 2.68, -9.35]], [.78, .50, .14], '#c8b288', 8, F_BRONZE);
    k.bevelBox([0, 2.72, -8.55], [1.18, .36, 1.15], .08, '#1e322a', F_SHELL);
    for (const s of [-1, 1]) {
      k.bevelBox([s * 1.08, 3.88, -7.65], [.72, .24, .88], .06, '#22382f', F_SHELL, [.15, 0, -s * .28]);
      k.ball([s * 1.12, 3.55, -7.62], [.30, .24, .24], '#58ffba', F_GLOW, 10, 7);
    }
    // Forward-visible Mountain of Discarded Tires, Oil Drums, Crates & Rusty Anchor Chains!
    k.ring([-2.0, 6.45, -1.6], [.25, .85, -.35], 1.38, 1.38, .44, '#1a1b20', 14, 6, F_RUB);
    k.ring([1.9, 6.25, -1.8], [-.35, .80, -.30], 1.30, 1.30, .42, '#202226', 14, 6, F_RUB);
    k.ring([0, 7.65, -.4], [0, .92, -.25], 1.50, 1.50, .48, '#18181e', 14, 6, F_RUB);
    k.rod([-3.2, 5.4, -.2], [-1.8, 7.9, -1.2], .82, .82, '#b83c2a', 12, F_PLAS);
    k.crate([.4, 6.9, -.2], [2.4, 1.8, 2.2], '#326c9a', '#223848', [-.22, .35, -.18]);
    k.bevelBox([2.4, 6.0, 1.2], [1.8, 1.5, 1.8], .08, '#c85e24', F_PLAS, [-.15, .4, .22]);
    k.bevelBox([-2.2, 5.9, 1.6], [1.8, 1.4, 1.6], .08, '#a83456', F_PLAS, [.18, -.3, -.2]);
    k.chain([-4.2, 4.4, -2.6], [4.2, 4.6, -2.2], 12, .28, '#383f44', F_STEEL, .75);
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));
    // Strong thick sculpted sea-turtle pectoral paddle flippers with leading bone ridge!
    for (const s of [-1, 1]) {
      const fk = createMeshKit();
      fk.grid(12, 8, (u, v) => {
        const span = u * 6.2;
        const ch = 2.85 * Math.sin(Math.PI * (.10 + u * .86));
        const thick = Math.sin(v * Math.PI) * (.56 * (1 - u * .65));
        return [s * span, -.25 * u + thick * (v > .5 ? 1 : -1) * .5, -u * 2.5 + (v - .5) * ch, u > .55 ? '#203c32' : '#3a6252', F_SHELL];
      }, { flip: s < 0 });
      const flip = new THREE.Mesh(fk.build(), kitMat);
      flip.position.set(s * 3.6, 2.3, -2.4); flip.rotation.x = .15; flip.castShadow = true; root.add(flip);
      anim.limbs.push({ mesh: flip, phase: s > 0 ? 0 : Math.PI * .35, kind: 'flipper', side: s });
    }
    const coreMat = new THREE.MeshStandardMaterial({ color: '#3ce8a4', emissive: '#18c882', emissiveIntensity: 1.5, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.62, 0), coreMat); core.position.set(0, 2.45, -5.8); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'crimson_jelly') {
    // =========================================================================
    // ROAMING BOSS ②: 赤潮母体 · 猩华 (High-Contrast Normal-Blended Deep Crimson Matriarch + Smooth S-Curve Tentacles!)
    // =========================================================================
    const F_GLOW = [.12, .12, 2.3], F_TENT = [.38, .18, .45];
    const makeJellyBellMat = (deepHex, rimHex, alpha) => new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uDeep: { value: new THREE.Color(deepHex) }, uRim: { value: new THREE.Color(rimHex) }, uAlpha: { value: alpha } },
      transparent: true, depthWrite: true, side: THREE.DoubleSide, blending: THREE.NormalBlending,
      vertexShader: `uniform float uTime; varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv=uv; vec3 p=position; float pulse=1.0+0.05*sin(uTime*3.4-p.y*0.8); p.xz*=pulse; vec4 mv=modelViewMatrix*vec4(p,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float uTime, uAlpha; uniform vec3 uDeep, uRim; varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          float ndv = clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0);
          float fres = pow(1.0 - ndv, 2.0);
          float veins = smoothstep(0.65, 0.96, sin(vUv.x * 37.7 + sin(vUv.y * 9.0 + uTime * 2.0) * 1.4));
          vec3 col = mix(uDeep, uRim, clamp(fres * 0.85 + veins * 0.45, 0.0, 1.0));
          gl_FragColor = vec4(col, clamp(uAlpha + fres * 0.25, 0.0, 0.96));
        }`,
    });
    const bellMat = makeJellyBellMat('#6e062c', '#ff427c', .88);
    const innerMat = makeJellyBellMat('#b8144a', '#ffa4c8', .94);
    const bellGeo = new THREE.SphereGeometry(5.6, 32, 18, 0, Math.PI * 2, 0, Math.PI * .64);
    const innerGeo = new THREE.SphereGeometry(3.3, 20, 14, 0, Math.PI * 2, 0, Math.PI * .68);
    const skirtK = createMeshKit();
    skirtK.grid(32, 5, (u, v) => {
      const a = u * Math.PI * 2, r = 5.1 + v * .95 + Math.sin(a * 12) * .52 * v;
      return [Math.cos(a) * r, -v * 2.1, Math.sin(a) * r, '#a81244', F_GLOW];
    }, { wrapU: true });
    const skirtGeo = skirtK.build();
    const bellGrp = new THREE.Group(); bellGrp.position.set(0, 7.6, 0);
    const innerBell = new THREE.Mesh(innerGeo, innerMat);
    innerBell.position.set(0, .55, 0);
    bellGrp.add(new THREE.Mesh(bellGeo, bellMat), innerBell, new THREE.Mesh(skirtGeo, bellMat));
    root.add(bellGrp);
    anim.shaderMats.push(bellMat, innerMat);
    anim.extraMats.push(bellMat, innerMat); anim.extraGeos.push(bellGeo, innerGeo, skirtGeo);
    // 10 Smooth 9-Point Flowing S-Curve Tentacles & Thick Ruffled Oral Arms (ZERO sharp elbows!)
    for (let i = 0; i < 10; i++) {
      const tk = createMeshKit();
      const a = (i / 10) * Math.PI * 2;
      const rad = i < 4 ? 1.85 : 4.25;
      const pts = [];
      const rads = [];
      for (let s = 0; s <= 8; s++) {
        const f = s / 8;
        const sway = Math.sin(f * Math.PI * 2.1 + i * 1.1) * (i < 4 ? .65 : .85) * f;
        pts.push([Math.cos(a) * rad + Math.cos(a + 1.57) * sway, 6.4 - f * 6.9, Math.sin(a) * rad + Math.sin(a + 1.57) * sway]);
        rads.push(THREE.MathUtils.lerp(i < 4 ? .52 : .24, .055, Math.pow(f, .85)));
      }
      tk.tube(pts, rads, i < 4 ? '#c81c58' : '#7a0c36', 8, F_TENT);
      const tMesh = new THREE.Mesh(tk.build(), kitMat); root.add(tMesh);
      anim.limbs.push({ mesh: tMesh, phase: i * .62, kind: 'tentacle', side: 1 });
    }
    const bubMat = makeJellyBellMat('#9e0e3a', '#ff6494', .86);
    const bubGeo = new THREE.SphereGeometry(1.16, 16, 12);
    anim.shaderMats.push(bubMat); anim.extraMats.push(bubMat); anim.extraGeos.push(bubGeo);
    for (let b = 0; b < 4; b++) {
      const bm = new THREE.Mesh(bubGeo, bubMat); root.add(bm);
      anim.satellites.push({ mesh: bm, phase: (b / 4) * Math.PI * 2, rad: 8.6, baseY: 4.8 + (b % 2) * 2.2 });
    }
    const coreMat = new THREE.MeshStandardMaterial({ color: '#ff346c', emissive: '#ff1252', emissiveIntensity: 1.6, roughness: .18 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.85, 0), coreMat); core.position.set(0, 7.6, -1.2); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'ghost_trawler') {
    // =========================================================================
    // ROAMING BOSS ③: 幽灵拖网舰 · 冥鲸号 (Haunted Industrial Trawler + Glowing Emerald Trawl Net!)
    // =========================================================================
    const F_DARK = [.46, .70, 0], F_GREEN = [.10, .12, 2.5], F_NET = [.10, .14, 1.9];
    k.bevelBox([0, 2.6, .6], [7.8, 4.4, 16.5], .82, '#222d32', F_RUST);
    k.bevelBox([0, 5.0, .6], [8.3, .55, 17.0], .12, '#3d2a22', F_DARK);
    // Rusted bridge tower + eerie green glowing windows + portholes + valve + chain!
    k.bevelBox([0, 7.2, 2.2], [5.8, 3.8, 6.2], .18, '#364446', F_RUST);
    k.bevelBox([0, 9.6, 1.8], [4.6, 2.2, 4.6], .14, '#2a3638', F_DARK);
    for (const wx of [-1.3, 0, 1.3]) k.bevelBox([wx, 9.7, -.55], [.96, .88, .08], .02, '#48ff9c', F_GREEN);
    for (const px of [-2.4, -.8, .8, 2.4]) k.porthole([px, 3.6, -7.65], [0, 0, -1], .48, '#a68240', '#48ff9c', 1.9, 9);
    k.valve([2.8, 5.6, -4.6], [0, 0, -1], .56, '#d83c2c');
    k.rod([-1.8, 10.6, 3.2], [-2.0, 14.2, 3.6], .78, .66, '#262e30', 12, F_RUST);
    // Bow gantry crane + glowing emerald diamond-mesh ghost trawl net draped in front!
    for (const s of [-1, 1]) {
      k.rod([s * 4.2, 5.0, -5.8], [s * 4.6, 9.8, -8.4], .24, .18, '#384648', 7, F_DARK);
      k.chain([s * 4.6, 9.6, -8.4], [s * 4.2, 5.2, -9.2], 6, .22, '#2a3438');
      k.ball([s * 4.6, 9.9, -8.4], .34, '#48ff9c', F_GREEN, 8, 6);
    }
    k.rod([-4.8, 9.8, -8.4], [4.8, 9.8, -8.4], .22, .22, '#3c4c4e', 7, F_DARK);
    for (let r = 0; r <= 4; r++) {
      const y = 8.8 - r * 1.15;
      k.tube([[-4.6, y, -8.6], [0, y - .65, -9.2], [4.6, y, -8.6]], .05, '#48ff9c', 5, F_NET);
    }
    for (let c = -3; c <= 3; c++) {
      k.rod([c * 1.4, 9.4, -8.6], [c * 1.35, 3.6, -9.0], .042, .042, '#48ff9c', 4, F_NET, false);
    }
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));
    // Dual eerie green volumetric searchlights
    const gBeamMat = createVolBeamMat('#48ff9c', .22);
    const gBeamGeo = new THREE.ConeGeometry(2.6, 17.0, 14, 1, true);
    gBeamGeo.translate(0, -8.5, 0); gBeamGeo.rotateX(-Math.PI / 2);
    for (const s of [-1, 1]) {
      const bm = new THREE.Mesh(gBeamGeo, gBeamMat); bm.position.set(s * 2.2, 6.2, -7.8); root.add(bm);
    }
    anim.extraMats.push(gBeamMat); anim.extraGeos.push(gBeamGeo);
    const coreMat = new THREE.MeshStandardMaterial({ color: '#48ff9c', emissive: '#18dc72', emissiveIntensity: 1.5, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.66, 0), coreMat); core.position.set(0, 4.2, -8.0); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'oil_sawfish') {
    // =========================================================================
    // ROAMING BOSS ④: 油污锯鳐 · 裂刃 (Oil-Slick Armored Sawfish + 6m Dual Industrial Chainsaw Rostrum!)
    // =========================================================================
    const F_HOT = [.14, .22, 2.3], F_BLADE = [.24, .88, 0];
    const bodyProf = [
      [-3.8, .95, .62, -.1], [-2.0, 1.95, 1.05, 0], [.6, 2.25, 1.15, .05],
      [3.4, 1.55, .88, .12], [6.2, .75, .52, .22], [8.8, .22, .18, .35],
    ];
    k.lathe(bodyProf, 20, (u, v) => (Math.sin(u * Math.PI * 6 + v * 10) > .35 ? '#4c2078' : '#1e202c'), F_OIL, { rot: [Math.PI / 2, 0, 0], center: [0, 3.6, 1.8] });
    for (const s of [-1, 1]) {
      k.ball([s * 1.45, 4.15, -2.0], [.30, .24, .24], '#ff9628', F_HOT, 10, 7);
      // Sweeping iridescent dorsal & pectoral fins
      k.grid(9, 5, (u, v) => [s * (1.8 + u * 4.4), 3.3 - u * .4, -.4 + u * 2.2 + (v - .5) * 2.4 * (1 - u * .5), u > .6 ? '#ff7c24' : '#2c223c', F_OIL], { flip: s < 0 });
    }
    k.grid(6, 6, (u, v) => [0, 4.4 + v * 2.8 * Math.sin(u * Math.PI), 1.8 - u * 2.6, '#ff8828', F_HOT]);
    k.grid(5, 6, (u, v) => [0, 3.6 + (v - .5) * 3.8 * u, 9.8 + u * 3.2, '#ff6818', F_HOT]);
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));

    // 8.2m Dual Industrial Heated Chainsaw Rostrum Blade facing -Z!
    const sk = createMeshKit();
    sk.bevelBox([0, 0, -3.4], [1.28, .42, 8.2], .08, '#38404a', F_BLADE);
    sk.bevelBox([0, .24, -3.4], [.55, .14, 7.6], .03, '#ff9c2c', F_HOT);
    for (let t = 0; t < 12; t++) {
      const tz = -.1 - t * .64;
      for (const s of [-1, 1]) {
        sk.rod([s * .60, 0, tz], [s * 1.68, 0, tz - .28], .24, .03, t % 2 ? '#ffae38' : '#e2e6ea', 5, t % 2 ? F_HOT : F_BLADE);
      }
    }
    const saw = new THREE.Mesh(sk.build(), kitMat);
    saw.position.set(0, 3.65, -2.6); saw.castShadow = true; root.add(saw);
    anim.limbs.push({ mesh: saw, phase: 0, kind: 'saw_blade', side: 1 });
    const arc = createLightningArcGroup([-1.1, 3.65, -4.4], [1.1, 3.65, -7.8], 8, '#ff9c2c', '#fff4cc', .24);
    root.add(arc.grp); anim.arcs.push({ update: arc.update, seed: 2.3 }); anim.extraMats.push({ dispose: arc.dispose });
    const coreMat = new THREE.MeshStandardMaterial({ color: '#ff9628', emissive: '#ff5210', emissiveIntensity: 1.55, roughness: .22 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.54, 0), coreMat); core.position.set(0, 3.55, -2.85); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);

  } else if (bossId === 'sonar_whale') {
    // =========================================================================
    // ROAMING BOSS ⑤: 声呐巨鲸 · 凛鸣 (20m Blue Whale + Bolted Brass Sonar Disc + 3D Golden Wave Rings!)
    // =========================================================================
    const F_SKIN = [.30, .24, 0], F_BRASS = [.24, .88, .12], F_GOLD = [.12, .12, 2.5];
    const whaleProf = [
      [-6.0, 2.35, 2.25, .25], [-3.8, 3.25, 3.05, .18], [-.4, 3.55, 3.25, .10],
      [3.2, 3.02, 2.75, .08], [6.6, 2.15, 1.98, .18], [9.6, 1.32, 1.25, .42], [12.4, .52, .48, .85],
    ];
    k.lathe(whaleProf, 24, (u, v) => (-Math.cos(u * Math.PI * 2) > -.22 ? '#214d78' : '#8cb8d6'), F_SKIN, { rot: [Math.PI / 2, 0, 0], center: [0, 3.9, 1.4] });
    // Graceful pectoral fins & sweeping tail fluke
    for (const s of [-1, 1]) {
      k.grid(10, 6, (u, v) => [s * (3.0 + u * 4.8), 2.5 - u * .65, 1.0 - u * 1.4 + (v - .5) * 1.9 * Math.sin(Math.PI * (.1 + u * .8)), '#1f4970', F_SKIN], { flip: s < 0 });
      k.grid(8, 5, (u, v) => [s * (.3 + u * 4.2), 4.8 + (v - .5) * .32, 13.0 + u * 1.9, '#193c5e', F_SKIN], { flip: s > 0 });
      // Sorrowsome glowing cyan-blue eyes!
      k.ball([s * 2.85, 4.15, -2.95], [.36, .30, .28], '#72f6ff', [.10, .12, 2.4], 10, 7);
      // Steel cables & industrial valve bolted to cheeks
      k.valve([s * 3.1, 4.65, -1.6], [s, 0, 0], .58, '#c89838');
      k.tube([[s * 2.9, 4.6, -1.6], [s * 3.6, 4.8, 1.8], [s * 2.4, 5.2, 5.2]], .16, '#263442', 6, F_STEEL);
    }
    // Giant Bolted Brass Industrial Sonar Emitter Disc clamped onto forehead facing -Z!
    k.ring([0, 4.6, -4.6], [0, 0, -1], 2.75, 2.75, .38, '#263442', 20, 6, F_STEEL);
    k.rod([0, 4.6, -4.85], [0, 4.6, -4.45], 2.42, 2.42, '#c89838', 18, F_BRASS);
    k.ring([0, 4.6, -4.92], [0, 0, -1], 1.55, 1.55, .18, '#ffd858', 18, 5, F_GOLD);
    root.add(Object.assign(new THREE.Mesh(k.build(), kitMat), { castShadow: true }));

    // Expanding 3D Concentric Golden Sonar Shockwave Rings floating ahead of whale disc!
    const sRingMat = createFresnelMat('#ffd858', .85);
    const sRingGeo = new THREE.TorusGeometry(2.6, .16, 10, 32);
    anim.shaderMats.push(sRingMat); anim.extraMats.push(sRingMat); anim.extraGeos.push(sRingGeo);
    for (let r = 0; r < 3; r++) {
      const rm = new THREE.Mesh(sRingGeo, sRingMat);
      rm.position.set(0, 4.6, -5.6 - r * 2.4);
      root.add(rm);
      anim.limbs.push({ mesh: rm, phase: r * 1.1, kind: 'sonar_ring', side: 1 });
    }
    const coreMat = new THREE.MeshStandardMaterial({ color: '#ffd858', emissive: '#ffaa28', emissiveIntensity: 1.6, roughness: .2 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.66, 0), coreMat); core.position.set(0, 4.6, -5.1); root.add(core);
    anim.core = core; anim.hitMats.push(coreMat);
  }

  // Unified Boss Theme Ground Water-Energy Surge Ring + Theme PointLight on ALL 6 Bosses!
  const auraPalette = {
    oil_leopard:      ['#9c4dff', '#58e8ff', '#a85cff'],
    net_squid:        ['#ff488c', '#ffe066', '#ff5294'],
    drill_leviathan:  ['#ff7a2b', '#ffe066', '#ff7e32'],
    crown_starfish:   ['#ff3ea8', '#ffa8f2', '#ff48b0'],
    kelp_kingcrab:    ['#46f09c', '#ffe066', '#52f4a6'],
    abyss_drillwhale: ['#38e8ff', '#ffaa2c', '#3ceeff'],
    scrap_albatross:  ['#ff6c38', '#ffe458', '#ff7842'],
    tempest_manta:    ['#5ce8ff', '#b86eff', '#68f0ff'],
    plastic_turtle:   ['#3ce8a4', '#ffe458', '#48f0b0'],
    crimson_jelly:    ['#ff346c', '#ffa8c8', '#ff487c'],
    ghost_trawler:    ['#48ff9c', '#88d8ff', '#54ffa6'],
    oil_sawfish:      ['#ff9628', '#ff4ca8', '#ffaa38'],
    sonar_whale:      ['#ffd858', '#68e8ff', '#ffe068'],
  };
  const [cMain, cAccent, cLight] = auraPalette[bossId] || ['#4de4ff', '#ffffff', '#4de4ff'];
  const groundAuraMat = createBossGroundAuraMat(cMain, cAccent);
  const groundAuraGeo = new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2);
  const groundAura = new THREE.Mesh(groundAuraGeo, groundAuraMat);
  groundAura.position.set(0, .14, -1.0);
  root.add(groundAura);
  anim.shaderMats.push(groundAuraMat);
  anim.extraMats.push(groundAuraMat);
  anim.extraGeos.push(groundAuraGeo);

  const bossLight = new THREE.PointLight(cLight, 0, 34, 1.5);
  bossLight.position.set(0, 5.2, -5.5);
  anim.pointLights.push(bossLight);

  // Crisp Fresnel Iridescent Pollution Shield Dome (edges glow vividly, interior stays crystal clear!)
  const shieldColor = {
    drill_leviathan: '#ff9638',
    crown_starfish: '#ff64cc',
    kelp_kingcrab: '#5effa8',
    abyss_drillwhale: '#48eeff',
    scrap_albatross: '#ff7842',
    tempest_manta: '#5ce8ff',
    plastic_turtle: '#3ce8a4',
    crimson_jelly: '#ff346c',
    ghost_trawler: '#48ff9c',
    oil_sawfish: '#ff9628',
    sonar_whale: '#ffd858',
  }[bossId] || '#d46bff';
  const shieldMat = createFresnelMat(shieldColor, .88);
  const shield = new THREE.Mesh(new THREE.SphereGeometry((bossId === 'abyss_drillwhale' || bossId === 'sonar_whale' || bossId === 'ghost_trawler') ? 8.8 : 7.8, 28, 20), shieldMat);
  shield.position.set(0, 3.2, -1.4);
  shield.visible = false;
  root.add(shield);
  anim.shield = shield;
  anim.shieldMat = shieldMat;

  function update(boss, time) {
    root.position.set(boss.x, .30 + Math.sin(time * 2.2) * .24, boss.z);
    if (boss.purified) {
      root.position.y += boss.purifyAnim * 7.8;
      root.rotation.x = -boss.purifyAnim * .42;
      root.scale.setScalar(Math.max(.01, 1 - boss.purifyAnim * .5));
    } else {
      const heroYaw = bossId === 'abyss_drillwhale' ? (.42 + Math.sin(time * .85) * .12)
        : (bossId === 'sonar_whale' ? (.52 + Math.sin(time * .7) * .10)
        : (bossId === 'ghost_trawler' ? (.32 + Math.sin(time * .65) * .08)
        : (bossId === 'oil_sawfish' ? (.38 + Math.sin(time * 1.4) * .16)
        : (bossId === 'kelp_kingcrab' ? (-.16 + Math.sin(time * .95) * .09) : Math.sin(time * 1.05) * .12))));
      root.rotation.set(
        boss.weakTimer > 0 ? .22 : Math.sin(time * 1.6) * .045,
        heroYaw,
        boss.weakTimer > 0 ? Math.sin(time * 8) * .055 : 0
      );
      root.scale.setScalar(1 + (boss.hitFlash > 0 ? .032 : 0));
    }
    for (const l of anim.limbs) {
      if (l.kind === 'tentacle') {
        l.mesh.rotation.y = Math.sin(time * 3.8 + l.phase) * .26;
        l.mesh.rotation.x = Math.cos(time * 2.9 + l.phase) * .20;
      } else if (l.kind === 'fin') {
        l.mesh.rotation.z = l.side * (.14 * Math.sin(time * 3.6 + l.phase));
        l.mesh.rotation.y = l.side * (.18 * Math.cos(time * 3.6 + l.phase));
      } else if (l.kind === 'tail') {
        l.mesh.rotation.y = Math.sin(time * 5.2) * .22;
      } else if (l.kind === 'cannon') {
        l.mesh.rotation.x = Math.sin(time * 2.6 + l.phase) * .12;
        l.mesh.rotation.y = Math.cos(time * 1.9 + l.phase) * .10;
      } else if (l.kind === 'star_arm') {
        l.mesh.rotation.z = l.side * Math.sin(time * 2.6 + l.phase) * .12;
        l.mesh.rotation.y = Math.cos(time * 2.1 + l.phase) * .14;
      } else if (l.kind === 'claw') {
        l.mesh.rotation.y = l.side * (.16 + Math.sin(time * 2.8 + l.phase) * .16);
        l.mesh.rotation.x = Math.cos(time * 2.4 + l.phase) * .10;
      } else if (l.kind === 'crab_leg') {
        l.mesh.rotation.z = l.side * Math.sin(time * 4.4 + l.phase) * .10;
        l.mesh.rotation.y = Math.cos(time * 4.4 + l.phase) * .08;
      } else if (l.kind === 'wing') {
        l.mesh.rotation.z = l.side * (.18 + Math.sin(time * 3.4 + l.phase) * .32);
      } else if (l.kind === 'manta_wing') {
        l.mesh.rotation.z = l.side * Math.sin(time * 2.4 + l.phase) * .22;
      } else if (l.kind === 'flipper') {
        l.mesh.rotation.z = l.side * Math.sin(time * 2.8 + l.phase) * .24;
        l.mesh.rotation.y = l.side * Math.cos(time * 2.8 + l.phase) * .18;
      } else if (l.kind === 'saw_blade') {
        l.mesh.rotation.y = Math.sin(time * 8.5) * .14;
      } else if (l.kind === 'sonar_ring') {
        const cyc = (time * .9 + l.phase) % 1;
        l.mesh.position.z = -5.2 - cyc * 6.5;
        l.mesh.scale.setScalar(.8 + cyc * 1.45);
      }
    }
    for (const s of anim.satellites) {
      const a = time * .95 + s.phase;
      s.mesh.position.set(Math.cos(a) * s.rad, s.baseY + Math.sin(time * 2.8 + s.phase) * .75, Math.sin(a) * s.rad * .52 - 1.2);
      const pulse = 1 + .10 * Math.sin(time * 5.2 + s.phase);
      s.mesh.scale.set(pulse, 2 - pulse, pulse);
    }
    for (const sm of anim.shaderMats) {
      if (sm.uniforms?.uTime) sm.uniforms.uTime.value = time;
      if (sm.uniforms?.uWeak) sm.uniforms.uWeak.value = boss.weakTimer > 0 ? 1 : 0;
    }
    for (const r of anim.rotors) r.mesh.rotation[r.axis] = time * r.speed;
    for (const a of anim.arcs) a.update(time, a.seed);
    if (anim.core) {
      const pulse = boss.weakTimer > 0 ? (1.24 + .14 * Math.sin(time * 14)) : (1.0 + .06 * Math.sin(time * 5));
      anim.core.scale.setScalar(pulse);
      anim.core.material.emissive.set(boss.weakTimer > 0 ? '#f5b824' : (boss.hitFlash > 0 ? '#ff9660' : cLight));
      anim.core.material.emissiveIntensity = boss.weakTimer > 0 ? 1.85 : 1.28;
    }
    for (const pl of anim.pointLights) {
      pl.position.set(boss.x, 5.2, boss.z - 5.5);
      pl.intensity = boss.purified ? 0 : (boss.weakTimer > 0 ? 9.0 : (5.8 + 1.2 * Math.sin(time * 3.8)));
      pl.color.set(boss.weakTimer > 0 ? '#ffdc58' : cLight);
    }
    if (anim.shield) {
      anim.shield.visible = boss.shield > 0 && !boss.purified;
      if (anim.shield.visible) {
        anim.shieldMat.uniforms.uTime.value = time;
        anim.shield.rotation.y = time * .9;
      }
    }
    kitMat.emissive.set(boss.hitFlash > 0 ? '#304452' : (boss.weakTimer > 0 ? '#322608' : '#000000'));
  }

  function dispose() {
    root.traverse(o => { o.geometry?.dispose?.(); });
    for (const m of anim.hitMats) m?.dispose?.();
    for (const m of anim.extraMats) m?.dispose?.();
    for (const g of anim.extraGeos) g?.dispose?.();
    shieldMat.dispose();
  }
  return { root, lights: anim.pointLights, update, dispose };
}
