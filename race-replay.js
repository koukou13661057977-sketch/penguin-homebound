// Deterministic 40Hz 6-Perspective Global Replay Recorder & Player for 3v3 Polar Boss Race.
// Pure logic module (zero DOM / zero Three.js):
//   - Records initial match seed + loadout + AI levels + delta-compressed human inputs & actions
//   - Typical 8-minute 3v3 match replay is only 15-45 KB JSON, exportable & shareable!
//   - ReplayPlayer supports 0.5x/1x/2x/4x speed, pause, instant seek/scrub, and switching camera
//     across all 6 players (blue-0..2 + red-0..2) with full HUD & 3D scene fidelity!

import {
  createRaceMatch, stepRaceMatch, buyShopCard, castHandCard,
  triggerUlt, triggerGear, triggerRescue, sendTacticSignal, computeRaceMVP, advanceRoom,
} from './race-sim.js?v=4.0.0-release2';

export const REPLAY_VERSION = 1;
export const REPLAY_FIXED_DT = 0.025; // Strict 40Hz deterministic simulation tick!

function packInput(inp) {
  return [
    Math.round((inp?.x || 0) * 1000) / 1000,
    Math.round((inp?.z || 0) * 1000) / 1000,
    inp?.slide ? 1 : 0,
    inp?.fire ? 1 : 0,
  ];
}

export function createReplayRecorder(config) {
  const cleanConfig = {
    species: config.species || 'gentoo',
    gear: config.gear || 'homing_shards',
    deck: Array.isArray(config.deck) ? [...config.deck] : undefined,
    bossId: config.bossId || null,
    mapId: config.mapId || 'blacktide_rift',
    seed: config.seed,
    playerName: config.playerName || '你',
    allyAiLevel: config.allyAiLevel || 'lv3',
    enemyAiLevel: config.enemyAiLevel || 'lv2',
    ...(Array.isArray(config.players) ? { players: config.players, seat: config.seat } : {}),
  };
  const roomFrames = [];
  let previousSeats = '';
  function recordRoom(tick, frame) {
    const seats = JSON.stringify(frame.seats);
    if (seats !== previousSeats || frame.actions?.length) roomFrames.push([tick,seats === previousSeats ? null : frame.seats,frame.actions || []]);
    previousSeats = seats;
  }
  const inputs = [];     // Delta-encoded: [tick, x, z, slide, fire]
  const actions = [];    // [tick, kind, arg]
  const highlights = []; // { time, tick, kind, label }
  let lastPacked = null;
  let steppedTicks = 0;

  function recordInput(tick, inp) {
    steppedTicks = Math.max(steppedTicks, tick + 1);
    const p = packInput(inp);
    if (!lastPacked || p[0] !== lastPacked[0] || p[1] !== lastPacked[1] || p[2] !== lastPacked[2] || p[3] !== lastPacked[3]) {
      inputs.push([tick, p[0], p[1], p[2], p[3]]);
      lastPacked = p;
    }
    return { x: p[0], z: p[1], slide: !!p[2], fire: !!p[3] };
  }

  function recordAction(tick, kind, arg = null) {
    steppedTicks = Math.max(steppedTicks, tick + 1);
    actions.push(arg === null ? [tick, kind] : [tick, kind, arg]);
  }

  function observeEvents(tick, sim) {
    steppedTicks = Math.max(steppedTicks, tick + 1);
    if (!sim?.events?.length) return;
    for (const ev of sim.events) {
      if (ev.type === 'boss_enter') {
        highlights.push({ time: +sim.time.toFixed(1), tick, kind: 'boss', label: `${ev.teamId === 'blue' ? '蓝队' : '红队'}进入Boss战` });
      } else if (ev.type === 'boss_weak') {
        highlights.push({ time: +sim.time.toFixed(1), tick, kind: 'weak', label: `${ev.teamId === 'blue' ? '蓝队' : '红队'}破盾虚弱` });
      } else if (ev.type === 'epic_ace') {
        highlights.push({ time: +sim.time.toFixed(1), tick, kind: 'ace', label: `释放史诗王牌卡` });
      } else if (ev.type === 'airdrop') {
        highlights.push({ time: +sim.time.toFixed(1), tick, kind: 'airdrop', label: `${ev.teamId === 'blue' ? '蓝队' : '红队'}夺取空投` });
      }
    }
  }

  function finalize(sim) {
    const mvp = computeRaceMVP(sim);
    return {
      version: REPLAY_VERSION,
      id: `rep_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`,
      recordedAt: new Date().toISOString(),
      // Preserve the original draw sequence. Selecting the resolved boss/map
      // again would skip RNG draws and change AI teammates and shops.
      config: { ...cleanConfig, seed: sim.seed },
      ...(cleanConfig.players ? { roomFrames: roomFrames.slice() } : {}),
      meta: {
        winner: sim.winner, seatTeam: cleanConfig.seat?.teamId || 'blue',
        status: sim.status,
        duration: +sim.time.toFixed(1),
        totalTicks: Math.max(1, steppedTicks),
        bossId: sim.bossDef.id,
        bossName: sim.bossDef.name,
        mapId: sim.map.id,
        mapName: sim.map.name,
        species: cleanConfig.players?.find(p=>p.teamId===cleanConfig.seat?.teamId&&p.slotIndex===cleanConfig.seat?.slotIndex)?.species || cleanConfig.species,
        playerName: cleanConfig.players?.find(p=>p.teamId===cleanConfig.seat?.teamId&&p.slotIndex===cleanConfig.seat?.slotIndex)?.name || cleanConfig.playerName,
        allyAiLevel: cleanConfig.allyAiLevel,
        enemyAiLevel: cleanConfig.enemyAiLevel,
        mvpName: mvp.member?.name || '',
        mvpScore: mvp.score || 0,
        blueDamage: sim.teams.blue.members.reduce((s, m) => s + m.stats.bossDamage, 0),
        redDamage: sim.teams.red.members.reduce((s, m) => s + m.stats.bossDamage, 0),
      },
      highlights: highlights.slice(0, 28),
      inputs: inputs.slice(),
      actions: actions.slice(),
    };
  }

  return { recordInput, recordAction, recordRoom, observeEvents, finalize };
}

export function validateReplayData(data) {
  if (!data || typeof data !== 'object') return { ok: false, error: '无效的回放文件格式' };
  if (data.version !== REPLAY_VERSION) return { ok: false, error: `回放版本不兼容 (v${data.version})` };
  if (!data.config || typeof data.config.seed !== 'number' || !Array.isArray(data.inputs) || !Array.isArray(data.actions)) {
    return { ok: false, error: '回放缺少关键配置或操作序列' };
  }
  const max = data.meta?.totalTicks;
  const validTick = n => Number.isInteger(n) && n >= 0 && n < max;
  const sorted = (r,i,rows) => Array.isArray(r) && validTick(r[0]) && (!i || r[0] >= rows[i-1][0]);
  const validAxis = v => Number.isFinite(v) && Math.abs(v) <= 1.001;
  const side = v => v && ['red','blue'].includes(v.teamId) && [0,1,2].includes(v.slotIndex);
  const seat = id => typeof id === 'string' && /^(red|blue)-[0-2]$/.test(id);
  const allowedAction = k => ['ult','gear','rescue','buy','cast','tactic'].includes(k);
  if (!Number.isFinite(data.config.seed) || !Number.isInteger(max) ||
      max < 1 || max > 28000 || data.inputs.length > 28000 || data.actions.length > 56000 ||
      !data.inputs.every((r,i,rows) => sorted(r,i,rows) && validAxis(r[1]) && validAxis(r[2])) ||
      !data.actions.every((r,i,rows) => sorted(r,i,rows) && allowedAction(r[1]))) return {ok:false,error:'回放时序有误'};
  if (data.highlights != null && (!Array.isArray(data.highlights) || data.highlights.length > 128 ||
      !data.highlights.every(h => h && validTick(h.tick) && Number.isFinite(h.time) &&
      typeof h.kind === 'string' && typeof h.label === 'string'))) return {ok:false,error:'回放标记有误'};
  const players = data.config.players;
  if ((players != null && (!Array.isArray(players) || players.length > 6 || !players.every(side))) ||
      (data.config.seat != null && !side(data.config.seat))) return {ok:false,error:'回放成员有误'};
  if (data.roomFrames != null && (!Array.isArray(data.roomFrames) || data.roomFrames.length > 14000 ||
      !data.roomFrames.every((r,i,rows) => sorted(r,i,rows) && r[0]%2===0 && Array.isArray(r[2]) &&
        r[2].every(a => Array.isArray(a) && seat(a[0]) && allowedAction(a[1])) &&
        (r[1]===null || (typeof r[1]==='object' && !Array.isArray(r[1]) &&
          Object.entries(r[1]).every(([id,v]) => seat(id) && v && validAxis(v.x) && validAxis(v.z)))))))
    return {ok:false,error:'回放分队数据有误'};
  return { ok: true };
}

export function createReplayPlayer(replayData) {
  const chk = validateReplayData(replayData);
  if (!chk.ok) throw new Error(chk.error);

  const totalTicks = Math.max(1, replayData.meta?.totalTicks || 1);
  let sim = null;
  let tick = 0;
  let inpPtr = 0;
  let actPtr = 0, roomPtr = 0, seats = {};
  let curInput = { x: 0, z: 0, slide: false, fire: false };
  let playing = true;
  let speed = 1.0;
  let acc = 0;
  let watchTeam = replayData.config.seat?.teamId==='red'?'red':'blue';
  let watchSlot = [1,2].includes(replayData.config.seat?.slotIndex)?replayData.config.seat.slotIndex:0;

  function resetToZero() {
    sim = createRaceMatch(replayData.config);
    tick = 0;
    inpPtr = 0;
    actPtr = 0; roomPtr = 0; seats = {};
    curInput = { x: 0, z: 0, slide: false, fire: false };
    acc = 0;
  }

  function advanceOneTick() {
    if (Array.isArray(replayData.roomFrames)) {
      const next = replayData.roomFrames[roomPtr];
      let actions = [];
      if (next && next[0] === tick) {
        roomPtr++;
        seats = next[1] || seats;
        actions = next[2];
      }
      advanceRoom(sim, { seats, actions }, tick % 2);
      tick++;
      return;
    }
    while (inpPtr < replayData.inputs.length && replayData.inputs[inpPtr][0] <= tick) {
      const row = replayData.inputs[inpPtr++];
      curInput = { x: row[1], z: row[2], slide: !!row[3], fire: !!row[4] };
    }
    while (actPtr < replayData.actions.length && replayData.actions[actPtr][0] <= tick) {
      const [, kind, arg] = replayData.actions[actPtr++];
      const me = sim.teams.blue.members[0];
      if (kind === 'ult') triggerUlt(sim, me);
      else if (kind === 'gear') triggerGear(sim, me);
      else if (kind === 'rescue') triggerRescue(sim, me);
      else if (kind === 'buy') buyShopCard(sim, me, Number(arg || 0));
      else if (kind === 'cast') castHandCard(sim, me, Number(arg || 0));
      else if (kind === 'tactic') sendTacticSignal(sim, arg);
    }
    stepRaceMatch(sim, curInput, REPLAY_FIXED_DT);
    tick++;
  }

  function seekToTick(targetTick) {
    const clamped = Math.max(0, Math.min(totalTicks, Math.round(targetTick)));
    if (clamped < tick) resetToZero();
    while (tick < clamped && sim.status !== 'won' && sim.status !== 'lost') {
      advanceOneTick();
    }
    acc = 0;
    return sim;
  }

  function stepFrame(dt) {
    const events = [];
    if (!playing || tick >= totalTicks || sim.status === 'won' || sim.status === 'lost') {
      if (tick >= totalTicks || sim.status === 'won' || sim.status === 'lost') playing = false;
      return events;
    }
    acc += Math.min(0.1, dt) * speed;
    let guard = 0;
    while (acc >= REPLAY_FIXED_DT && guard++ < 16 && tick < totalTicks && sim.status !== 'won' && sim.status !== 'lost') {
      advanceOneTick();
      for (const ev of sim.events) events.push(ev);
      acc -= REPLAY_FIXED_DT;
    }
    return events;
  }

  resetToZero();

  return {
    data: replayData,
    totalTicks,
    get sim() { return sim; },
    get tick() { return tick; },
    get progress() { return Math.min(1, tick / totalTicks); },
    get playing() { return playing; },
    set playing(v) { playing = !!v; },
    get speed() { return speed; },
    set speed(v) { speed = Math.max(0.25, Math.min(8, Number(v) || 1)); },
    get watchTeam() { return watchTeam; },
    get watchSlot() { return watchSlot; },
    setWatch(teamId, slotIndex) {
      watchTeam = teamId === 'red' ? 'red' : 'blue';
      watchSlot = Math.max(0, Math.min(2, Number(slotIndex) || 0));
    },
    seekToTick,
    seekToFraction(f) { return seekToTick(Math.round(Math.max(0, Math.min(1, f)) * totalTicks)); },
    stepFrame,
  };
}
