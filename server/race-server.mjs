// Zero-Dependency Authoritative 3v3 Polar Boss Race WebSocket Room Server (Node.js 20+)
// Shares the EXACT pure simulation engine (../dist/race-sim.js) to prevent client cheating!
// Features:
//   - Built-in RFC 6455 WebSocket handshake & framing (zero npm install required!)
//   - 6-char room codes (create/join), Quick Match queue & automatic AI backfill for < 6 human players
//   - 20Hz authoritative simulation loop + snapshot/event broadcast + RTT ping/pong
//   - 15-second AI takeover & resumeToken reconnection on transient disconnects
//   - GET /health endpoint for Render / Fly.io / Docker health probes

import http from 'node:http';
import crypto from 'node:crypto';
import {
  createRaceMatch, advanceRoom, serializeRaceSnapshot,
} from '../dist/race-sim.js';
import { RACE_DECK_PRESETS, validateDeck, DECK_SIZE } from '../dist/race-cards.js';
import { RACE_PENGUINS, RACE_GEARS, getBossPoolForMap } from '../dist/race-roster.js';
import { RACE_MAPS } from '../dist/race-map.js';

const lobbyOps=new Set(['change_loadout','change_team','change_match','start_match','request_swap','answer_swap','cancel_swap']);
const validBoss=(mapId,bossId)=>RACE_MAPS.some(m=>m.id===mapId)&&getBossPoolForMap(mapId).some(b=>b.id===bossId);

function cleanLoadout(data) {
  return {
    species: RACE_PENGUINS.find(p => p.id === data?.species)?.id || 'gentoo',
    gear: RACE_GEARS.find(p => p.id === data?.gear)?.id || 'homing_shards',
    deck: validateDeck(Array.isArray(data?.deck) ? data.deck.slice(0,32).filter(id=>typeof id==='string') : RACE_DECK_PRESETS[0].cards),
  };
}
const clampAxis = x => Number.isFinite(x) ? Math.max(-1,Math.min(1,x)) : 0;
const idleInput = () => ({x:0, z:0, slide:false, fire:false, aimYaw:0});

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const TICK_MS = 50; // 20Hz authoritative tick

// --- Minimal Zero-Dependency RFC 6455 WebSocket Codec ---
function encodeWsFrame(payloadBuf, opcode = 0x1) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode; header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode; header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

function attachWsClient(socket, onMessage, onClose) {
  let buf = Buffer.alloc(0);
  let closed = false;

  const client = {
    send(obj) {
      if (closed || socket.destroyed) return;
      if (socket.writableLength > 524288) return socket.destroy();
      try {
        const data = Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj), 'utf8');
        socket.write(encodeWsFrame(data, 0x1));
      } catch {}
    },
    close() {
      if (closed) return;
      closed = true;
      try { socket.write(encodeWsFrame(Buffer.alloc(0), 0x8)); socket.end(); } catch {}
    },
  };

  socket.on('data', chunk => {
    if (closed) return;
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0], b1 = buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (!masked || len > 16384 || !(b0 & 0x80)) { client.close(); onClose(); return; }
      const maskLen = 4;
      if (buf.length < offset + maskLen + len) return;
      const payload = Buffer.alloc(len);
      if (masked) {
        const mask = buf.subarray(offset, offset + 4);
        const raw = buf.subarray(offset + 4, offset + 4 + len);
        for (let i = 0; i < len; i++) payload[i] = raw[i] ^ mask[i & 3];
      } else {
        buf.copy(payload, 0, offset, offset + len);
      }
      buf = buf.subarray(offset + maskLen + len);

      if (opcode === 0x8) {
        client.close();
        onClose();
        return;
      } else if (opcode === 0x9) {
        try { socket.write(encodeWsFrame(payload, 0xA)); } catch {}
      } else if (opcode === 0x1) {
        try { onMessage(JSON.parse(payload.toString('utf8'))); } catch {}
      }
    }
  });

  // Reverse proxies may forward a TCP FIN without a WebSocket close frame.
  // HTTP upgrades allow a half-open socket, so release its seat on end too.
  socket.on('end', () => {
    if (!closed) { closed=true; onClose(); }
    socket.end();
  });
  socket.on('close', () => { if (!closed) { closed = true; onClose(); } });
  socket.on('error', () => { if (!closed) { closed = true; onClose(); } });
  return client;
}

function genRoomCode(existing) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) code += alphabet[crypto.randomInt(alphabet.length)];
    if (!existing.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

// --- Authoritative Room Server Factory (exported for automated tests & direct CLI startup) ---
export function createRaceServer({ port = Number(process.env.PORT || 8787), host = '0.0.0.0' } = {}) {
  const clients = new Map();     // playerId -> session
  const tokens = new Map();      // resumeToken -> playerId
  const rooms = new Map();       // code -> room
  const queue = [];              // playerIds waiting in quick_match
  let startedAt = Date.now();
  let nextSeq = 1;

  function publicRoom(room) {
    return {
      code: room.code,
      hostId: room.hostId,
      mapId: room.mapId,
      bossId: room.bossId,
      status: room.status,
      waitingRoom: true,
      swaps: [...room.swaps].map(({from,to})=>({from,to})),
      players: room.slots.map(s => ({
        playerId: s.playerId,
        name: s.name,
        teamId: s.teamId,
        slotIndex: s.slotIndex,
        species: s.loadout.species,
        gear: s.loadout.gear,
        connected: s.connected,
        lastEdit: s.lastEdit || 0,
      })),
    };
  }

  function broadcastRoom(room, msg) {
    for (const sl of room.slots) {
      const ses = clients.get(sl.playerId);
      if (ses?.ws && sl.connected) ses.ws.send(msg);
    }
  }

  function updateLobby(room) {
    broadcastRoom(room,{type:'room_state',room:publicRoom(room)});
  }

  function clearSwaps(room,id) {
    for(const swap of room.swaps) {
      if(id && id!==swap.from && id!==swap.to) continue;
      clearTimeout(swap.timer);
      room.swaps.delete(swap);
    }
  }

  function handleLobby(ses,msg) {
    const fail = message=>ses.ws.send({type:'error',message});
    const room=rooms.get(ses.roomCode);
    const self=room?.slots.find(s=>s.playerId===ses.id);
    if(!self?.connected)return fail('请先加入房间');
    if(room.status!=='lobby')return fail('该房间对局已开始');
    const host=room.hostId===ses.id;
    const lastEdit=Number.isSafeInteger(msg.editId)&&msg.editId>0?msg.editId:0;
    switch(msg.type){
      case 'start_match':
        if(!host)return fail('仅房主可操作');
        return startRoomMatch(room);
      case 'change_match': {
        if(!host)return fail('仅房主可操作');
        const {mapId,bossId=null}=msg;
        if(mapId!=='random'&&!RACE_MAPS.some(m=>m.id===mapId))return fail('地图无效');
        if(bossId!==null&&!validBoss(mapId,bossId))return fail('首领与地图不匹配');
        room.mapId=mapId;
        room.bossId=bossId;
        self.lastEdit=lastEdit;
        break;
      }
      case 'change_loadout': {
        const {species,gear,deck=self.loadout.deck}=msg.loadout||{};
        if(!RACE_PENGUINS.some(p=>p.id===species)||!RACE_GEARS.some(g=>g.id===gear))
          return fail('角色或装备无效');
        if(!Array.isArray(deck)||deck.length!==DECK_SIZE||validateDeck(deck).some((v,i)=>v!==deck[i]))
          return fail('卡组无效');
        ses.loadout=self.loadout={species,gear,deck};
        self.lastEdit=lastEdit;
        break;
      }
      case 'change_team': {
        const {teamId}=msg;
        if(!['blue','red'].includes(teamId))return fail('队伍无效');
        if(teamId===self.teamId)break;
        const slotIndex=[0,1,2].find(i=>!room.slots.some(s=>s.teamId===teamId&&s.slotIndex===i));
        if(slotIndex===undefined)return fail('目标队伍已满');
        clearSwaps(room,ses.id);
        Object.assign(self,{teamId,slotIndex});
        break;
      }
      case 'request_swap': {
        const other=room.slots.find(s=>s.playerId===msg.playerId);
        if(!other||other.teamId===self.teamId)return fail('换位请求已失效');
        const pair=[ses.id,other.playerId];
        if([...room.swaps].some(r=>pair.includes(r.from)||pair.includes(r.to)))return fail('已有换位请求');
        const req={from:ses.id,to:other.playerId};
        room.swaps.add(req);
        req.timer=setTimeout(()=>{
          if(room.swaps.delete(req))updateLobby(room);
        },25000);
        req.timer.unref?.();
        break;
      }
      case 'answer_swap': {
        const req=[...room.swaps].find(r=>r.from===msg.playerId&&r.to===ses.id);
        const other=room.slots.find(s=>s.playerId===msg.playerId);
        if(!req||!other||typeof msg.accept!=='boolean')return fail('换位请求已失效');
        clearSwaps(room,ses.id);
        if(msg.accept){
          [self.teamId,other.teamId]=[other.teamId,self.teamId];
          [self.slotIndex,other.slotIndex]=[other.slotIndex,self.slotIndex];
        }
        break;
      }
      case 'cancel_swap':
        clearSwaps(room,ses.id);
        break;
      default:return;
    }
    updateLobby(room);
  }

  function removeFromQueue(playerId) {
    const idx = queue.indexOf(playerId);
    if (idx >= 0) queue.splice(idx, 1);
  }

  function leaveRoom(ses) {
    if (!ses.roomCode) return;
    const room = rooms.get(ses.roomCode);
    ses.roomCode = null;
    if (!room) return;
    if (room.status === 'lobby') {
      clearSwaps(room,ses.id);
      room.slots = room.slots.filter(s => s.playerId !== ses.id);
      if (!room.slots.length) {
        rooms.delete(room.code);
      } else {
        if (room.hostId === ses.id) room.hostId = room.slots[0].playerId;
        broadcastRoom(room, { type: 'room_state', room: publicRoom(room) });
      }
    } else if (room.status === 'playing') {
      const slot = room.slots.find(s => s.playerId === ses.id);
      if (slot) {
        slot.connected = false;
        slot.disconnectedAt = Date.now();
        // Temporarily flip back to AI control while waiting up to 15s for reconnect!
        const member = room.sim?.teams[slot.teamId]?.members[slot.slotIndex];
        if (member) member.isHuman = false;
        room.inputs.delete(ses.id);
        ses.roomCode = room.code;
      }
    }
  }

  function createRoomFor(ses, { mapId = 'random', bossId = null } = {}) {
    leaveRoom(ses);
    removeFromQueue(ses.id);
    const code = genRoomCode(rooms);
    const room = {
      code,
      hostId: ses.id,
      mapId: RACE_MAPS.some(m=>m.id===mapId) ? mapId : 'random',
      bossId: validBoss(mapId,bossId) ? bossId : null,
      status: 'lobby', // 'lobby' | 'playing' | 'ended'
      slots: [], swaps: new Set(),
      sim: null,
      inputs: new Map(), actions: [], history: [], tick: 0,
      timer: null,
    };
    rooms.set(code, room);
    joinRoomFor(ses, code);
    return room;
  }

  function joinRoomFor(ses, code) {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room) return ses.ws?.send({ type:'error', message:'房间不存在' });
    if (ses.roomCode===room.code) return ses.ws?.send({type:'room_state',room:publicRoom(room)});
    if (room.status !== 'lobby') return ses.ws?.send({ type: 'error', message: '该房间对局已开始' });
    if (room.slots.length >= 6) return ses.ws?.send({ type: 'error', message: '房间已满 (6/6)' });
    leaveRoom(ses);
    removeFromQueue(ses.id);
    const blueCount = room.slots.filter(s => s.teamId === 'blue').length;
    const redCount = room.slots.filter(s => s.teamId === 'red').length;
    const teamId = blueCount <= redCount ? 'blue' : 'red';
    const slotIndex = [0,1,2].find(i => !room.slots.some(s => s.teamId === teamId && s.slotIndex === i));
    room.slots.push({
      playerId: ses.id,
      name: ses.name,
      teamId,
      slotIndex,
      loadout: ses.loadout,
      connected: true,
      disconnectedAt: 0,
    });
    ses.roomCode = room.code;
    broadcastRoom(room, { type: 'room_state', room: publicRoom(room) });
  }

  function startRoomMatch(room) {
    if (!room || room.status !== 'lobby') return;
    clearSwaps(room);
    room.status = 'playing';
    const seed = crypto.randomInt(1, 0x7fffffff);
    const config = {
      mapId: room.mapId, bossId: room.bossId, seed, allyAiLevel: 'lv3', enemyAiLevel:'lv3',
      players: room.slots.map(sl=>({teamId:sl.teamId,slotIndex:sl.slotIndex,name:sl.name,...cleanLoadout(sl.loadout)})),
    };
    const sim = createRaceMatch(config);
    room.sim = sim;
    room.start = { type:'match_start', protocol:2, code:room.code, seed, config, mapId:sim.map.id,
      bossId:sim.bossDef.id, room:publicRoom(room) };
    broadcastRoom(room,room.start);

    // Serialize accepted controls, not device clocks. Two 25 ms substeps
    // per message keep collisions, cards and replays on the same 40 Hz clock.
    room.timer = setInterval(() => {
      const seats = {};
      for (const sl of room.slots) {
        if (!sl.connected) continue;
        const input=room.inputs.get(sl.playerId);
        seats[sl.teamId+'-'+sl.slotIndex] = input && Date.now()-input.at < 550 ? input.value : idleInput();
      }
      const frame = {tick: room.tick++, seats, actions: room.actions.splice(0)};
      const events=[];
      for (const phase of [0,1]) {
        advanceRoom(sim,frame,phase);
        events.push(...sim.events);
      }
      room.history.push(frame);
      if (room.history.length>320) room.history.shift();
      broadcastRoom(room,{type:'snapshot',frame,snapshot:serializeRaceSnapshot(sim),events});
      if (sim.status === 'won' || sim.status === 'lost') {
        clearInterval(room.timer);
        room.timer = null;
        room.status = 'ended';
        room.history.length=0; room.sim=null;
        setTimeout(() => rooms.delete(room.code), 30000).unref?.();
      }
      // Cleanup abandoned room if everyone disconnected > 15s
      const anyAlive = room.slots.some(s => s.connected || (Date.now() - s.disconnectedAt < 15000));
      if (!anyAlive) {
        clearInterval(room.timer);
        room.timer = null;
        rooms.delete(room.code);
      }
    }, TICK_MS);
    room.timer.unref?.();
  }

  function handleAction(ses, msg) {
    const room = rooms.get(ses.roomCode);
    if (!room || room.status !== 'playing' || !room.sim) return;
    const slot = room.slots.find(s => s.playerId === ses.id);
    if (!slot) return;
    const id = slot.teamId+'-'+slot.slotIndex;
    if (!slot.connected || room.actions.filter(a=>a[0]===id).length >= 6) return;
    if (msg.action === 'buy_card' && [0,1,2].includes(msg.slotIndex)) room.actions.push([id,'buy',Number(msg.slotIndex)]);
    else if (msg.action === 'cast_card' && [0,1,2].includes(msg.handIndex)) room.actions.push([id,'cast',Number(msg.handIndex)]);
    else if (['ult','gear','rescue'].includes(msg.action)) room.actions.push([id,msg.action]);
    else if (msg.action === 'tactic' && ['burst','curse','safe'].includes(msg.kind)) room.actions.push([id,'tactic',msg.kind]);
  }

  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({
        ok: true,
        service: 'penguin-3v3-race-server',
        uptimeSec: Math.round((Date.now() - startedAt) / 1000),
        clients: clients.size,
        rooms: rooms.size,
        queue: queue.length,
      }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Blue Planet 4.0 · 3v3 Polar Boss Race WebSocket Server. Connect via WebSocket or GET /health.\n');
  });

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    const origin = req.headers.origin;
    if (!key || clients.size >= 120 || (process.env.RENDER && origin &&
        origin !== 'https://koukou13661057977-sketch.github.io')) {
      socket.destroy(); return;
    }
    socket.setTimeout(16000, () => socket.destroy());
    socket.setNoDelay(true);
    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );

    let ses = {
      id: `P${nextSeq++}`,
      token: crypto.randomBytes(12).toString('hex'),
      name: `企鹅#${nextSeq}`,
      loadout: { species: 'gentoo', gear: 'homing_shards', deck: [...RACE_DECK_PRESETS[0].cards] },
      roomCode: null,
      ws: null,
    };
    clients.set(ses.id, ses);
    tokens.set(ses.token, ses.id);

    let windowStart = Date.now(), packets = 0, operations = 0;
    const socketClient = ses.ws = attachWsClient(socket, msg => {
      if (!msg || typeof msg !== 'object') return;
      if (Date.now()-windowStart >= 1000) { windowStart = Date.now(); packets = operations = 0; }
      if (++packets > 140 || (!['input','action','ping'].includes(msg.type) && ++operations > 12)) {
        socket.destroy(); return;
      }
      if (['quick_match','create_room'].includes(msg.type) && rooms.size + queue.length >= 32)
        return ses.ws.send({type:'error',message:'服务器已满'});
      if (msg.type==='leave_lobby') {
        if (rooms.get(ses.roomCode)?.status==='lobby') leaveRoom(ses);
        removeFromQueue(ses.id);
        return;
      }
      if(lobbyOps.has(msg.type))return handleLobby(ses,msg);
      if (rooms.get(ses.roomCode)?.status==='playing' &&
          !['ping','input','action'].includes(msg.type)) return;
      if (msg.type === 'ping') {
        ses.ws.send({ type: 'pong', t: msg.t });
      } else if (msg.type === 'hello') {
        // Reconnect support via resumeToken!
        if (msg.resumeToken && tokens.has(msg.resumeToken)) {
          const prevId = tokens.get(msg.resumeToken);
          const prevSes = clients.get(prevId);
          if (prevSes && prevSes.roomCode && rooms.has(prevSes.roomCode)) {
            const room = rooms.get(prevSes.roomCode);
            const slot = room.slots.find(s => s.playerId === prevId);
            if (slot && !slot.connected && Date.now()-slot.disconnectedAt<15000 && room.status==='playing') {
              clients.delete(ses.id); tokens.delete(ses.token);
              prevSes.ws = ses.ws;
              ses = prevSes;
              slot.connected = true;
              const m = room.sim?.teams[slot.teamId]?.members[slot.slotIndex];
              if (m) m.isHuman = true;
              ses.ws.send({ type: 'welcome', playerId: ses.id, resumeToken: ses.token, resumed: true });
              ses.ws.send({ type: 'room_state', room: publicRoom(room) });
              ses.ws.send({ type:'catch_up', code:room.code, frames:room.history });
              return;
            }
          }
        }
        if (msg.playerName) ses.name = String(msg.playerName).replace(/[<>\u0000-\u001f\u202a-\u202e]/g,'').slice(0, 18);
        if (msg.loadout) ses.loadout = cleanLoadout(msg.loadout);
        ses.ws.send({ type: 'welcome', playerId: ses.id, resumeToken: ses.token, resumed: false });
      } else if (msg.type === 'create_room') {
        if (msg.loadout) ses.loadout = cleanLoadout(msg.loadout);
        createRoomFor(ses, { mapId: msg.mapId || 'random', bossId: msg.bossId || null });
      } else if (msg.type === 'join_room') {
        if (msg.loadout) ses.loadout = cleanLoadout(msg.loadout);
        joinRoomFor(ses, msg.code);
      } else if (msg.type === 'quick_match') {
        if (msg.loadout) ses.loadout = cleanLoadout(msg.loadout);
        leaveRoom(ses);
        removeFromQueue(ses.id);
        const wait = {id:ses.id, map:msg.mapId};
        queue.push(ses.id);
        ses.queueRequest = wait;
        // Give players a short window to arrive together, then fill with AI.
        const match = () => {
          if (ses.queueRequest !== wait || !queue.includes(ses.id) || !ses.ws) return;
          const room=createRoomFor(ses,{mapId:wait.map || 'random'});
          while(queue.length && room.slots.length<6){
            const other=clients.get(queue.shift());
            if(other?.ws && other.id!==ses.id) joinRoomFor(other,room.code);
          }
          startRoomMatch(room);
        };
        if (queue.length>=6) match();
        else setTimeout(match,3500).unref?.();
      } else if (msg.type === 'input') {
        const room = rooms.get(ses.roomCode);
        if (room && room.status === 'playing' && room.slots.some(s=>s.playerId===ses.id && s.connected)) {
          room.inputs.set(ses.id,{at:Date.now(), value:{
            x:clampAxis(msg.x), z:clampAxis(msg.z), slide:!!msg.slide, fire:!!msg.fire, aimYaw:clampAxis(msg.aimYaw)
          }});
        }
      } else if (msg.type === 'action') {
        handleAction(ses, msg);
      }
    }, () => {
      if (ses.ws !== socketClient) return;
      removeFromQueue(ses.id);
      leaveRoom(ses);
      ses.ws = null;
      const expire=()=>{if(!ses.ws){clients.delete(ses.id);tokens.delete(ses.token);}};
      if(ses.roomCode) setTimeout(expire,15100).unref?.();
      else expire();
    });
  });

  return {
    server,
    start() {
      return new Promise(resolve => {
        server.listen(port, host, () => {
          const addr = server.address();
          resolve({ port: addr.port, host });
        });
      });
    },
    stop() {
      for (const room of rooms.values()) { clearSwaps(room); if (room.timer) clearInterval(room.timer); }
      rooms.clear();queue.length=0;tokens.clear();
      for (const ses of clients.values()) ses.ws?.close();
      clients.clear();
      return new Promise(resolve => server.close(() => resolve()));
    },
  };
}

// Run directly when executed via `node server/race-server.mjs`
const isDirect = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isDirect) {
  const srv = createRaceServer();
  srv.start().then(({ port, host }) => {
    console.log(`[3v3 Race Server] Listening on ws://${host}:${port} (GET /health ready)`);
  });
}
