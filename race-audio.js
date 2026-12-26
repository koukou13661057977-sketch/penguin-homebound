// Procedural Adaptive WebAudio Soundtrack & Tactical Combat SFX Engine for 3v3 Polar Boss Race.
// 100% offline procedural synthesis (zero external audio files), degrades gracefully without WebAudio.
// Adapts seamlessly from brisk polar-harp racing theme -> heroic brass/percussion Boss showdown -> Phase 3 climax!

export function createRaceAudio() {
  let ctx = null, master = null, enabled = true, volume = 0.72;
  let active = false, stepTimer = 0, beat = 0;

  function ensure() {
    if (!enabled) return null;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume * 0.42;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'triangle', gain = 0.25, endFreq = null, delay = 0) {
    const c = ensure();
    if (!c || !master) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq = 1200, gain = 0.22, delay = 0, q = 1.2) {
    const c = ensure();
    if (!c || !master) return;
    const now = c.currentTime + delay;
    const len = Math.max(128, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = c.createBufferSource(); src.buffer = buf;
    const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = filterFreq; flt.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(gain, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(now);
  }

  function playEvent(ev) {
    if (!enabled || !active) return;
    switch (ev.type) {
      case 'shoot':
        tone(1180 + Math.random() * 140, 0.075, 'triangle', 0.11, 640);
        break;
      case 'fish':
        tone(660, 0.10, 'sine', 0.20, 990);
        tone(990, 0.14, 'triangle', 0.16, 1320, 0.05);
        break;
      case 'boost':
        tone(340, 0.28, 'sawtooth', 0.14, 1120);
        noiseBurst(0.24, 2400, 0.16);
        break;
      case 'jump_ramp':
        tone(320, 0.34, 'triangle', 0.22, 1280);
        tone(640, 0.28, 'sine', 0.16, 1760, 0.06);
        noiseBurst(0.22, 2800, 0.14);
        break;
      case 'graze':
        tone(1174, 0.08, 'sine', 0.20, 1760);
        tone(1568, 0.12, 'triangle', 0.18, 2349, 0.04);
        break;
      case 'barrel_blast':
        tone(125, 0.44, 'sawtooth', 0.38, 34);
        noiseBurst(0.40, 520, 0.36);
        break;
      case 'airdrop':
        [523.2, 659.2, 1046.5].forEach((f, i) => tone(f, 0.24, 'triangle', 0.22, f * 1.05, i * 0.07));
        break;
      case 'epic_ace':
        tone(196, 0.65, 'sawtooth', 0.28, 98);
        tone(392, 0.58, 'triangle', 0.24, 784, 0.06);
        tone(587.3, 0.62, 'sine', 0.26, 1174.6, 0.12);
        noiseBurst(0.46, 1600, 0.26, 0.08);
        break;
      case 'card_buy':
        tone(784, 0.09, 'triangle', 0.18, 1046);
        tone(1046, 0.12, 'sine', 0.16, 1568, 0.05);
        break;
      case 'card_cast':
        if (ev.category === 'curse') {
          tone(220, 0.32, 'sawtooth', 0.22, 92);
          tone(330, 0.28, 'triangle', 0.16, 146, 0.04);
        } else {
          tone(523, 0.16, 'triangle', 0.20, 784);
          tone(784, 0.22, 'sine', 0.18, 1046, 0.06);
        }
        break;
      case 'card_counter':
        tone(880, 0.14, 'sine', 0.26, 1760);
        tone(1320, 0.26, 'triangle', 0.22, 2093, 0.06);
        break;
      case 'gear':
        if (ev.gearId === 'ice_hammer') {
          tone(140, 0.42, 'sine', 0.42, 36);
          noiseBurst(0.32, 780, 0.34, 0.05);
        } else if (ev.gearId === 'orca_whistle') {
          tone(580, 0.35, 'sine', 0.24, 920);
          tone(180, 0.48, 'triangle', 0.30, 68, 0.14);
          noiseBurst(0.45, 900, 0.26, 0.18);
        } else if (ev.gearId === 'hydro_beam') {
          tone(420, 0.40, 'sawtooth', 0.16, 620);
          noiseBurst(0.55, 1900, 0.24);
        } else {
          for (let i = 0; i < 4; i++) tone(980 + i * 160, 0.10, 'triangle', 0.14, 1480, i * 0.04);
        }
        break;
      case 'ult':
        tone(261.6, 0.55, 'sawtooth', 0.20, 523.2);
        tone(392.0, 0.55, 'triangle', 0.22, 784.0, 0.06);
        tone(523.2, 0.65, 'sine', 0.24, 1046.5, 0.12);
        noiseBurst(0.38, 2600, 0.20, 0.08);
        break;
      case 'boss_enter':
        tone(110, 0.75, 'sawtooth', 0.32, 55);
        tone(164.8, 0.70, 'triangle', 0.22, 82.4, 0.12);
        noiseBurst(0.65, 520, 0.28);
        break;
      case 'boss_phase':
        tone(146.8, 0.50, 'sawtooth', 0.28, 73.4);
        tone(220, 0.55, 'triangle', 0.20, 110, 0.10);
        break;
      case 'boss_weak':
        tone(523.2, 0.22, 'triangle', 0.28, 1046.5);
        tone(659.2, 0.30, 'sine', 0.24, 1318.5, 0.07);
        tone(784.0, 0.42, 'sine', 0.26, 1568.0, 0.14);
        break;
      case 'rescue':
        tone(523.2, 0.18, 'sine', 0.22, 659.2);
        tone(659.2, 0.22, 'sine', 0.22, 784.0, 0.09);
        tone(1046.5, 0.34, 'triangle', 0.24, 1046.5, 0.18);
        break;
      case 'hurt':
      case 'snag':
        tone(180, 0.18, 'sawtooth', 0.20, 74);
        noiseBurst(0.14, 600, 0.16);
        break;
      case 'race_start':
        tone(523.2, 0.16, 'triangle', 0.22, 523.2);
        tone(784.0, 0.34, 'triangle', 0.26, 1046.5, 0.08);
        break;
      case 'tut_step':
        tone(659.2, 0.14, 'sine', 0.24, 880.0);
        tone(880.0, 0.16, 'triangle', 0.24, 1174.7, 0.07);
        tone(1318.5, 0.28, 'sine', 0.26, 1318.5, 0.14);
        break;
      case 'tut_allies':
        tone(392.0, 0.26, 'triangle', 0.26, 523.2);
        tone(523.2, 0.30, 'triangle', 0.26, 784.0, 0.08);
        tone(784.0, 0.44, 'sine', 0.28, 1046.5, 0.16);
        break;
      case 'match_end':
        if (ev.winner === 'blue') {
          [523.2, 659.2, 784.0, 1046.5].forEach((f, i) => tone(f, 0.42, 'triangle', 0.24, f * 1.01, i * 0.10));
        } else {
          [392.0, 349.2, 311.1, 261.6].forEach((f, i) => tone(f, 0.45, 'sawtooth', 0.18, f * 0.98, i * 0.12));
        }
        break;
    }
  }

  // Adaptive polar soundtrack pulse (brisk harp arps during race -> dramatic orchestral bass & drums during Boss!)
  const RACE_NOTES = [261.6, 329.6, 392.0, 493.9, 523.2, 493.9, 392.0, 329.6];
  const BOSS_BASS  = [110.0, 110.0, 130.8, 123.5, 98.0, 98.0, 116.5, 110.0];
  const BOSS_LEAD  = [440.0, 523.2, 587.3, 659.2, 587.3, 523.2, 493.9, 440.0];

  function update(sim, dt) {
    if (!enabled || !active || !sim || sim.status !== 'playing') return;
    const blue = sim.teams.blue;
    const isBoss = blue.inBoss;
    const p3 = isBoss && blue.boss.phase >= 3;
    const stepLen = isBoss ? (p3 ? 0.19 : 0.215) : 0.24;
    stepTimer += dt;
    if (stepTimer < stepLen) return;
    stepTimer -= stepLen;
    const idx = beat++ % 8;

    if (!isBoss) {
      // Crisp polar racing groove: crystal arp + light rim kick
      tone(RACE_NOTES[idx] * (beat % 16 >= 8 ? 1.122 : 1.0), 0.20, 'triangle', 0.055);
      if (idx % 4 === 0) tone(98, 0.12, 'sine', 0.10, 46);
      if (idx % 2 === 1) noiseBurst(0.035, 3400, 0.035, 0, 2.0);
    } else {
      // Heroic Boss battle orchestral pulse!
      if (idx % 2 === 0) tone(BOSS_BASS[idx], 0.28, 'sawtooth', 0.085, BOSS_BASS[idx] * 0.96);
      if (idx === 0 || idx === 3 || idx === 6) tone(84, 0.14, 'sine', 0.16, 36);
      if (idx % 2 === 1) noiseBurst(0.045, 2200, 0.055);
      if (p3 || idx % 2 === 0) {
        const f = BOSS_LEAD[(idx + Math.floor(beat / 8)) % 8] * (blue.boss.weakTimer > 0 ? 1.25 : 1.0);
        tone(f, 0.18, 'triangle', 0.05);
      }
    }
  }

  return {
    setSettings(on, vol) {
      enabled = !!on;
      volume = Math.max(0, Math.min(1, vol ?? 0.72));
      if (master && ctx) master.gain.setTargetAtTime(enabled ? volume * 0.42 : 0.0001, ctx.currentTime, 0.04);
    },
    start() { active = true; stepTimer = 0; beat = 0; ensure(); },
    stop() { active = false; },
    playEvent,
    update,
  };
}
