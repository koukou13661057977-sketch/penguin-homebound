import * as THREE from './vendor/three.module.js';
import { createMeshKit, createKitMaterial } from './polar-art.js?v=4.0.0-release';

const cTmp = new THREE.Color();
function toColor(v) {
  return Array.isArray(v) ? new THREE.Color(v[0], v[1], v[2]) : new THREE.Color(v);
}
function shadeHex(hex, factor) {
  cTmp.copy(toColor(hex)).multiplyScalar(factor);
  return [Math.min(1, cTmp.r), Math.min(1, cTmp.g), Math.min(1, cTmp.b)];
}
function mixHex(a, b, t) {
  cTmp.copy(toColor(a)).lerp(toColor(b), t);
  return [cTmp.r, cTmp.g, cTmp.b];
}

// High-detail procedural polar crew, guides & tourists.
// Every articulated joint is baked into a single vertex-colored + PBR-finish mesh (same low draw calls, hero-grade sculpting).
export function createFieldWorkerFactory() {
  const material = createKitMaterial({
    clearcoat: .32, clearcoatRoughness: .22, envMapIntensity: 1.22,
    key: 'field-gear-kit-v3', microGrain: .022,
  });

  // Per-vertex PBR finishes: [roughness, metalness, emissiveBoost]
  const F_CLOTH = [.78, .02, 0];
  const F_PUFF = [.66, .04, 0];
  const F_DARK = [.72, .08, 0];
  const F_SKIN = [.62, .01, 0];
  const F_RUBBER = [.56, .06, 0];
  const F_METAL = [.24, .82, 0];
  const F_HELMET = [.26, .16, 0];
  const F_LENS = [.05, .36, 0];
  const F_REFL = [.18, .35, .42];
  const F_GLOW = [.18, .05, 1.45];
  const F_WAND = [.22, .08, .95];

  const dark = '#243542', navy = '#1b2b38', sole = '#141e27';
  const trim = '#5c7280', steel = '#b8cad4', brass = '#cfa35e';
  const reflective = '#fff0a8', ivory = '#f2f6f8';
  const cache = new Map();

  function build(role, coat, skin) {
    const rescue = role === 'rescue', guide = role === 'guide', uniform = rescue || guide;
    const coatDark = shadeHex(coat, .68), coatHi = shadeHex(coat, 1.12);
    const gloves = rescue ? '#3a6e7c' : '#2d3744';
    const gloveTrim = rescue ? '#6fa3af' : '#4a5a68';
    const cheek = mixHex(skin, '#d86e63', .26);
    const lip = mixHex(skin, '#a64d4a', .42);

    // 1. TORSO: Quilted polar expedition parka + harness/radio OR tourist backpack
    const jk = createMeshKit();
    // 18-row sculpted quilted puffer parka silhouette (broad shoulders, tapered waist, flared hem, 5 stitched down baffles)
    const parkaProfile = [
      [-.03, .295, .208, 0],
      [.02, .308, .218, 0],
      [.08, .292, .206, 0],
      [.14, .312, .222, .004],
      [.20, .296, .212, .005],
      [.26, .318, .228, .006],
      [.32, .304, .218, .007],
      [.38, .332, .236, .006],
      [.44, .318, .226, .004],
      [.50, .350, .242, 0],
      [.56, .356, .236, -.004],
      [.61, .312, .206, -.006],
      [.65, .212, .165, -.004],
      [.69, .162, .142, 0],
    ];
    jk.lathe(parkaProfile, 22, (u, v, lp) => {
      const baffle = Math.sin(v * Math.PI * 10);
      const isShoulder = v > .78 && Math.abs(lp[0]) > .11;
      const isHem = v < .09;
      if (isHem) return dark;
      if (isShoulder) return mixHex(coat, dark, .68);
      return shadeHex(coat, .94 + .08 * baffle + (lp[2] > 0 ? .04 : -.03));
    }, (u, v) => (v < .09 || v > .80) ? F_DARK : F_PUFF);

    // Fleece-lined storm collar & neat insulated neck trim
    jk.lathe([
      [.64, .165, .148, .004],
      [.69, .168, .150, .006],
      [.73, .152, .138, .008],
      [.755, .134, .124, .008],
    ], 18, (u, v) => v > .62 ? '#dce8ee' : coatDark, F_CLOTH);

    // Front storm placket, metallic zipper rail, zipper pull & 4 snaps
    jk.bevelBox([0, .34, .228], [.054, .56, .026], .008, coatDark, F_DARK);
    jk.rod([0, .06, .242], [0, .63, .242], .008, .008, steel, 6, F_METAL);
    jk.bevelBox([0, .59, .248], [.018, .032, .010], .003, steel, F_METAL);
    for (let i = 0; i < 4; i++) {
      jk.ball([0, .14 + i * .135, .244], [.010, .010, .006], steel, F_METAL, 8, 5);
    }

    // Dual angled hand-warmer pockets with flaps & snaps
    for (const side of [-1, 1]) {
      jk.pill([side * .165, .16, .195], [.082, .064, .028], coatDark, F_DARK, { exp: .36, rot: [0, side * .34, 0] });
      jk.bevelBox([side * .165, .212, .206], [.135, .024, .026], .006, coatHi, F_PUFF, [0, side * .34, -side * .05]);
      jk.ball([side * .165, .208, .220], [.009, .009, .006], steel, F_METAL, 6, 4);
    }

    if (uniform) {
      // Heavy-duty waist utility belt with quick-release metallic buckle & side med pouch
      jk.lathe([
        [.11, .316, .226, .004],
        [.175, .322, .230, .004],
      ], 20, dark, F_DARK);
      jk.bevelBox([0, .145, .242], [.082, .064, .024], .008, steel, F_METAL);
      jk.bevelBox([0, .145, .254], [.038, .036, .012], .004, dark, F_DARK);
      // Compact waist first-aid / tool pouch on right hip
      jk.pill([.295, .145, .06], [.056, .078, .072], rescue ? '#d64532' : '#2d4b58', F_DARK, { exp: .34 });
      if (rescue) {
        jk.bevelBox([.352, .145, .06], [.008, .048, .016], .002, ivory, F_CLOTH);
        jk.bevelBox([.352, .145, .06], [.008, .016, .048], .002, ivory, F_CLOTH);
      }
      // Contoured high-visibility reflective safety harness (front + back + waist ring)
      jk.lathe([
        [.23, .318, .228, .006],
        [.285, .322, .232, .006],
      ], 20, reflective, F_REFL);
      for (const side of [-1, 1]) {
        const frontStrap = [
          [side * .15, .26, .212],
          [side * .16, .40, .218],
          [side * .155, .54, .192],
          [side * .145, .635, .05],
          [side * .15, .56, -.165],
          [side * .155, .40, -.208],
          [side * .15, .26, -.204],
        ];
        jk.tube(frontStrap, [.036, .012], reflective, 8, F_REFL);
      }
      // Illuminated/crisp rescue emblem badge on the back
      jk.bevelBox([0, .44, -.226], [.245, .175, .026], .009, navy, F_DARK);
      jk.bevelBox([0, .44, -.241], [.165, .042, .014], .004, '#d9f4f2', F_REFL);
      jk.bevelBox([0, .44, -.241], [.042, .118, .014], .004, '#d9f4f2', F_REFL);
      // Chest ID lanyard badge on right chest
      jk.bevelBox([.132, .52, .225], [.092, .066, .016], .005, ivory, F_CLOTH, [-.08, .28, 0]);
      jk.bevelBox([.134, .534, .233], [.072, .018, .006], .002, rescue ? '#d94d38' : '#2c8a72', F_CLOTH, [-.08, .28, 0]);
      // Left-chest polar VHF radio transceiver + flexible antenna + coiled shoulder cord!
      jk.bevelBox([-.195, .42, .225], [.082, .135, .054], .012, dark, F_DARK, [0, -.36, 0]);
      jk.bevelBox([-.202, .455, .252], [.054, .036, .010], .003, '#445d6c', F_METAL, [0, -.36, 0]);
      jk.ball([-.174, .472, .254], [.009, .009, .007], '#5dff9e', F_GLOW, 6, 4);
      jk.bevelBox([-.235, .43, .212], [.018, .046, .022], .004, '#df5234', F_CLOTH, [0, -.36, 0]);
      jk.rod([-.212, .488, .222], [-.228, .645, .206], .011, .006, '#1c2832', 7, F_RUBBER);
      jk.ball([-.228, .650, .206], .009, '#1c2832', F_RUBBER, 6, 4);
      // Coiled radio cord looping over collar
      jk.tube([
        [-.175, .485, .215], [-.155, .57, .205], [-.135, .645, .145], [-.115, .685, .065],
      ], .009, '#19242e', 6, F_RUBBER);
    } else {
      // TOURIST: Sculpted multi-compartment expedition rucksack + sleeping roll + steel thermos + carabiner
      const packCol = '#3b4e5e', packDark = '#243340', packAccent = '#5e7a8c';
      jk.pill([0, .36, -.285], [.235, .285, .135], packCol, F_CLOTH, { exp: .38 });
      // Top lid dome & side compression straps
      jk.pill([0, .595, -.275], [.215, .085, .125], packAccent, F_CLOTH, { exp: .42 });
      jk.pill([0, .24, -.398], [.175, .105, .052], packDark, F_DARK, { exp: .36 });
      jk.bevelBox([0, .27, -.452], [.095, .042, .018], .005, coat, F_PUFF);
      for (const side of [-1, 1]) {
        // Compression buckles on backpack
        jk.beam([side * .12, .62, -.39], [side * .12, .38, -.42], .028, .012, dark, F_DARK);
        jk.bevelBox([side * .12, .44, -.424], [.038, .032, .016], .004, steel, F_METAL);
        // Contoured padded shoulder straps wrapping around front chest
        jk.tube([
          [side * .155, .61, -.18],
          [side * .185, .58, .04],
          [side * .202, .46, .198],
          [side * .218, .29, .185],
          [side * .235, .15, .04],
          [side * .215, .14, -.19],
        ], [.032, .015], dark, 7, F_DARK);
        jk.bevelBox([side * .202, .34, .212], [.044, .036, .018], .004, trim, F_METAL, [0, side * .25, 0]);
      }
      // Sternum chest strap + buckle
      jk.tube([[-.185, .43, .212], [0, .435, .238], [.185, .43, .212]], .013, dark, 6, F_DARK);
      jk.bevelBox([0, .435, .244], [.044, .030, .016], .004, '#e68c3e', F_CLOTH);
      // Rolled cyan thermal pad strapped underneath backpack
      jk.rod([-.25, .065, -.315], [.25, .065, -.315], .064, .064, '#5fa3b8', 12, F_CLOTH);
      for (const side of [-1, 1]) {
        jk.ring([side * .14, .065, -.315], [1, 0, 0], .069, .069, .011, dark, 12, 5, F_DARK);
      }
      // Stainless steel polar thermos tucked in right side pocket
      jk.rod([.258, .17, -.285], [.268, .36, -.285], .042, .042, steel, 10, F_METAL);
      jk.rod([.268, .36, -.285], [.270, .405, -.285], .038, .034, '#243542', 10, F_DARK);
      // Small orange climbing carabiner clipped on left pocket
      jk.ring([-.248, .28, -.32], [0, 0, 1], .028, .042, .007, '#ef7b38', 12, 5, F_METAL);
      // Camera woven neck strap curving down to chest
      jk.tube([
        [-.115, .67, .12], [-.135, .54, .235], [-.095, .42, .265],
      ], .010, '#2a3946', 6, F_CLOTH);
      jk.tube([
        [.115, .67, .12], [.135, .54, .235], [.095, .42, .265],
      ], .010, '#2a3946', 6, F_CLOTH);
    }

    // 2. HEAD: Sculpted face + hair + snug polar helmet/goggles/headlamp OR cozy ribbed beanie + vivid eyes
    const hd = createMeshKit();
    const hairCol = role === 'rescue' ? '#3a2c24' : (role === 'guide' ? '#2c2420' : '#4a3225');
    // Slim warm neck & chin-guard
    hd.lathe([
      [-.13, .102, .098, .012],
      [-.08, .110, .106, .018],
      [-.035, .104, .102, .022],
    ], 16, skin, F_SKIN);
    // Natural sculpted head oval centered at [0, .068, .024]
    hd.ball([0, .068, .024], [.146, .164, .150], (u, v) => {
      const faceMask = v > .34 && v < .58 ? Math.max(0, Math.sin(u * Math.PI * 2)) : 0;
      return faceMask > .4 ? mixHex(skin, '#d97065', .14) : skin;
    }, F_SKIN, 18, 12);
    // Natural hair cap covering back, sides & temples so no bare forehead gap ever shows
    hd.grid(20, 9, (u, v) => {
      const a = u * Math.PI * 2;
      const isFront = Math.cos(a) > .15;
      const theta = v * Math.PI * (isFront ? .44 : .74);
      const r = .156 * Math.sin(theta);
      return [Math.sin(a) * r, .078 + .170 * Math.cos(theta), .018 + Math.cos(a) * r * 1.02, hairCol, F_CLOTH];
    }, { wrapU: true, flip: true });
    // Warm rosy cheeks, subtle ears, cute nose & gentle smile line
    for (const side of [-1, 1]) {
      hd.ball([side * .078, .034, .148], [.034, .022, .018], cheek, F_SKIN, 8, 6);
      hd.ball([side * .142, .064, .018], [.022, .040, .028], skin, F_SKIN, 8, 6);
    }
    hd.pill([0, .052, .178], [.022, .030, .024], skin, F_SKIN, { exp: .65, rot: [.22, 0, 0] });
    hd.tube([[-.038, -.006, .165], [0, -.016, .176], [.038, -.006, .165]], .007, lip, 6, F_SKIN);

    if (uniform) {
      // Full-coverage sculpted Arctic rescue helmet concentric with head (no exposed bare dome!)
      const helmBase = rescue ? '#f0be3c' : '#2f7c6b';
      hd.grid(24, 14, (u, v) => {
        const a = u * Math.PI * 2;
        const backDrop = Math.cos(a) < 0 ? Math.abs(Math.cos(a)) * .068 : 0;
        const theta = v * Math.PI * .62;
        const rx = (.184 + .014 * Math.sin(theta * 2)) * Math.sin(theta);
        const rz = (.188 + .012 * Math.sin(theta * 2)) * Math.sin(theta);
        const crest = Math.exp(-Math.pow(Math.sin(a) * 4.5, 2)) * .020 * Math.sin(theta);
        const y = .094 - backDrop * Math.sin(theta) + (.178 + crest) * Math.cos(theta);
        const col = v > .84 ? coat : (v > .72 ? reflective : helmBase);
        const fn = v > .72 && v <= .84 ? F_REFL : F_HELMET;
        return [Math.sin(a) * rx, y, .018 + Math.cos(a) * rz, col, fn];
      }, { wrapU: true, flip: true });
      // Crisp helmet front visor brim + insulated ear-flap pods + chin strap
      hd.pill([0, .144, .196], [.154, .020, .066], dark, F_DARK, { exp: .34, rot: [.18, 0, 0] });
      for (const side of [-1, 1]) {
        hd.pill([side * .174, .058, .012], [.034, .066, .062], dark, F_DARK, { exp: .45 });
        hd.tube([[side * .156, .012, .030], [side * .112, -.068, .098], [0, -.092, .132]], .010, dark, 6, F_DARK);
      }
      // Elastic goggle strap hugging the helmet shell cleanly
      hd.ring([0, .094, .018], [0, 1, 0], .188, .192, .018, dark, 24, 6, F_CLOTH);
      // Curved mirrored polar goggles sitting snugly over eyes & nose bridge
      hd.grid(16, 6, (u, v) => {
        const a = (u - .5) * 1.42;
        const vy = (v - .5) * .094;
        const noseNotch = Math.exp(-Math.pow(a * 5.8, 2)) * .028 * (1 - v);
        const r = .176;
        return [Math.sin(a) * r, .088 + vy + noseNotch, .024 + Math.cos(a) * r, dark, F_RUBBER];
      });
      hd.grid(16, 5, (u, v) => {
        const a = (u - .5) * 1.28;
        const vy = (v - .5) * .070;
        const noseNotch = Math.exp(-Math.pow(a * 5.8, 2)) * .024 * (1 - v);
        const r = .186;
        const glint = Math.abs(u - .66 + v * .18) < .10 ? '#d2f5ff' : (rescue ? '#247292' : '#e08b36');
        return [Math.sin(a) * r, .088 + vy + noseNotch, .026 + Math.cos(a) * r, glint, F_LENS];
      });
      // Precision polar LED headlamp mounted on helmet brow
      hd.bevelBox([0, .204, .202], [.080, .052, .044], .011, dark, F_DARK, [-.12, 0, 0]);
      hd.ring([0, .204, .225], [0, -.12, 1], .023, .023, .007, steel, 12, 5, F_METAL);
      hd.ball([0, .204, .223], [.019, .019, .008], '#e2f8ff', F_GLOW, 10, 6);
    } else {
      // TOURIST: Cozy full-coverage knitted polar beanie concentric with head + thick folded ribbed cuff + pom-pom + bangs
      const hatCol = mixHex(coat, '#2c4257', .28);
      const hatLight = shadeHex('#edf4f7', 1.0);
      // Warm fur-trimmed parka hood resting softly behind collar
      hd.pill([0, .005, -.112], [.162, .125, .088], coat, F_PUFF, { exp: .55 });
      // Knitted beanie dome covering crown, brow & back smoothly
      hd.grid(26, 12, (u, v) => {
        const a = u * Math.PI * 2;
        const rib = 1 + .024 * Math.cos(a * 20);
        const backDip = Math.cos(a) < 0 ? Math.abs(Math.cos(a)) * .055 : 0;
        const theta = v * Math.PI * .60;
        const rx = .178 * Math.sin(theta) * rib;
        const rz = .182 * Math.sin(theta) * rib;
        const stripe = v > .54 && v < .68;
        const y = .102 - backDip * Math.sin(theta) + .176 * Math.cos(theta);
        return [Math.sin(a) * rx, y, .018 + Math.cos(a) * rz, stripe ? hatLight : hatCol, F_CLOTH];
      }, { wrapU: true, flip: true });
      // Thick folded ribbed beanie cuff sitting cleanly outside forehead & ears
      hd.lathe([
        [.112, .178, .184, .018],
        [.136, .190, .196, .018],
        [.166, .186, .192, .018],
        [.184, .174, .180, .018],
      ], 26, (u) => Math.sin(u * Math.PI * 40) > 0 ? hatLight : mixHex(hatCol, '#eef5f8', .48), F_CLOTH);
      // Soft hair bangs peeking right beneath beanie cuff
      hd.pill([-.055, .122, .156], [.068, .028, .036], hairCol, F_CLOTH, { exp: .55, rot: [.15, .18, -.16] });
      hd.pill([.048, .122, .156], [.064, .026, .034], hairCol, F_CLOTH, { exp: .55, rot: [.15, -.18, .14] });
      // Fluffy multi-tuft pom-pom sitting proudly on beanie crown
      hd.ball([0, .298, .005], [.062, .058, .062], hatLight, F_CLOTH, 12, 8);
      hd.ball([.018, .312, .012], [.038, .036, .038], coat, F_CLOTH, 8, 6);
      // Expressive layered eyes + soft arched eyebrows for friendly tourist face
      for (const side of [-1, 1]) {
        hd.tube([[side * .032, .106, .166], [side * .066, .114, .162], [side * .098, .104, .148]], .008, hairCol, 5, F_CLOTH);
        hd.ball([side * .062, .076, .166], [.030, .024, .014], '#faf8f2', F_LENS, 10, 6);
        hd.ball([side * .063, .076, .175], [.018, .018, .010], '#375364', F_LENS, 8, 6);
        hd.ball([side * .063, .076, .180], [.010, .011, .006], '#101820', F_LENS, 6, 5);
        hd.ball([side * .056, .082, .184], [.006, .006, .004], '#ffffff', F_GLOW, 5, 4);
      }
    }

    // 3. ARMS: Quilted puffer sleeves + elbow patches + sculpted mittens/gloves + glowing marshal wand
    const arms = [-1, 1].map(side => {
      const up = createMeshKit();
      // Soft integrated shoulder joint + 3-baffle quilted upper sleeve
      up.ball([0, -.016, 0], [.108, .106, .106], mixHex(coat, coatDark, .35), F_PUFF, 14, 9);
      up.lathe([
        [-.285, .092, .092, 0],
        [-.24, .100, .100, 0],
        [-.19, .094, .094, 0],
        [-.14, .105, .105, 0],
        [-.08, .098, .098, 0],
        [-.02, .108, .108, 0],
      ], 16, (u, v) => {
        if (v > .22 && v < .38) return uniform ? reflective : trim;
        return shadeHex(coat, .94 + .08 * Math.sin(v * Math.PI * 6));
      }, (u, v) => (v > .22 && v < .38 && uniform) ? F_REFL : F_PUFF);

      const lo = createMeshKit();
      // Articulated elbow cap + forearm sleeve + wrist velcro cuff
      lo.ball([0, -.005, -.008], [.098, .096, .102], dark, F_DARK, 12, 8);
      lo.lathe([
        [-.195, .096, .096, 0],
        [-.155, .090, .090, 0],
        [-.10, .102, .102, 0],
        [-.04, .096, .096, 0],
        [.0, .094, .094, 0],
      ], 16, (u, v) => {
        if (v < .24) return uniform ? reflective : dark;
        return shadeHex(coat, .95 + .07 * Math.sin(v * Math.PI * 4));
      }, (u, v) => (v < .24 && uniform) ? F_REFL : F_PUFF);
      // Velcro cuff strap
      lo.ring([0, -.168, 0], [0, 1, 0], .098, .098, .012, dark, 14, 5, F_DARK);
      // Sculpted polar winter glove: curved palm + articulated finger cluster + opposable thumb + palm grip patch
      lo.pill([0, -.238, .010], [.074, .062, .052], gloves, F_DARK, { exp: .45 });
      lo.pill([0, -.236, .048], [.054, .042, .016], gloveTrim, F_RUBBER, { exp: .4 });
      for (let f = 0; f < 4; f++) {
        const fx = (f - 1.5) * .032;
        const fl = [.058, .068, .064, .052][f];
        lo.tube([
          [fx, -.272, .012],
          [fx, -.272 - fl * .55, .028],
          [fx, -.272 - fl, .042],
        ], [.016, .015, .012], gloves, 7, F_DARK);
      }
      lo.tube([
        [-side * .058, -.228, .024],
        [-side * .082, -.245, .054],
        [-side * .072, -.268, .072],
      ], [.020, .018, .015], gloves, 7, F_DARK);

      // Guide's high-detail glowing orange traffic marshal wand
      if (guide && side === 1) {
        lo.rod([0, -.252, -.02], [0, -.252, .12], .026, .024, dark, 10, F_RUBBER);
        lo.ring([0, -.252, .12], [0, 0, 1], .028, .028, .008, steel, 10, 5, F_METAL);
        lo.rod([0, -.252, .125], [0, -.252, .345], .024, .022, '#ff7d30', 12, F_WAND);
        lo.ring([0, -.252, .25], [0, 0, 1], .026, .026, .006, reflective, 10, 5, F_REFL);
        lo.ball([0, -.252, .350], .022, '#ffd080', F_GLOW, 8, 6);
        lo.ring([0, -.252, -.028], [1, 0, 0], .022, .034, .005, dark, 10, 4, F_CLOTH);
      }
      return { upper: up.build(), lower: lo.build() };
    });

    // 4. LEGS: Insulated ski pants + contoured knee pads + gaiters + deep-lug expedition snow boots
    const th = createMeshKit();
    th.lathe([
      [-.36, .112, .110, 0],
      [-.26, .126, .122, .004],
      [-.14, .138, .134, .004],
      [-.03, .148, .142, 0],
      [.03, .142, .138, 0],
    ], 16, (u, v) => shadeHex(dark, .95 + .07 * Math.sin(v * Math.PI * 5)), F_CLOTH);

    const sh = createMeshKit();
    // Articulated waterproof knee pad with stitched ridges
    sh.pill([0, -.018, .056], [.118, .092, .064], trim, F_RUBBER, { exp: .42 });
    for (const dy of [-.028, .022]) {
      sh.tube([[-.08, dy - .018, .108], [0, dy - .018, .122], [.08, dy - .018, .108]], .009, dark, 6, F_DARK);
    }
    // Lower ski pant & gaiter cuff
    sh.lathe([
      [-.28, .116, .118, .006],
      [-.21, .124, .124, .004],
      [-.11, .118, .118, 0],
      [-.01, .112, .112, 0],
    ], 16, (u, v) => v < .22 ? trim : dark, F_CLOTH);
    sh.ring([0, -.255, .006], [0, 1, 0], .122, .124, .014, dark, 14, 5, F_RUBBER);
    // Expedition insulated snow boot: rounded upper + rubber toe bumper + lugged sole + crossed laces + eyelets
    sh.pill([0, -.335, .065], [.126, .098, .178], '#2d3f4d', F_DARK, { exp: .42 });
    sh.pill([0, -.355, .185], [.116, .068, .085], sole, F_RUBBER, { exp: .48 });
    sh.bevelBox([0, -.412, .068], [.262, .062, .368], .014, sole, F_RUBBER);
    // Deep sole traction lugs along the bottom edge
    for (let i = 0; i < 4; i++) {
      sh.bevelBox([0, -.442, -.075 + i * .096], [.242, .022, .048], .005, '#0d141a', F_RUBBER);
    }
    // Boot tongue & metallic lace hooks + 3 crossed laces
    for (let i = 0; i < 3; i++) {
      const ly = -.275 - i * .034, lz = .118 + i * .026;
      sh.rod([-.068, ly, lz], [.068, ly - .016, lz + .012], .008, .008, ivory, 5, F_CLOTH);
      sh.rod([.068, ly, lz], [-.068, ly - .016, lz + .012], .008, .008, ivory, 5, F_CLOTH);
      for (const sx of [-.072, .072]) sh.ball([sx, ly, lz], .011, brass, F_METAL, 6, 4);
    }

    // 5. DSLR CAMERA (for tourists): magnesium body, ergonomic grip, pentaprism, zoom lens + red ring + coated glass
    let cameraGeo = null;
    if (!uniform) {
      const cm = createMeshKit();
      cm.bevelBox([0, 0, 0], [.30, .178, .124], .020, sole, F_DARK);
      // Right-hand ergonomic grip + red accent stripe + silver shutter button
      cm.pill([-.122, -.005, .042], [.044, .086, .048], '#18222a', F_RUBBER, { exp: .45 });
      cm.rod([-.122, .045, .086], [-.122, -.035, .086], .007, .007, '#d94534', 6, F_CLOTH);
      cm.rod([-.112, .088, .035], [-.112, .106, .035], .016, .016, steel, 8, F_METAL);
      // Pentaprism viewfinder hump + hotshoe + mode dial
      cm.bevelBox([.018, .106, -.006], [.118, .054, .106], .012, dark, F_DARK);
      cm.bevelBox([.018, .136, -.006], [.056, .010, .052], .003, steel, F_METAL);
      cm.rod([.105, .086, -.005], [.105, .112, -.005], .026, .026, trim, 10, F_METAL);
      // Multi-stage telephoto lens barrel with rubber focus grip, classic red pro-ring & deep coated glass element
      cm.rod([.022, -.002, .058], [.022, -.002, .115], .082, .080, dark, 18, F_METAL);
      cm.rod([.022, -.002, .115], [.022, -.002, .178], .078, .076, '#1a232b', 18, F_RUBBER);
      cm.ring([.022, -.002, .164], [0, 0, 1], .079, .079, .008, '#dc3d2f', 18, 6, F_CLOTH);
      cm.ring([.022, -.002, .184], [0, 0, 1], .076, .076, .011, sole, 18, 6, F_DARK);
      // Deep concave sapphire-coated glass front element + specular catchlight
      cm.ball([.022, -.002, .174], [.064, .064, .020], '#1c4d70', F_LENS, 14, 8);
      cm.ball([.002, .020, .191], [.018, .010, .005], '#d9f4ff', F_GLOW, 8, 5);
      cameraGeo = cm.build();
    }

    return {
      jacket: jk.build(),
      head: hd.build(),
      arms,
      camera: cameraGeo,
      thigh: th.build(),
      shin: sh.build(),
    };
  }

  function pivot(parent, x, y, z) {
    const node = new THREE.Group(); node.position.set(x, y, z); parent.add(node); return node;
  }
  function mount(parent, form, castShadow = false) {
    const piece = new THREE.Mesh(form, material);
    piece.castShadow = castShadow; piece.receiveShadow = true; parent.add(piece);
  }

  function create({ role = 'rescue', coat = '#df632d', skin = '#d49a77' } = {}) {
    const key = `${role}:${coat}:${skin}`;
    if (!cache.has(key)) cache.set(key, build(role, coat, skin));
    const model = cache.get(key), root = new THREE.Group(), hips = pivot(root, 0, .797, 0);
    const torso = pivot(hips, 0, 0, 0), head = pivot(torso, 0, .86, 0);
    mount(torso, model.jacket, true); mount(head, model.head, true);
    const camera = model.camera ? pivot(torso, 0, .427, .284) : null;
    if (camera) mount(camera, model.camera);
    const arms = [], legs = [];
    for (const [i, side] of [-1, 1].entries()) {
      const shoulder = pivot(torso, side * .322, .55, 0), elbow = pivot(shoulder, 0, -.29, 0);
      mount(shoulder, model.arms[i].upper, true); mount(elbow, model.arms[i].lower);
      arms.push({ shoulder, elbow });
      const hip = pivot(hips, side * .161, 0, 0), knee = pivot(hip, 0, -.36, 0);
      mount(hip, model.thigh); mount(knee, model.shin, true); legs.push({ hip, knee });
    }
    function pose({ kind = 'idle', time = 0, motion = 1, phase = 0, bend = 1, wrap = 0, release = false } = {}) {
      const walk = kind === 'walk', signal = kind === 'signal', treat = kind === 'treat', kneel = kind === 'kneel';
      const working = treat || kneel;
      const gait = walk ? Math.sin(time * 8 + phase) * motion : 0;
      const photo = kind === 'photo', crouch = kneel ? bend : 0;
      const reach = working ? Math.sin(time * (release ? 8 : 5) + phase) * motion * bend : 0;
      hips.position.y = .797 - .209 * crouch * crouch - (treat ? .028 : 0) + Math.abs(gait) * .025;
      torso.rotation.set(crouch * .37 + (treat ? .21 : 0) + gait * .04, working ? reach * .105 : 0, walk ? gait * .043 : 0);
      head.rotation.set(crouch * .18 + (treat ? .16 : 0) - wrap * .17, signal ? -.18 : Math.sin(time * 1.5 + phase) * .075 * motion, 0);
      if (camera) {
        camera.position.set(0, photo ? .911 : .375, photo ? .33 : .315);
        camera.rotation.x = photo ? 0 : .21 + gait * .15;
      }
      for (const [i, side] of [-1, 1].entries()) {
        const { shoulder, elbow } = arms[i], { hip, knee } = legs[i];
        const wave = signal && side === 1;
        const hand = side * reach * (release ? (i === 0 ? .38 : .07) : .25);
        shoulder.rotation.set(photo ? -1.82 : working ? -.13 - .98 * bend + hand - .46 * wrap : walk ? side * gait * .56 : wave ? -.28 : -.08,
          side * (photo ? -.29 : working ? -.16 + .56 * wrap : 0), wave ? 1.33 : side * (working ? .09 : .19));
        elbow.rotation.set(photo ? -1.16 : working ? -.18 - .47 * bend - hand * .57 - .22 * wrap : walk ? -.24 : wave ? -.36 : -.18, 0,
          wave ? .58 + Math.sin(time * 7 + phase) * .34 * motion : 0);
        hip.rotation.set(kneel ? (i === 0 ? -1.13 : -.27) * crouch : treat ? -.30 : side * gait * .49, 0, 0);
        knee.rotation.x = kneel ? (i === 0 ? 1.25 : 1.36) * crouch : treat ? .53 : Math.max(0, -side * gait) * .49;
      }
    }
    pose();
    return { root, pose };
  }
  function dispose(release = r => r?.dispose?.()) {
    for (const model of cache.values()) {
      release(model.jacket); release(model.head); release(model.camera); release(model.thigh); release(model.shin);
      for (const arm of model.arms) { release(arm.upper); release(arm.lower); }
    }
    cache.clear(); release(material);
  }
  return { create, dispose };
}
