// Online 3v3 Polar Boss Race WebSocket Client Adapter (Authoritative Server Protocol v2)
// Works cleanly in both browser (native WebSocket) and offline standalone builds (zero auto-connect, graceful error handling).

export function createRaceNetClient({ onStatus, onRoom, onMatchStart, onSnapshot, onError } = {}) {
  let ws = null;
  let state = 'idle'; // 'idle' | 'connecting' | 'lobby' | 'playing' | 'error'
  let serverUrl = '';
  let playerId = null;
  let resumeToken = null;
  let roomCode = null;
  let rttMs = 0;
  let pingTimer = null;
  let reconnectTimer = null;
  let lastInputAt = -Infinity, connectTimer = null, rejectPending = null, resumeUntil = 0;

  function setState(next, detail = '') {
    state = next;
    onStatus?.({ state, detail, roomCode, rttMs, playerId });
  }

  function send(msg) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify(msg)); return true; } catch { return false; }
  }

  function cleanupSocket() {
    if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
    if (rejectPending) { rejectPending(new Error('Connection closed')); rejectPending = null; }
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    if (ws) {
      try { ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null; ws.close(); } catch {}
      ws = null;
    }
  }

  function connect(url, { playerName = '企鹅选手', loadout = null, resuming = false } = {}) {
    return new Promise((resolve, reject) => {
      const WS = globalThis.WebSocket;
      if (!WS) {
        const err = new Error('WebSocket is unavailable in this environment');
        setState('error', err.message);
        onError?.(err.message);
        reject(err);
        return;
      }
      cleanupSocket();
      if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (!resuming) { rttMs=0;resumeUntil=0;resumeToken=null;roomCode=null;playerId=null; }
      serverUrl = String(url || '').trim();
      if (!/^wss?:\/\//i.test(serverUrl)) {
        const err = new Error('服务器地址需以 ws:// 或 wss:// 开头');
        setState('error', err.message);
        onError?.(err.message);
        reject(err);
        return;
      }
      setState('connecting', serverUrl);
      let settled = false;
      try {
        ws = new WS(serverUrl);
      } catch (e) {
        if(resuming)disconnect();else setState('error', e.message);
        reject(e);
        return;
      }
      rejectPending = reject;
      const timeout = connectTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          rejectPending=null;
          cleanupSocket();
          if (resuming) { disconnect(); onError?.('重连超时'); }
          else setState('error', '连接超时，请确认房间服已启动');
          reject(new Error('Connection timeout'));
        }
      }, resuming ? 6000 : 12000);

      ws.onopen = () => {
        clearTimeout(timeout);rejectPending=null;
        if (!settled) { settled = true; resolve(true); }
        send({ type: 'hello', playerName, loadout, resumeToken });
        setState('lobby', '已连接房间服');
        send({ type:'ping', t:Date.now() });
        pingTimer = setInterval(() => send({ type: 'ping', t: Date.now() }), 3000);
      };

      ws.onmessage = ev => {
        let msg;
        try { msg = JSON.parse(String(ev.data)); } catch { return; }
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'welcome') {
          if (resuming && !msg.resumed) { disconnect();onError?.('房间已结束');return; }
          resumeUntil=0;
          playerId = msg.playerId;
          resumeToken = msg.resumeToken;
          setState('lobby', `已连接 (${playerId})`);
        } else if (msg.type === 'pong') {
          rttMs = Math.max(1, Date.now() - Number(msg.t || Date.now()));
          onStatus?.({ state, detail: `RTT ${rttMs}ms`, roomCode, rttMs, playerId });
        } else if (msg.type === 'room_state') {
          roomCode = msg.room?.code || roomCode;
          setState(msg.room?.status === 'playing' ? 'playing' : 'lobby', `房间 ${roomCode}`);
          onRoom?.(msg.room);
        } else if (msg.type === 'match_start') {
          setState('playing', '对局开始');
          onMatchStart?.(msg);
        } else if (msg.type === 'catch_up' && Array.isArray(msg.frames)) {
          for(const frame of msg.frames) onSnapshot?.({frame,catchUp:true});
        } else if (msg.type === 'snapshot') {
          onSnapshot?.(msg);
        } else if (msg.type === 'error') {
          onError?.(msg.message || 'Server error');
        }
      };

      ws.onerror = () => {
        if (!settled) {
          clearTimeout(timeout);rejectPending=null;
          settled = true;
          setState('error', '无法连接到房间服');
          reject(new Error('WebSocket error'));
        }
      };

      ws.onclose = () => {
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
        if (!settled) { settled=true;clearTimeout(timeout);rejectPending=null;reject(new Error('Connection closed')); }
        if ((state === 'playing' || resuming) && resumeToken && serverUrl && (!resumeUntil || Date.now() < resumeUntil)) {
          if (!resumeUntil) resumeUntil=Date.now()+13800;
          setState('connecting', '断线重连中…');
          reconnectTimer = setTimeout(() => connect(serverUrl, { playerName, loadout, resuming:true }).catch(() => {}), 1200);
        } else if (state !== 'idle') {
          setState('idle', '已断开连接');
        }
      };
    });
  }

  function createRoom(loadout, mapId = 'random') {
    return send({ type: 'create_room', loadout, mapId });
  }

  function joinRoom(code, loadout) {
    return send({ type: 'join_room', code: String(code || '').trim().toUpperCase(), loadout });
  }

  function quickMatch(loadout, mapId = 'random') {
    return send({ type: 'quick_match', loadout, mapId });
  }

  function startMatch() {
    return send({ type: 'start_match' });
  }

  function sendInput(input, force=false) {
    const now = performance?.now ? performance.now() : Date.now();
    if (!force && now - lastInputAt < 42) return false; // 20Hz throttle
    lastInputAt = now;
    return send({
      type: 'input',
      x: +(input.x || 0).toFixed(2),
      z: +(input.z || 0).toFixed(2),
      slide: !!input.slide,
      fire: !!input.fire,
      aimYaw: +(input.aimYaw || 0).toFixed(2),
    });
  }

  function sendAction(action, payload = {}) {
    return send({ type: 'action', action, ...payload });
  }

  function disconnect() {
    if(state==='lobby') send({type:'leave_lobby'});
    resumeToken = null;resumeUntil = 0;playerId = null;
    roomCode = null;
    if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
    cleanupSocket();
    setState('idle', '');
  }

  return {
    connect,
    createRoom,
    joinRoom,
    quickMatch,
    changeTeam:teamId=>send({type:'change_team',teamId}),
    requestSwap:playerId=>send({type:'request_swap',playerId}),
    answerSwap:(playerId,accept)=>send({type:'answer_swap',playerId,accept}),
    cancelSwap:()=>send({type:'cancel_swap'}),
    changeLoadout:(loadout,editId)=>send({type:'change_loadout',loadout,editId}),
    changeMatch:(mapId,bossId,editId)=>send({type:'change_match',mapId,bossId,editId}),
    startMatch,
    sendInput,
    sendAction,
    disconnect,
    getState: () => ({ state, roomCode, rttMs, playerId, serverUrl }),
  };
}
