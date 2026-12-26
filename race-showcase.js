// 3D Live Turntable Penguin Showcase Stage for the 3v3 Fullscreen Ready Room.
// Features sculpted faceted polar crystal pedestal, dual tilted aurora halo rings,
// rising stardust motes, studio 3-point hero rim lighting, smooth auto-turntable,
// interactive 360-deg mouse/touch drag rotation & lively wing-flap entrance bounce!
// Pauses RAF immediately when lobby closes so zero GPU is consumed during matches.

import * as THREE from './vendor/three.module.js';
import { createPenguinFactory } from './penguin.js?v=4.0.0-release';
import { createMeshKit, createKitMaterial } from './polar-art.js?v=4.0.0-release';

export function createLobbyShowcase(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return { ready: false, setSpecies() {}, start() {}, stop() {}, resize() {}, dispose() {} };
  }
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 32);
  camera.position.set(0, 1.48, 6.15);
  camera.lookAt(0, 0.88, 0);

  // Studio 3-point polar showcase lighting (crisp warm key + icy fill + dynamic hero-accent rim!)
  const hemi = new THREE.HemisphereLight('#effaff', '#16384e', 1.32);
  const key = new THREE.DirectionalLight('#fff4de', 2.55);
  key.position.set(3.4, 5.4, 4.8);
  const fill = new THREE.DirectionalLight('#6ce2ff', 1.05);
  fill.position.set(-4.2, 2.2, 2.6);
  const rim = new THREE.DirectionalLight('#5ef4e0', 2.05);
  rim.position.set(-1.6, 3.6, -4.4);
  const under = new THREE.PointLight('#44d6ff', 1.35, 6.5);
  under.position.set(0, 0.22, 0.65);
  scene.add(hemi, key, fill, rim, under);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  // Sculpted Octagonal Polar Crystal Pedestal
  const kitMat = createKitMaterial({ clearcoat: 0.72, clearcoatRoughness: 0.14, envMapIntensity: 1.2, key: 'showcase-pedestal-v1', microGrain: 0.01 });
  const pedestalGeo = (() => {
    const k = createMeshKit();
    const F_STEEL = [0.24, 0.82, 0], F_ICE = [0.12, 0.18, 0.16], F_GLOW = [0.10, 0.08, 1.9];
    k.lathe([[0, 1.46], [0.09, 1.42], [0.16, 1.30], [0.22, 1.24]], 16, (u, v) => v > 0.65 ? '#264b64' : '#132838', F_STEEL);
    k.lathe([[0.22, 1.18], [0.30, 1.12], [0.34, 1.04]], 16, '#84e8ff', F_ICE);
    k.ring([0, 0.24, 0], [0, 1, 0], 1.28, 1.28, 0.045, '#5ef4ff', 28, 6, F_GLOW);
    k.ring([0, 0.08, 0], [0, 1, 0], 1.44, 1.44, 0.032, '#ffe478', 28, 5, F_GLOW);
    // Decorative glacier crystal spikes circling the rim
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const r = 1.24;
      k.rod([Math.cos(a) * r, 0.14, Math.sin(a) * r], [Math.cos(a) * (r + 0.16), 0.42 + (i % 2) * 0.12, Math.sin(a) * (r + 0.16)], 0.09, 0.012, '#9cf4ff', 5, F_ICE);
    }
    return k.build();
  })();
  const pedestal = new THREE.Mesh(pedestalGeo, kitMat);
  pedestal.position.y = -0.34;
  stageGroup.add(pedestal);

  // Ethereal Backdrop Aurora Veil Column framing the showcased hero
  const veilGeo = new THREE.CylinderGeometry(1.18, 1.32, 2.75, 24, 1, true);
  const veilMat = new THREE.MeshBasicMaterial({
    color: '#4cf2ff', transparent: true, opacity: 0.11, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const auroraVeil = new THREE.Mesh(veilGeo, veilMat);
  auroraVeil.position.y = 1.18;
  stageGroup.add(auroraVeil);

  // Dual Tilted Luminous Aurora Orbit Rings (tint dynamically to penguin accent!)
  const ringMatA = new THREE.MeshBasicMaterial({ color: '#5ef4ff', transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false });
  const ringMatB = new THREE.MeshBasicMaterial({ color: '#ffe478', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
  const orbitGeo = new THREE.TorusGeometry(1.36, 0.018, 8, 56);
  const orbitA = new THREE.Mesh(orbitGeo, ringMatA);
  orbitA.position.y = 0.78;
  orbitA.rotation.set(1.22, 0.2, 0.35);
  const orbitB = new THREE.Mesh(orbitGeo, ringMatB);
  orbitB.position.y = 1.12;
  orbitB.scale.setScalar(0.88);
  orbitB.rotation.set(1.85, -0.3, -0.45);
  stageGroup.add(orbitB, orbitA);

  // 28 Rising Polar Stardust Motes swirling around the showcased hero penguin!
  const moteCount = 28;
  const moteGeo = new THREE.OctahedronGeometry(0.036, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: '#9cfaff', transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
  const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  stageGroup.add(moteMesh);
  const moteDummy = new THREE.Object3D();

  // Cached High-Detail Penguin Models (instant zero-stutter switching across all 8 species!)
  const penguins = createPenguinFactory();
  const actorCache = new Map();
  const actorMount = new THREE.Group();
  stageGroup.add(actorMount);

  let currentSpecies = null;
  let currentActor = null;
  let accentColor = new THREE.Color('#48d6ff');
  let running = false;
  let rafId = 0;
  let lastNow = 0;
  let clock = 0;
  let yaw = 0.35;
  let targetYawVel = 0.58;
  let bouncePhase = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragYaw0 = 0;

  // Interactive 360-degree drag rotation right on the showcase canvas!
  const onPointerDown = e => {
    dragging = true;
    dragStartX = e.clientX;
    dragYaw0 = yaw;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = e => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    yaw = dragYaw0 + dx * 0.012;
  };
  const onPointerUp = () => { dragging = false; };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  function setSpecies(speciesId, hexAccent = '#48d6ff') {
    accentColor.set(hexAccent || '#48d6ff');
    rim.color.copy(accentColor);
    under.color.copy(accentColor);
    ringMatA.color.copy(accentColor);
    veilMat.color.copy(accentColor);
    moteMat.color.copy(accentColor).lerp(new THREE.Color('#ffffff'), 0.35);

    if (speciesId === currentSpecies && currentActor) return;
    if (currentActor) currentActor.root.visible = false;
    let actor = actorCache.get(speciesId);
    if (!actor) {
      actor = penguins.createPenguin({ species: speciesId, scale: 1.0, quality: 'high' });
      // Auto-fit bounding box so every species (tall Emperor to petite Little Blue) frames head-to-feet cleanly!
      actor.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(actor.root);
      const rawH = Math.max(0.5, box.max.y - box.min.y);
      const targetH = speciesId === 'emperor' ? 1.82 : (speciesId === 'littleblue' ? 1.50 : 1.66);
      const fit = targetH / rawH;
      actor.root.scale.setScalar(fit);
      actor.root.position.y = -box.min.y * fit;
      actorMount.add(actor.root);
      actorCache.set(speciesId, actor);
    }
    actor.root.visible = true;
    currentSpecies = speciesId;
    currentActor = actor;
    bouncePhase = 1.0; // Trigger lively jump-in & wing-wave greeting!
    yaw = 0.38;
  }

  function resize() {
    const w = Math.max(120, canvas.clientWidth || 260);
    const h = Math.max(120, canvas.clientHeight || 220);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function frame(now) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    clock += dt;

    if (!dragging) yaw += targetYawVel * dt;
    if (bouncePhase > 0) bouncePhase = Math.max(0, bouncePhase - dt * 2.1);

    const hop = Math.sin(bouncePhase * Math.PI) * 0.22;
    const scalePop = 1 + Math.sin(bouncePhase * Math.PI) * 0.06;
    actorMount.position.y = hop;
    actorMount.scale.setScalar(scalePop);
    actorMount.rotation.y = yaw;
    pedestal.rotation.y = -clock * 0.24;
    auroraVeil.rotation.y = clock * 0.18;
    veilMat.opacity = 0.09 + Math.sin(clock * 2.0) * 0.03 + bouncePhase * 0.08;

    if (currentActor) {
      // Lively idle breathing + joyful wing-flap greet on species change!
      const greetWave = bouncePhase > 0 ? Math.sin(bouncePhase * Math.PI * 3) * 0.58 : 0;
      const idleFlap = Math.sin(clock * 2.4) * 0.09;
      currentActor.left.rotation.z = -0.22 - idleFlap - Math.abs(greetWave);
      currentActor.right.rotation.z = 0.22 + idleFlap + Math.abs(greetWave);
      currentActor.torso.rotation.x = Math.sin(clock * 1.8) * 0.035;
      currentActor.torso.rotation.z = Math.sin(clock * 1.3) * 0.032;
    }

    orbitA.rotation.z = clock * 0.72;
    orbitB.rotation.z = -clock * 0.54;
    const pulse = 1 + Math.sin(bouncePhase * Math.PI) * 0.18;
    orbitA.scale.setScalar(pulse);
    orbitB.scale.setScalar(0.88 * pulse);

    for (let i = 0; i < moteCount; i++) {
      const life = (clock * 0.34 + i / moteCount) % 1;
      const ang = i * 2.399 + clock * 0.65;
      const rad = 0.95 + Math.sin(life * Math.PI + i) * 0.38;
      moteDummy.position.set(Math.cos(ang) * rad, 0.05 + life * 2.55, Math.sin(ang) * rad);
      const s = Math.sin(life * Math.PI) * (0.65 + (i % 3) * 0.28);
      moteDummy.scale.setScalar(Math.max(0.01, s));
      moteDummy.rotation.set(clock * 2 + i, clock * 1.5, i);
      moteDummy.updateMatrix();
      moteMesh.setMatrixAt(i, moteDummy.matrix);
    }
    moteMesh.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    resize();
    running = true;
    lastNow = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  function dispose() {
    stop();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    const disposed = new Set();
    penguins.dispose(disposed);
    pedestalGeo.dispose(); kitMat.dispose();
    veilGeo.dispose(); veilMat.dispose();
    orbitGeo.dispose(); ringMatA.dispose(); ringMatB.dispose();
    moteGeo.dispose(); moteMat.dispose();
    renderer.dispose();
  }

  return { ready: true, setSpecies, start, stop, resize, dispose };
}
