// 3v3 Polar Boss Race Fullscreen High-Readability UI Controller:
// - Fullscreen 100vw x 100dvh Ready Room with high-contrast large typography
// - Independent 5-Tier Ally AI & Rival AI Difficulty Selectors (Lv.1 Novice .. Lv.5 Ace)
// - Multi-Account Local Profile System (custom named decks, stats, PIN lock, export/import backup)
// - Per-Account IndexedDB Replay Library + Cinema 6-Perspective Global Replay Player Controls
// - 8-Map Selector, Offline AI vs Online WebSocket Room Mode, Complete Trilingual i18n & 18 Eco-Facts

import { RACE_PENGUINS, PENGUIN_BY_ID, RACE_GEARS, RACE_BOSSES, getBossPoolForMap } from './race-roster.js?v=4.0.0-release';
import { CARD_CATEGORIES, RACE_CARDS, CARD_BY_ID, RACE_DECK_PRESETS, DECK_SIZE, cardCostFor } from './race-cards.js?v=4.0.0-release2';
import { getCardArtSVG, getSkillArtSVG, getBossPortraitSVG, getPenguinAvatarSVG } from './race-art.js?v=4.0.0-release';
import { RACE_MAPS, BOSS_ARENA_START } from './race-map.js?v=4.0.0-release';
import { getRaceLocale, getEcoFact, RACE_ECO_FACTS, replayMarkerLabel } from './race-i18n.js?v=4.0.0-release2';
import { createWaitingRoom } from './race-wait.js?v=4.0.0-room';
import qrcode from './qrcode.js';
import { createRaceNetClient } from './race-net.js?v=4.0.0-room2';
import { createRaceAccountStore } from './race-store.js?v=4.0.0-release2';
import { validateReplayData } from './race-replay.js?v=4.0.0-release2';
import { getTutorialCopy } from './race-tutorial.js?v=4.0.0-release';
import { createLobbyShowcase } from './race-showcase.js?v=4.0.0-release';
import {
  AI_TIERS, raceMaxWarmth, buyShopCard, castHandCard, triggerUlt, triggerGear, triggerRescue, sendTacticSignal, computeRaceMVP,
} from './race-sim.js?v=4.0.0-release2';

const safeText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtClock = s => `${Math.floor(s / 60).toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`;

function triggerJsonDownload(filename, dataObj) {
  try {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {}
}

function pickJsonFile() {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return resolve(null);
      try { resolve(JSON.parse(await f.text())); } catch { resolve(null); }
    };
    inp.click();
  });
}

export function createRaceUI({
  getLang, getSettings, onChangeQuality, onChangeAudio, onTogglePause, onRestartMatch,
  onRoomFrame, onRoomLost, onPreviewSpecies, onStartMatch, onStartTutorial, onSkipTutorial, onStartReplay, onExitToMenu, onPlayAgain, onPlayerAction,
} = {}) {
  const curLang = () => (typeof getLang === 'function' ? getLang() : (document.documentElement?.lang || 'zh-Hans'));
  const curSettings = () => (typeof getSettings === 'function' ? getSettings() : { quality: 'medium', sound: true, volume: 0.7 });
  const store = createRaceAccountStore();

  function syncLoadoutFromAccount() {
    const acc = store.getActiveAccount();
    return {
      species: acc.loadout.species || 'gentoo',
      gear: acc.loadout.gear || 'homing_shards',
      deck: [...(acc.loadout.deck || RACE_DECK_PRESETS[0].cards)],
      presetId: acc.loadout.presetId || RACE_DECK_PRESETS[0].id,
      mapId: acc.loadout.mapId || 'blacktide_rift',
      allyAiLevel: acc.loadout.allyAiLevel || 'lv3',
      enemyAiLevel: acc.loadout.enemyAiLevel || 'lv2',
      mode: 'offline',
      cardFilter: 'all',
    };
  }

  let loadout = syncLoadoutFromAccount();
  let ecoIndex = Math.floor(Math.random() * RACE_ECO_FACTS.length);
  let netStatusText = '';
  let netRoom = null;
  const securePage = location.protocol === 'https:';
  const cloud = 'wss://blue-planet-3v3.onrender.com';
  let serverUrlVal = securePage ? cloud : 'ws://localhost:8787';
  let attempt = null, pending = '', latency = '';
  let inRoomMatch=false, matching=false;
  const words = (cn,hk,en)=>curLang()==='en'?en:curLang()==='zh-Hant'?hk:cn;
  const names = new Map([
      ['极地先锋',['極地先鋒','Scout']],['冰湾领航·阿蓝',['阿藍','Skipper']],
      ['寒潮猎手·雪刃',['雪刃','Frost']],['红潮先锋·炽羽',['熾羽','Ember']],
      ['极夜破盾·霜牙',['霜牙','Fang']],['深海策士·暗流',['暗流','Eddy']],
  ]);
  const displayName = name => {
    const alias=names.get(name);
    return alias?words(name,...alias):name;
  };
  function teamLabel(team,view) {
    if(team==='blue')return view==='blue'?words('蓝队（我方）','藍隊（我方）','Blue (Allies)'):words('蓝队（对手）','藍隊（對手）','Blue (Rivals)');
    return view==='red'?words('红队（我方）','紅隊（我方）','Red (Allies)'):words('红队（对手）','紅隊（對手）','Red (Rivals)');
  }
  // Use the logged event type and parameters. Each client translates it independently.
  function feedLabel(f,sim,t){
    const {event,actor,value,teamId}=f;
    const name=displayName(actor);
    const side=teamId==='red'?words('红队','紅隊','Red'):words('蓝队','藍隊','Blue');
    const boss=locBoss(sim.bossDef,t).short;
    const item=CARD_BY_ID[value];
    const card=item?locCard(item,t).name:'';
    switch(event){
      case 'start': return '🏁 '+boss;
      case 'lesson': return words('跟着提示试一试','跟著提示試試看','Follow the highlighted controls');
      case 'tactic': return '📢 '+side+' · '+({burst:t.orderBurst,curse:t.orderCurse,safe:t.orderSafe})[value];
      case 'drop': return name+words(' 抢到空投',' 搶到空投',' got the supply drop')+' +'+value+t.coinUnit;
      case 'clean':return name+words(' 清理油污',' 清理油污',' cleared oil')+' ×'+value;
      case 'krill':return '🦐 '+name+' +'+value+t.coinUnit;
      case 'clone':return name+words(' 复制 ',' 複製 ',' copied ')+card;
      case 'counter':return '🛡 '+side+words(' 挡下 ',' 擋下 ',' blocked ')+card;
      case 'passive':case 'cast':case 'curse':return name+' · '+card;
      case 'ult':return '★ '+name+' · '+(PENGUIN_BY_ID[value]?locPenguin(PENGUIN_BY_ID[value],t).uName:t.ultTag);
      case 'rescue':return name+words(' 救起同伴',' 救起同伴',' rescued a teammate')+' +'+value+t.coinUnit;
      case 'weak':case 'break':return side+' · '+words('护盾击破','護盾擊破','Shield down');
      case 'purify':return '🏆 '+side+' · '+boss;
      case 'phase':return side+' · '+boss+' · '+words('阶段 ','階段 ','Phase ')+value;
      case 'revive':return '✚ '+name+words(' 恢复体温',' 恢復體溫',' warmed up');
      case 'out':return name+words(' 失温退场',' 失溫退場',' is out');
      case 'arena':return name+words(' 进入决战',' 進入決戰',' reached the boss');
      case 'checkpoint':return '⚑ '+name+' +'+value+t.coinUnit;
      default:return f.text;
    }
  }
  function rewardLabel(value){
    if(!/[\u3400-\u9fff]/.test(value)||!['en','zh-Hant'].includes(curLang()))return value;
    if(value==='破防！')return words(value,'破防！','Shield down!');
    if(value.includes('复活'))return words(value,'恢復體溫','Revived');
    if(value.includes('飞跃'))return words(value,'飛躍！','Jump!');
    if(value.includes('驰援'))return words(value,'加速追趕','Catch up!');
    const coins=value.match(/\+(\d+)\s*币/);
    if(coins)return '+'+coins[1]+words('币','幣','c')+(/卡/.test(value)?words(' +卡',' +卡',' +card'):'')+(value.includes('8%')?' +8%':'');
    return value.match(/-\d+/)?.[0] || '✦';
  }
  function leaveRoom(){
    matching=false;attempt?.abort(); attempt=null; pending=''; latency='';
    invite.close();
    waiting.reset();
    inRoomMatch=false;netRoom=null;
    netClient.disconnect();netStatusText='';
  }
  let roomCodeVal = '';
  let lastFinishedReplay = null;
  let replayCountCache = 0;

  function persistLoadout() {
    store.updateLoadout({
      species: loadout.species,
      gear: loadout.gear,
      deck: loadout.deck,
      presetId: loadout.presetId,
      mapId: loadout.mapId,
      allyAiLevel: loadout.allyAiLevel,
      enemyAiLevel: loadout.enemyAiLevel,
    });
  }

  const netClient = createRaceNetClient({
    onStatus: st => {
      if(st.state==='idle'||st.state==='error'){
        netRoom=null; pending=''; invite.close();
      }
      latency=st.rttMs>0 ? ' · '+st.rttMs+' ms':'';
      if(st.state==='idle'&&inRoomMatch){inRoomMatch=false;onRoomLost?.();}
      const labels={
        connecting:words('正在连接…','正在連線…','Connecting…'),
        lobby:words('已连接','已連線','Connected'),
        error:words('连接失败，请检查地址','連線失敗，請檢查位址','Check the server URL.'),
        idle:st.detail?words('连接已关闭','連線已關閉','Disconnected'):''
      };
      if(!st.detail?.startsWith('RTT '))netStatusText=labels[st.state]||'';
      if(lobby.open) updateOnlineStatusDom();
      if(inRoomMatch){
        const el=hud.querySelector('#race-link-state');
        const lost=st.state==='connecting'||st.state==='error';
        el.hidden=false;
        el.classList.toggle('net-ok',!lost);
        if(!lost){el.textContent=latency.slice(3)||'…';return;}
        el.textContent=words('重新连接中…','重新連線中…','Reconnecting…');
      }
    },
    onRoom: room => { if(matching&&room.status==='lobby')return; pending=''; netRoom = room; if (lobby.open) updateOnlineStatusDom(); },
    onSnapshot: msg=>{if(inRoomMatch)onRoomFrame?.(msg);},
    onMatchStart: msg => {
      if(!lobby.open||loadout.mode!=='online')return;
      const seat=msg.room?.players?.find(p=>p.playerId===netClient.getState().playerId);
      if(msg.protocol!==2||!seat||!['blue','red'].includes(seat.teamId)||![0,1,2].includes(seat.slotIndex)||!Array.isArray(msg.config?.players)){
        leaveRoom();netStatusText=words('请使用 4.0 版房间服','請使用 4.0 版房間伺服器','Use the 4.0 room server');updateOnlineStatusDom();return;
      }
      invite.close(); waiting.reset(); matching=false;inRoomMatch=true;
      lobby.close();
      onStartMatch?.({seed:msg.seed,mapId:msg.config.mapId,bossId:msg.config.bossId,
        players:msg.config.players, allyAiLevel:'lv3',enemyAiLevel:'lv3', onlineRoom:msg.code,
        seat:{teamId:seat.teamId,slotIndex:seat.slotIndex}});
    },
    onError: err => {
      pending='';
      const messages={
        '目标队伍已满':words('对方已满，可申请换位','對方已滿，可申請換位','Team full. Request a swap.'),
        '仅房主可操作':words('只有房主能修改','只有房主能修改','Host only'),
        '换位请求已失效':words('换位请求已失效','換位請求已失效','Swap request expired'),
        '已有换位请求':words('还有换位请求待确认','還有換位請求待確認','Swap already pending'),
        '首领与地图不匹配':words('请重新选择 Boss','請重新選擇 Boss','Choose a different Boss'),
        '服务器已满':words('房间已满，请稍后再试','房間已滿，請稍後再試','Server busy. Try again soon.'),
        '房间不存在':words('找不到房间','找不到房間','Room not found'),
        '该房间对局已开始':words('比赛已开始','比賽已開始','Match in progress'),
        '房间已满 (6/6)':words('房间已满','房間已滿','Room full')
      };
      if(netRoom?.waitingRoom){
        waiting.error(Object.hasOwn(messages,err)?messages[err]:words('调整失败，请重试','調整失敗，請重試','Change failed. Try again.'));
        return;
      }
      netStatusText=Object.hasOwn(messages,err)?messages[err]:words('请检查房间地址和房间码','請檢查房間位址和房間碼','Check the server URL and room code.');
      if(lobby.open)updateOnlineStatusDom();
    },
  });

  function locPenguin(h, t) {
    const ov = t.penguins?.[h.id];
    return ov ? {
      name: ov.name, role: ov.role, badge: ov.badge,
      pName: ov.pName, pDesc: ov.pDesc, uName: ov.uName, uDesc: ov.uDesc,
    } : {
      name: h.name, role: h.role, badge: h.badge,
      pName: h.passive.name, pDesc: h.passive.desc, uName: h.ult.name, uDesc: h.ult.desc,
    };
  }
  function locGear(g, t) {
    const ov = t.gears?.[g.id];
    return ov ? { name: ov.name, tag: ov.tag, desc: ov.desc } : { name: g.name, tag: g.tag, desc: g.desc };
  }
  function locCard(c, t) {
    const ov = t.cards?.[c.id];
    return ov ? { name: ov.name, short: ov.short, desc: ov.desc } : { name: c.name, short: c.short, desc: c.desc };
  }
  function locBoss(bossDef, t) {
    return t.bosses?.[bossDef.id] || { name: bossDef.name, short: bossDef.name.split(' ')[0], kind: bossDef.kindLabel };
  }

  // --- 1. Fullscreen High-Readability Lobby Dialog DOM ---
  const lobby = document.createElement('dialog');
  lobby.id = 'race-lobby-dialog';
  lobby.className = 'race-dialog race-lobby-full';
  lobby.innerHTML = `
    <div class="rl-shell">
      <header class="rl-header">
        <div class="rl-title-block">
          <div class="eyebrow" id="rl-eyebrow"></div>
          <h2 id="rl-title"></h2>
        </div>
        <div class="rl-top-controls">
          <button type="button" class="rl-pill-btn guide" id="rl-tutorial-btn"></button>
          <button type="button" class="rl-pill-btn account" id="rl-account-btn"></button>
          <button type="button" class="rl-pill-btn replays" id="rl-replays-btn"></button>
          <div class="rl-mode-switch" id="rl-mode-switch">
            <button type="button" data-rmode="offline" id="rl-btn-offline"></button>
            <button type="button" data-rmode="online" id="rl-btn-online"></button>
          </div>
          <div class="boss-pool-strip" id="rl-boss-strip"></div>
          <button type="button" class="close rl-close-btn" id="race-lobby-close" aria-label="Close">×</button>
        </div>
      </header>

      <nav class="rl-tabs">
        <button type="button" data-pane="map"></button>
        <button type="button" data-pane="hero"></button>
        <button type="button" data-pane="model"></button>
        <button type="button" data-pane="deck"></button>
      </nav>
      <div class="rl-subbar">
        <div class="rl-subrow">
          <div class="rl-map-picker" id="rl-map-picker"></div>
          <div class="rl-ai-picker" id="rl-ai-picker">
            <label class="rl-ai-box ally">
              <span id="rl-ally-ai-lbl">🤝 我方 AI 队友</span>
              <select id="rl-ally-ai-select"></select>
            </label>
            <label class="rl-ai-box enemy">
              <span id="rl-enemy-ai-lbl">⚔️ 敌方 AI 对手</span>
              <select id="rl-enemy-ai-select"></select>
            </label>
          </div>
        </div>
        <div class="rl-online-bar hidden" id="rl-online-bar">
          <input type="text" id="rl-server-url" autocomplete="off" inputmode="url" spellcheck="false">
          <button type="button" id="rl-net-create" class="rl-net-btn"></button>
          <input type="text" id="rl-room-code" maxlength="6" spellcheck="false">
          <button type="button" id="rl-net-join" class="rl-net-btn"></button>
          <button type="button" id="rl-net-quick" class="rl-net-btn accent"></button>
          <button type="button" id="rl-share" class="rl-net-btn accent" hidden></button>
          <button type="button" id="rl-leave" class="rl-net-btn" hidden></button>
          <span role="status" id="rl-net-status"  class="rl-net-status"></span>
        </div>
      </div>

      <div class="rl-main-grid">
        <section class="race-panel rl-left-pane">
          <h3 id="rl-sec1"></h3>
          <div id="race-hero-grid" class="race-hero-grid"></div>

          <h3 id="rl-sec2" class="rl-subhead"></h3>
          <div id="race-gear-grid" class="race-gear-grid"></div>
        </section>

        <section class="race-panel rl-showcase-pane">
          <div class="rl-stage-wrap">
            <canvas id="rl-showcase-canvas" class="rl-showcase-canvas"></canvas>
            <div id="rl-showcase-fallback" class="rl-showcase-fallback hidden"></div>
            <span class="rl-drag-hint" id="rl-drag-hint">🖱 拖拽 360° 旋转展示</span>
            <div class="rl-stage-caption" id="rl-stage-caption"></div>
          </div>
          <div id="race-hero-detail" class="race-detail-card"></div>
          <div class="rl-quality-bar">
            <span id="rl-q-lbl">⚡ 画质</span>
            <div class="rl-q-pills" id="rl-q-pills">
              <button type="button" data-rq="low">低·极速</button>
              <button type="button" data-rq="medium">中·均衡</button>
              <button type="button" data-rq="high">高·电影</button>
              <button type="button" data-rq="ultra" class="rl-q-ultra">极致·Ultra</button>
            </div>
          </div>
        </section>

        <section class="race-panel rl-right-pane">
          <div class="rl-deck-head">
            <h3 id="rl-sec3"></h3>
            <div class="rl-deck-actions">
              <div id="race-preset-row" class="race-preset-row"></div>
              <button type="button" id="rl-save-deck-btn" class="rl-save-deck-btn">💾 存为我的卡组</button>
            </div>
          </div>
          <div class="rl-deck-toolbar">
            <div id="rl-cat-filters" class="rl-cat-filters"></div>
            <div id="rl-selected-tray" class="rl-selected-tray"></div>
          </div>
          <div id="race-card-grid" class="race-card-grid"></div>
        </section>
      </div>

      <footer class="rl-footer">
        <div class="rl-foot-left">
          <button type="button" class="rl-eco-banner" id="rl-eco-banner" title="点击换一条海洋环保科普"></button>
          <div class="race-controls-tip" id="rl-controls-tip"></div>
        </div>
        <button type="button" id="race-launch-btn" class="primary race-launch-btn"></button>
      </footer>
    </div>
  `;
  document.body.appendChild(lobby);

  // --- 1b. Account Manager Modal ---
  const accountDialog = document.createElement('dialog');
  accountDialog.id = 'race-account-dialog';
  accountDialog.className = 'race-dialog race-submodal';
  accountDialog.innerHTML = `
    <div class="submodal-head">
      <div><div class="eyebrow">LOCAL MULTI-ACCOUNT PROFILE</div><h2 id="acc-title">极地通行证 · 分账号卡组与回放档案</h2></div>
      <button type="button" class="rl-close-btn" id="acc-close">×</button>
    </div>
    <div id="acc-list" class="acc-list"></div>
    <div class="acc-create-box">
      <h4>➕ 创建新本地账号</h4>
      <div class="acc-form">
        <input type="text" id="acc-new-name" maxlength="14" placeholder="输入账号昵称（如：阿蓝大号）">
        <select id="acc-new-avatar">${RACE_PENGUINS.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select>
        <input type="password" id="acc-new-pin" maxlength="4" placeholder="可选4位PIN">
        <button type="button" id="acc-create-btn" class="rl-net-btn accent">创建并切换</button>
      </div>
    </div>
    <div class="acc-backup-row">
      <button type="button" id="acc-export-btn" class="rl-net-btn">📦 导出当前账号备份 (.json)</button>
      <button type="button" id="acc-import-btn" class="rl-net-btn">📂 导入账号备份 (.json)</button>
      <span id="acc-msg" class="acc-msg"></span>
    </div>
  `;
  document.body.appendChild(accountDialog);

  // --- 1c. Per-Account Replay Library Modal ---
  const replayDialog = document.createElement('dialog');
  replayDialog.id = 'race-replays-dialog';
  replayDialog.className = 'race-dialog race-submodal';
  replayDialog.innerHTML = `
    <div class="submodal-head">
      <div><div class="eyebrow">6-PERSPECTIVE GLOBAL REPLAY ARCHIVE</div><h2 id="rep-lib-title">个人回放库（IndexedDB 独立存储）</h2></div>
      <button type="button" class="rl-close-btn" id="rep-lib-close">×</button>
    </div>
    <div class="rep-lib-bar">
      <span id="rep-lib-sub">每账号最多自动保留最近 40 场完整 6 视角对局录像</span>
      <button type="button" id="rep-import-btn" class="rl-net-btn accent">📂 导入外部回放 (.json) 观看</button>
    </div>
    <div id="rep-lib-list" class="rep-lib-list"></div>
  `;
  document.body.appendChild(replayDialog);

  // --- 1d. Post-Training 30s Clear Celebration Dialog (Compact, Zero Text Walls!) ---
  const tutClearDialog = document.createElement('dialog');
  tutClearDialog.id = 'race-tut-clear-dialog';
  tutClearDialog.className = 'race-dialog race-tut-clear-modal';
  tutClearDialog.innerHTML = `
    <div class="rtc-clear-badge">🎮 30S LIVE TRAINING CLEAR</div>
    <h2 id="rtcc-title">🎉 30 秒极地特训通关！</h2>
    <p id="rtcc-sub"></p>
    <div id="rtcc-time" class="rtcc-time"></div>
    <div class="rtcc-actions">
      <button type="button" id="rtcc-launch-btn" class="primary rp-btn-main"></button>
      <button type="button" id="rtcc-lobby-btn" class="rl-net-btn"></button>
    </div>
  `;
  document.body.appendChild(tutClearDialog);

  // --- 1e. In-Match 3v3 Pause & Live Settings Modal (prevents accidental ESC quit!) ---
  const pauseDialog = document.createElement('dialog');
  pauseDialog.id = 'race-pause-dialog';
  pauseDialog.className = 'race-dialog race-pause-modal';
  pauseDialog.innerHTML = `
    <div class="submodal-head">
      <div><div class="eyebrow">3V3 MATCH PAUSED</div><h2 id="rp-title">⏸ 竞赛已暂停</h2></div>
      <button type="button" class="rl-close-btn" id="rp-close">×</button>
    </div>
    <div class="rp-settings">
      <div class="rp-row">
        <span id="rp-q-lbl">画质与流畅度（热切换）</span>
        <div class="rl-q-pills" id="rp-q-pills">
          <button type="button" data-rq="low">⚡ 极速</button>
          <button type="button" data-rq="medium">✨ 均衡</button>
          <button type="button" data-rq="high">🎬 电影</button>
          <button type="button" data-rq="ultra" class="rl-q-ultra">💎 极致</button>
        </div>
      </div>
      <div class="rp-row">
        <label class="rp-chk"><input type="checkbox" id="rp-sound-chk" checked><span id="rp-sound-lbl">开启战斗音效与交响配乐</span></label>
        <input type="range" id="rp-vol-range" min="0" max="100" value="70">
      </div>
      <div class="rp-row">
        <label class="rp-chk"><input type="checkbox" id="rp-touch-chk"><span id="rp-touch-lbl">📱 强制显示手机端虚拟摇杆与触屏按键</span></label>
      </div>
    </div>
    <div class="rp-actions">
      <button type="button" id="rp-resume-btn" class="primary rp-btn-main">▶ 继续战斗 (ESC)</button>
      <button type="button" id="rp-restart-btn" class="rl-net-btn">🔄 重新开局</button>
      <button type="button" id="rp-quit-btn" class="rl-net-btn rp-danger">🏠 放弃并返回大厅</button>
    </div>
  `;
  document.body.appendChild(pauseDialog);

  // --- 2. Live In-Match 3v3 HUD + 6-Perspective Global Replay Controls DOM ---
  const hud = document.createElement('section');
  hud.id = 'race-hud';
  hud.className = 'race-hud hidden';
  hud.innerHTML = `
    <div id="race-countdown" class="race-countdown hidden">3</div>
    <div class="race-crosshair" id="race-crosshair" aria-hidden="true"></div>
    <div id="race-floats" class="race-floats"></div>

    <div class="race-top-bar">
      <div class="race-team-pill blue">
        <span class="team-tag" id="hud-blue-tag">蓝队（我方）</span>
        <b id="race-blue-status">0m / 1800m</b>
        <div id="race-blue-debuffs" class="race-debuffs"></div>
      </div>
      <div class="race-center-board">
        <div class="race-clock-row">
          <span id="race-segment-name">破晓冰川 · 蓝冰秘洞</span>
          <b id="race-clock">00:00</b>
          <span id="race-boss-badge">随机 Boss</span>
        </div>
        <div id="race-progress-bar" class="race-progress-bar">
          <div class="race-collapse-fill" id="race-collapse-fill"></div>
          <div id="race-pins"></div>
        </div>
        <div id="race-boss-bars" class="race-boss-bars hidden">
          <div class="boss-bars-wrap">
            <div id="race-boss-portrait" class="boss-portrait-badge"></div>
            <div class="boss-bars-stack">
              <div class="boss-hp-row blue">
                <span id="hud-our-boss">我方 Boss</span>
                <div class="boss-hp-track">
                  <s id="race-blue-boss-trail"></s><i id="race-blue-boss-fill"></i><em id="race-blue-boss-shield"></em>
                  <u class="phase-tick" style="left:70%"></u><u class="phase-tick" style="left:35%"></u>
                </div>
                <b id="race-blue-boss-txt">30管</b>
              </div>
              <div class="boss-hp-row red">
                <span id="hud-enemy-boss">敌方 Boss</span>
                <div class="boss-hp-track">
                  <s id="race-red-boss-trail"></s><i id="race-red-boss-fill"></i><em id="race-red-boss-shield"></em>
                  <u class="phase-tick" style="left:70%"></u><u class="phase-tick" style="left:35%"></u>
                </div>
                <b id="race-red-boss-txt">30管</b>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="race-team-pill red">
        <span class="team-tag" id="hud-red-tag">红队（敌方）</span>
        <b id="race-red-status">0m / 1800m</b>
        <div id="race-red-debuffs" class="race-debuffs"></div>
      </div>
    </div>

    <!-- 6-Player Perspective Switcher Bar (Visible in Global Replay Mode!) -->
    <div id="replay-pov-bar" class="replay-pov-bar hidden">
      <div class="rpov-group blue" id="rpov-blue"></div>
      <div class="rpov-badge" id="rpov-cur-label">📽️ 全局回放 · 1~6 切换视角</div>
      <div class="rpov-group red" id="rpov-red"></div>
    </div>

    <!-- Live 30s In-Game Interactive Training HUD Bar (Replaces old text modal!) -->
    <div id="race-tut-bar" class="race-tut-bar hidden">
      <div class="rtb-top">
        <span id="rtb-badge" class="rtb-badge">🎮 30秒实机特训</span>
        <div id="rtb-dots" class="rtb-dots"><i>1</i><i>2</i><i>3</i><i>4</i></div>
        <span id="rtb-short" class="rtb-short">滑行飞跃</span>
      </div>
      <div class="rtb-main">
        <kbd id="rtb-key" class="rtb-key">空格</kbd>
        <strong id="rtb-prompt" class="rtb-prompt"></strong>
      </div>
      <div id="rtb-clear" class="rtb-clear hidden"></div>
    </div>

    <div id="race-weak-banner" class="race-weak-banner hidden">⚡ BOSS 过载虚弱期 · 全伤害大幅飙升 · 倾泻大招！</div>

    <div class="race-left-col">
      <div id="race-allies" class="race-allies"></div>
      <div class="race-orders" id="race-orders-row">
        <button type="button" data-order="burst" id="hud-ord-burst"><kbd>G</kbd> 集火爆发</button>
        <button type="button" data-order="curse" id="hud-ord-curse"><kbd>H</kbd> 砸黑卡</button>
        <button type="button" data-order="safe" id="hud-ord-safe"><kbd>V</kbd> 稳健保命</button>
      </div>
      <div id="race-collapse-warn" class="race-collapse-warn hidden">⚠️ 黑潮追击线迫近！</div>
      <div id="race-rescue-prompt" class="race-rescue-prompt hidden">🐧 靠近受困同伴 · 按 <kbd>F</kbd> 全队领 60 币 + 卡包！</div>
    </div>

    <div class="race-right-col">
      <button type="button" id="race-tut-skip-btn" class="race-tut-skip-btn hidden">⏭ 跳过并直接开战</button>
      <button type="button" id="race-quit-btn" class="race-mini-btn">⏸ 暂停</button>
      <div id="race-feed" class="race-feed"></div>
    </div>

    <!-- Mobile / Touch Virtual Joystick + Slide & Fire Controls (Auto-visible on touch screens!) -->
    <div id="race-touch-controls" class="race-touch-controls">
      <div class="rtc-left">
        <div id="rtc-joy" class="rtc-joy" aria-label="Move Joystick">
          <div class="rtc-joy-ring"></div>
          <div id="rtc-knob" class="rtc-knob"></div>
        </div>
        <button type="button" id="rtc-slide" class="rtc-action slide"><span>滑行</span></button>
      </div>
      <div class="rtc-right">
        <button type="button" id="rtc-fire" class="rtc-action fire"><span>❄ 冰晶</span></button>
      </div>
    </div>

    <!-- Cinema Global Replay Transport Bar (Visible in Replay Mode!) -->
    <div id="replay-transport" class="replay-transport hidden">
      <button type="button" id="rep-play-btn" class="rt-btn primary">⏸ 暂停</button>
      <span id="rep-time-txt" class="rt-time">00:00 / 00:00</span>
      <div class="rt-scrub-wrap">
        <input type="range" id="rep-scrub" min="0" max="1000" value="0">
        <div id="rep-marks" class="rt-marks"></div>
      </div>
      <div class="rt-speeds" id="rep-speeds">
        <button type="button" data-spd="0.5">0.5x</button>
        <button type="button" data-spd="1" class="active">1x</button>
        <button type="button" data-spd="2">2x</button>
        <button type="button" data-spd="4">4x</button>
      </div>
      <button type="button" id="rep-export-live" class="rt-btn">💾 导出</button>
      <button type="button" id="rep-exit-btn" class="rt-btn danger">退出回放</button>
    </div>

    <div class="race-bottom-dock">
      <div class="race-vitals">
        <div class="vital-line"><span id="hud-hp-lbl">体温生命</span><b id="race-hp-txt">100</b></div>
        <div class="vital-meter hp"><i id="race-hp-fill"></i></div>
        <div class="vital-line oil-line" id="race-oil-row"><span id="hud-oil-lbl">沾油度</span><b id="race-oil-txt">0%</b></div>
        <div id="race-passives-row" class="race-passives-row"></div>
      </div>

      <div class="race-skills">
        <button type="button" id="race-fire-btn" class="skill-btn fire"><span class="skill-art-box" id="race-fire-art"></span><kbd class="skill-key" id="hud-fire-key">左键</kbd><span class="skill-meta"><small id="hud-fire-lbl">冰晶</small></span></button>
        <button type="button" id="race-gear-btn" class="skill-btn gear"><span class="skill-art-box" id="race-gear-art"></span><span class="skill-cd-veil" id="race-gear-veil"></span><kbd class="skill-key">E</kbd><b class="skill-badge" id="race-gear-cd">就绪</b><span class="skill-meta"><small id="race-gear-name">装备</small></span></button>
        <button type="button" id="race-ult-btn" class="skill-btn ult"><span class="skill-art-box" id="race-ult-art"></span><span class="skill-cd-veil" id="race-ult-veil"></span><kbd class="skill-key">Q</kbd><b class="skill-badge" id="race-ult-pct">22%</b><span class="skill-meta"><small id="race-ult-name">大招</small></span></button>
      </div>

      <div class="race-cards-dock">
        <div class="cards-head">
          <span>🪙 <span id="hud-coins-lbl">磷虾币</span> <b id="race-coins">55</b></span>
          <span class="cards-hint" id="hud-card-keys">买卡 <kbd>Z X C</kbd> · 甩卡 <kbd>1 2 3</kbd></span>
        </div>
        <div class="cards-split">
          <div id="race-shop-slots" class="card-slots shop"></div>
          <div class="cards-divider"></div>
          <div id="race-hand-slots" class="card-slots hand"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(hud);

  // --- 3. Post-Match 3v3 MVP Result Dialog (with One-Click Global Replay!) ---
  const resultDialog = document.createElement('dialog');
  resultDialog.id = 'race-result-dialog';
  resultDialog.className = 'race-dialog race-result';
  resultDialog.innerHTML = `
    <div class="eyebrow" id="race-res-eyebrow">3V3 MATCH COMPLETE</div>
    <h2 id="race-res-title">胜利！</h2>
    <p id="race-res-sub"></p>
    <div id="race-mvp-banner" class="race-mvp-banner"></div>
    <div id="race-scoreboard" class="race-scoreboard"></div>
    <div id="race-res-eco" class="rl-eco-result"></div>
    <div class="race-result-actions">
      <button type="button" id="race-watch-replay-btn" class="rl-net-btn replay-cta">🎬 观看本局 6 视角回放</button>
      <button type="button" id="race-again-btn" class="primary">再来一局 3v3 ⚔</button>
      <button type="button" id="race-home-btn" class="secondary">返回首页</button>
    </div>
  `;
  document.body.appendChild(resultDialog);

  const waiting=createWaitingRoom({
    lobby,net:netClient,words,displayName,getPack:()=>currentPack(),
    onEnter:()=>showcase?.stop(),
    onLeave:()=>{ if(lobby.open)requestAnimationFrame(()=>{
      if(lobby.open&&!netRoom){showcase?.resize?.();showcase?.start?.();}
    }); },
  });
  function updateOnlineStatusDom() {
    const stEl = lobby.querySelector('#rl-net-status');
    const { t } = getRaceLocale(curLang());
    if (!stEl) return;
    lobby.classList.toggle('rl-connected',!!netRoom);
    for(const key of ['.rl-map-picker','.rl-left-pane','.rl-right-pane','#rl-account-btn','#rl-net-quick','#rl-net-create','#rl-net-join','#rl-replays-btn','#rl-tutorial-btn']){
      lobby.querySelector(key).inert=!!netRoom;
    }
    lobby.querySelector('.rl-ai-picker').hidden=loadout.mode==='online';
    const host=netRoom&&netRoom.hostId===netClient.getState().playerId;
    const joined=netRoom&&!host;
    const btn=lobby.querySelector('#race-launch-btn');
    if(loadout.mode==='online'&&!netRoom && !serverUrlVal.trim())btn.title=words('请先连接房间','請先連線到房間','Connect to a room first');
    else btn.title='';
    const ready=loadout.deck.length===DECK_SIZE;
    const url=serverUrlVal.trim();
    const allowed=(securePage?/^wss:\/\/.+/i:/^wss?:\/\/.+/i).test(url);
    for(const id of ['rl-net-create','rl-net-join','rl-net-quick']){
      lobby.querySelector('#'+id).disabled=!!pending||!ready||!allowed||(id==='rl-net-join'&&!/^[A-Z0-9]{6}$/i.test(roomCodeVal.trim()));
    }
    if(loadout.mode==='online'&&!netRoom?.waitingRoom){
      btn.disabled=!host||!ready;
      btn.textContent=joined?words('等待房主开赛','等待房主開賽','Waiting for host'):host?t.launchOnline:!ready?t.launchNeed.replace('{n}',String(DECK_SIZE-loadout.deck.length)):words('请先进入房间','請先進入房間','Join a room first');
    }
    const hint=securePage?words('新加坡 · 空位由电脑补齐','新加坡 · 空位由電腦補齊','Singapore · AI fills empty seats'):t.onlineHint;
    const share=lobby.querySelector('#rl-share'), exit=lobby.querySelector('#rl-leave');
    share.hidden=!netRoom||serverUrlVal!==cloud;
    share.textContent=words('扫码邀请','掃碼邀請','Invite');
    exit.hidden=!pending&&!netRoom;
    exit.textContent=netRoom?words('离开房间','離開房間','Leave'):words('取消','取消','Cancel');
    for(const id of ['rl-net-quick','rl-net-join','rl-net-create','rl-room-code'])lobby.querySelector('#'+id).hidden=!!netRoom;
    lobby.querySelector('#rl-room-code').disabled=!!pending;
    waiting.sync(netRoom,netClient.getState().playerId,t,latency);
    if(netRoom?.waitingRoom)return;
    if(pending){stEl.textContent=pending;return;}
    if (netRoom) {
      const playing=netRoom.players?.find(p=>p.playerId===netClient.getState().playerId);
      const label=t.maps?.[netRoom.mapId]?.name||t.mapRandom;
      const side=playing?.teamId==='red'?words('红队','紅隊','Red'):words('蓝队','藍隊','Blue');
      stEl.textContent='🏠 '+netRoom.code+' ('+netRoom.players.length+'/6) · '+side+' · '+label+latency;
    } else stEl.textContent=netStatusText||hint;
  }

  async function refreshReplayCount() {
    const list = await store.listReplays();
    replayCountCache = list.length;
    const btn = lobby.querySelector('#rl-replays-btn');
    if (btn) btn.textContent = curLang() === 'en' ? `📽️ Replays (${replayCountCache})` : `📽️ ${words('回放','回放','Replays')} (${replayCountCache})`;
  }

  // --- Render Account Manager Modal ---
  function renderAccountModal(msg = '') {
    const {t}=getRaceLocale(curLang());
    const set=(sel,text)=>{accountDialog.querySelector(sel).textContent=text;};
    set('#acc-title',words('本机玩家','本機玩家','Local players'));
    set('.acc-create-box h4',words('新玩家','新玩家','New player'));
    set('#acc-create-btn',words('创建','建立','Create'));
    set('#acc-export-btn',words('导出备份','匯出備份','Export profile'));
    set('#acc-import-btn',words('导入备份','匯入備份','Import profile'));
    accountDialog.querySelector('#acc-new-name').placeholder=words('昵称','暱稱','Nickname');
    accountDialog.querySelector('#acc-new-pin').placeholder=words('4位码（可选）','4位碼（可選）','PIN (optional)');
    accountDialog.querySelector('#acc-new-pin').inputMode='numeric';
    for(const opt of accountDialog.querySelectorAll('#acc-new-avatar option'))opt.textContent=locPenguin(PENGUIN_BY_ID[opt.value],t).name;
    const accounts = store.listAccounts();
    const active = store.getActiveAccount();
    const listEl = accountDialog.querySelector('#acc-list');
    listEl.replaceChildren();
    for (const acc of accounts) {
      const isCur = acc.id === active.id;
      const winRate = acc.stats.matches ? Math.round((acc.stats.wins / acc.stats.matches) * 100) : 0;
      const row = document.createElement('div');
      row.className = 'acc-row' + (isCur ? ' active' : '');
      row.innerHTML = `
        <span class="acc-ava">${getPenguinAvatarSVG(acc.avatar || 'gentoo')}</span>
        <div class="acc-info">
          <b>${safeText(displayName(acc.name))}${acc.pin ? ' 🔒' : ''}${isCur ? '<em>'+words('当前','使用中','Active')+'</em>' : ''}</b>
          <small>${words('场次','場次','Played')} ${Number(acc.stats.matches)||0} · ${words('胜率','勝率','Wins')} ${winRate}% · ${words('最高伤害','最高傷害','Best damage')} ${(Number(acc.stats.bestDamage)||0).toLocaleString()} · ${words('卡组','卡組','Decks')} ${acc.customDecks.length}</small>
        </div>
        <div class="acc-ops">
          ${isCur ? '' : '<button type="button" class="rl-net-btn acc-sw">'+words('切换','切換','Switch')+'</button>'}
          ${accounts.length > 1 ? '<button type="button" class="rl-net-btn acc-del">'+words('删除','刪除','Delete')+'</button>' : ''}
        </div>`;
      const sw = row.querySelector('.acc-sw');
      if (sw) sw.onclick = () => {
        const pin = acc.pin ? (globalThis.prompt?.(displayName(acc.name)+' · PIN', '') ?? '') : '';
        const res = store.switchAccount(acc.id, pin);
        if (!res.ok) { renderAccountModal(words('PIN 不正确','PIN 不正確','Incorrect PIN')); return; }
        loadout = syncLoadoutFromAccount();
        onPreviewSpecies?.(loadout.species);
        renderAccountModal('✓ '+displayName(acc.name));
        renderLobby();
      };
      const del = row.querySelector('.acc-del');
      if (del) del.onclick = () => {
        if(!globalThis.confirm?.(words('要删除玩家及所有回放吗？','要刪除玩家和所有回放嗎？','Delete this player and all replays?')+' '+displayName(acc.name)))return;
        if(acc.pin && globalThis.prompt?.(displayName(acc.name)+' · PIN','')!==acc.pin)return renderAccountModal(words('PIN 不正确','PIN 不正確','Incorrect PIN'));
        store.deleteAccount(acc.id);
        loadout = syncLoadoutFromAccount();
        renderAccountModal(words('玩家已删除','玩家已刪除','Player deleted'));
        renderLobby();
      };
      listEl.appendChild(row);
    }
    accountDialog.querySelector('#acc-msg').textContent = msg;
  }

  // --- Render Per-Account Replay Library Modal ---
  async function renderReplayModal() {
    const active = store.getActiveAccount();
    const list = await store.listReplays(active.id);
    replayCountCache = list.length;
    const {t}=getRaceLocale(curLang());
    replayDialog.querySelector('#rep-lib-title').textContent=displayName(active.name)+' · '+words('回放','回放','Replays')+' ('+list.length+')';
    replayDialog.querySelector('#rep-lib-sub').textContent=words('保留最近 40 场','保留最近 40 場','The last 40 races are saved on this device.');
    replayDialog.querySelector('#rep-import-btn').textContent=words('导入回放','匯入回放','Import replay');
    const listEl = replayDialog.querySelector('#rep-lib-list');
    listEl.replaceChildren();
    if (!list.length) {
      listEl.innerHTML = '<div class="rep-empty">'+words('打完一场 3v3 后，回放就会出现在这里。','完成一場 3v3 後，回放就會出現在這裡。','Finish a 3v3 race to see it here.')+'</div>';
      return;
    }
    for (const item of list) {
      const m = item.meta || {};
      const dateStr = String(item.recordedAt || '').replace('T', ' ').slice(0, 16);
      const won = m.winner === (m.seatTeam || 'blue');
      const row = document.createElement('div');
      row.className = 'rep-row ' + (won ? 'win' : 'lose');
      row.innerHTML = `
        <span class="acc-ava">${getPenguinAvatarSVG(m.species || 'gentoo')}</span>
        <div class="rep-info">
          <b>${won ? words('🏆 胜','🏆 勝','🏆 Win') : words('❄️ 负','❄️ 負','❄️ Loss')} · ${safeText(t.maps?.[m.mapId]?.name || m.mapName || m.mapId)} · ${safeText(t.bosses?.[m.bossId]?.short || m.bossName || m.bossId)}</b>
          <small>${safeText(dateStr)} · ${fmtClock(m.duration || 0)} · AI ${safeText(m.allyAiLevel || 'lv3')} vs ${safeText(m.enemyAiLevel || 'lv2')} · MVP: ${safeText(displayName(m.mvpName || '-'))}</small>
        </div>
        <div class="rep-ops">
          <button type="button" class="rl-net-btn accent rep-play">▶ ${words('播放','播放','Play')}</button>
          <button type="button" class="rl-net-btn rep-dl">${words('导出','匯出','Export')}</button>
          <button type="button" class="rl-net-btn rep-rm">${words('删除','刪除','Delete')}</button>
        </div>`;
      row.querySelector('.rep-play').onclick = async () => {
        const full = await store.loadReplay(item.id);
        if (!full) return;
        replayDialog.close();
        if (lobby.open) lobby.close();
        onStartReplay?.(full);
      };
      row.querySelector('.rep-dl').onclick = async () => {
        const full = await store.loadReplay(item.id);
        if (full) triggerJsonDownload(`penguin-3v3-replay-${item.id}.json`, full);
      };
      row.querySelector('.rep-rm').onclick = async () => {
        if(!globalThis.confirm?.(words('删除本场回放？','刪除這場回放？','Delete this replay?')))return;
        await store.deleteReplay(item.id);
        renderReplayModal();
        refreshReplayCount();
      };
      listEl.appendChild(row);
    }
  }

  // --- Render Fullscreen High-Readability Lobby ---
  const compactLobby = matchMedia('(max-width:1120px), (max-height:620px)');
  const paneButtons = [...lobby.querySelectorAll('[data-pane]')];
  function selectPane(pane) {
    lobby.dataset.active = pane;
    for(const button of paneButtons)button.setAttribute('aria-pressed',String(button.dataset.pane===pane));
    lobby.querySelector('.rl-main-grid').scrollTop=0;
    if (pane==='model'&&lobby.open)requestAnimationFrame(()=>showcase?.resize?.());
  }
  for(const button of paneButtons)button.onclick=()=>selectPane(button.dataset.pane);
  compactLobby.addEventListener?.('change',()=>{if(lobby.open) requestAnimationFrame(()=>showcase?.resize?.());});
  function renderLobby() {
    const tabs=words(['地图','企鹅与装备','预览与画质','卡组'],['地圖','企鵝與裝備','預覽與畫質','卡組'],['Map','Penguin','Preview','Deck']);
    paneButtons.forEach((button,i)=>button.textContent=tabs[i]);
    const lang = curLang();
    const { t } = getRaceLocale(lang);
    const activeAcc = store.getActiveAccount();

    lobby.querySelector('#rl-eyebrow').textContent = t.eyebrow;
    lobby.querySelector('#rl-title').textContent = t.lobbyTitle;
    lobby.querySelector('#rl-tutorial-btn').textContent = lang === 'en' ? '🎮 30s Training' : (lang === 'zh-Hant' ? '🎮 30秒教學' : '🎮 30秒教学');
    lobby.querySelector('#rl-account-btn').innerHTML = `<span class="mini-ava">${getPenguinAvatarSVG(activeAcc.avatar)}</span><b>${safeText(displayName(activeAcc.name))}</b>`;
    lobby.querySelector('#rl-replays-btn').textContent = lang === 'en' ? `📽️ Replays (${replayCountCache})` : `📽️ ${words('回放','回放','Replays')} (${replayCountCache})`;
    refreshReplayCount();

    lobby.querySelector('#rl-btn-offline').textContent = t.modeOffline;
    lobby.querySelector('#rl-btn-online').textContent = t.modeOnline;
    lobby.querySelector('#rl-btn-offline').classList.toggle('active', loadout.mode === 'offline');
    lobby.querySelector('#rl-btn-online').classList.toggle('active', loadout.mode === 'online');

    // AI 5-Tier Selectors (Independent Ally AI vs Rival AI!)
    lobby.querySelector('#rl-ally-ai-lbl').textContent = lang === 'en' ? '🤝 Ally' : '🤝 我方AI';
    lobby.querySelector('#rl-enemy-ai-lbl').textContent = lang === 'en' ? '⚔️ Rival' : words('⚔️ 敌方AI','⚔️ 敵方AI','⚔️ Rival');
    const fillAiSelect = (sel, currentVal) => {
      sel.innerHTML = AI_TIERS.map(lv => `<option value="${lv.id}"${lv.id === currentVal ? ' selected' : ''}>${lang==='en'?lv.en:lang==='zh-Hant'?['Lv.1 新手','Lv.2 普通','Lv.3 進階','Lv.4 精英','Lv.5 頂尖'][Number(lv.id.at(-1))-1]:lv.name}</option>`).join('');
    };
    fillAiSelect(lobby.querySelector('#rl-ally-ai-select'), loadout.allyAiLevel);
    fillAiSelect(lobby.querySelector('#rl-enemy-ai-select'), loadout.enemyAiLevel);

    const ob = lobby.querySelector('#rl-online-bar');
    ob.classList.toggle('hidden', loadout.mode !== 'online');
    const urlInput = lobby.querySelector('#rl-server-url');
    urlInput.hidden=securePage;
    urlInput.placeholder = securePage ? 'wss://…' : t.serverPlaceholder; urlInput.value = serverUrlVal;
    const codeInput = lobby.querySelector('#rl-room-code');
    codeInput.placeholder = t.roomPlaceholder; codeInput.value = roomCodeVal;
    lobby.querySelector('#rl-net-create').textContent = t.btnCreateRoom;
    lobby.querySelector('#rl-net-join').textContent = t.btnJoinRoom;
    lobby.querySelector('#rl-net-quick').textContent = t.btnQuickMatch;
    updateOnlineStatusDom();

    const activeMapPool = loadout.mapId === 'random' ? RACE_BOSSES.slice(0, 6) : getBossPoolForMap(loadout.mapId);
    const activeExclId = loadout.mapId === 'random' ? null : (activeMapPool[0]?.id || null);
    const stripLbl=loadout.mapId==='random'?words('可能遇见','可能遇見','Pool'):words('随机 1/6','隨機 1/6','1 of 6');
    lobby.querySelector('#rl-boss-strip').innerHTML = `<span class="rl-strip-lbl">${stripLbl}</span>` +
      activeMapPool.map(b => {
        const lb = locBoss(b, t);
        const isExcl = b.id === activeExclId;
        const tip = `${isExcl ? '★ ' : ''}${lb.name} (${lb.kind})`;
        return `<i class="mini-boss-chip${isExcl ? ' exclusive' : ''}" title="${tip}">${getBossPortraitSVG(b.id)}<b>${isExcl ? `★ ${lb.short}` : lb.short}</b></i>`;
      }).join('') +
      (loadout.mapId === 'random' ? `<span class="rl-strip-more">+7</span>` : '');

    lobby.querySelector('.rl-map-note')?.remove();
    const mapPicker = lobby.querySelector('#rl-map-picker');
    mapPicker.replaceChildren();
    const mapIcon = id => ({
      aurora_labyrinth: '✨', volcanic_thermal: '🌋',
      emerald_coral_reef: '🪸', golden_kelp_forest: '🌿', abyssal_vent_city: '💠',
      crimson_tide_scrap_port: '🏗️', stormy_cape_good_hope: '⛈️',
    }[id] || '🌊');
    const polarMaps = RACE_MAPS.filter(m => m.themeGroup !== 'global');
    const globalMaps = RACE_MAPS.filter(m => m.themeGroup === 'global');

    const makeMapBtn = mc => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rl-map-btn' + (loadout.mapId === mc.id ? ' selected' : '');
      if (mc.accent) btn.style.setProperty('--macc', mc.accent);
      btn.title = mc.desc;
      btn.innerHTML = `<b>${mc.label}</b><small>${mc.tag}</small>`;
      btn.onclick = () => { loadout.mapId = mc.id; persistLoadout(); renderLobby(); };
      return btn;
    };

    const rowPolar = document.createElement('div');
    rowPolar.className = 'rl-map-row';
    const lblP = document.createElement('span');
    lblP.className = 'rl-map-group-lbl polar';
    lblP.textContent = words('极地','極地','POLAR');
    rowPolar.appendChild(lblP);
    rowPolar.appendChild(makeMapBtn({ id: 'random', label: t.mapRandom, tag: words('8选1','8選1','8 Maps'), desc: words('从八张地图中随机选一张','隨機選出八張地圖中的一張','Play on one of eight maps.') }));
    for (const m of polarMaps) {
      const lm = t.maps?.[m.id] || m;
      rowPolar.appendChild(makeMapBtn({ id: m.id, label: `${mapIcon(m.id)} ${lm.name}`, tag: lm.tag, desc: lm.desc, accent: m.accent }));
    }

    const rowGlobal = document.createElement('div');
    rowGlobal.className = 'rl-map-row global';
    const lblG = document.createElement('span');
    lblG.className = 'rl-map-group-lbl global';
    lblG.textContent = lang === 'en' ? 'OCEAN' : '全球';
    rowGlobal.appendChild(lblG);
    for (const m of globalMaps) {
      const lm = t.maps?.[m.id] || m;
      rowGlobal.appendChild(makeMapBtn({ id: m.id, label: `${mapIcon(m.id)} ${lm.name}`, tag: lm.tag, desc: lm.desc, accent: m.accent }));
    }
    mapPicker.append(rowPolar, rowGlobal);
    const preview = document.createElement('div');
    preview.className='rl-map-note';
    const choice=RACE_MAPS.find(m=>m.id===loadout.mapId);
    const label=t.maps?.[loadout.mapId]||choice;
    const info=document.createElement('p');
    info.textContent=label?.desc||words('随机配对 8 张地图、13 位 Boss。','隨機配對 8 張地圖、13 位 Boss。','Eight maps and thirteen possible bosses.');
    const bosses=lobby.querySelector('#rl-boss-strip').cloneNode(true);
    bosses.removeAttribute('id');
    preview.append(info,bosses);
    mapPicker.parentElement.append(preview);


    // Section 1: 8 Penguins
    lobby.querySelector('#rl-sec1').textContent = t.sec1;
    const heroGrid = lobby.querySelector('#race-hero-grid');
    heroGrid.replaceChildren();
    for (const h of RACE_PENGUINS) {
      const lh = locPenguin(h, t);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'race-hero-card' + (loadout.species === h.id ? ' selected' : '');
      btn.style.setProperty('--accent', h.accent);
      btn.innerHTML = `<div class="hero-card-top"><span class="mini-skill-icon">${getPenguinAvatarSVG(h.id)}</span><div><b>${lh.name}</b><span>${lh.role}</span></div></div><em>${lh.badge}</em>`;
      btn.onclick = () => { loadout.species = h.id; persistLoadout(); onPreviewSpecies?.(h.id); renderLobby(); };
      heroGrid.appendChild(btn);
    }
    const cur = PENGUIN_BY_ID[loadout.species];
    const lcur = locPenguin(cur, t);
    lobby.querySelector('#rl-drag-hint').textContent = lang === 'en' ? '🖱 Drag to Spin 360°' : (lang === 'zh-Hant' ? '🖱 拖曳 360° 旋轉' : '🖱 拖拽 360° 旋转');
    lobby.querySelector('#rl-stage-caption').innerHTML = `<strong>${lcur.name}</strong><span style="color:${cur.accent}">${lcur.role}</span><em>${t.hpCap} ${raceMaxWarmth(cur)}</em>`;
    lobby.querySelector('#race-hero-detail').innerHTML = `
      <div class="detail-with-art">
        <span class="detail-ult-art">${getSkillArtSVG(cur.ult.id)}</span>
        <div>
          <p><b>${t.passiveTag}【${lcur.pName}】</b>：${lcur.pDesc}</p>
          <p><b>${t.ultTag}【${lcur.uName}】</b>：${lcur.uDesc}</p>
        </div>
      </div>`;
    syncShowcaseSpecies(cur);
    syncQualityButtons();

    // Section 2: 4 Free Polar Gears
    lobby.querySelector('#rl-sec2').textContent = t.sec2;
    const gearGrid = lobby.querySelector('#race-gear-grid');
    gearGrid.replaceChildren();
    for (const g of RACE_GEARS) {
      const lg = locGear(g, t);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'race-gear-card' + (loadout.gear === g.id ? ' selected' : '');
      btn.innerHTML = `<span class="gear-art-thumb">${getSkillArtSVG(g.id)}</span><div class="gear-copy"><b>${lg.name}</b><small>${lg.tag} · ${g.cooldown}s</small><span>${lg.desc}</span></div>`;
      btn.onclick = () => { loadout.gear = g.id; persistLoadout(); renderLobby(); };
      gearGrid.appendChild(btn);
    }

    // Section 3: 22-Card Deck Builder + Official Presets + Per-Account Custom Named Decks!
    lobby.querySelector('#rl-sec3').innerHTML = t.sec3.replace('{n}', `<b id="race-deck-count">${loadout.deck.length}</b>`);
    lobby.querySelector('#rl-save-deck-btn').textContent = lang === 'en' ? '💾 Save Deck' : words('保存卡组','儲存卡組','Save deck');
    const presetRow = lobby.querySelector('#race-preset-row');
    presetRow.replaceChildren();
    for (const p of RACE_DECK_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'race-preset-btn' + (loadout.presetId === p.id ? ' selected' : '');
      btn.textContent = t.presets?.[p.id] || p.name;
      const tip = {
        epic_aces: words('高价王牌，留到关键时刻使用。','高價王牌，留到關鍵時刻使用。','Save high-cost cards for key moments.'),
        burst: words('破盾后集中进攻。','破盾後集中進攻。','Focus your attacks after the shield breaks.'),
        curse: words('用黑卡打乱对手的节奏。','用黑卡打亂對手的節奏。','Disrupt the other team with curses.'),
        balanced: words('兼顾进攻、保温和防守。','兼顧進攻、保溫和防守。','Balance damage, warmth and defence.'),
      };
      btn.title = tip[p.id]||btn.textContent;
      btn.onclick = () => { loadout.deck = [...p.cards]; loadout.presetId = p.id; persistLoadout(); renderLobby(); };
      presetRow.appendChild(btn);
    }
    // Account-specific custom named decks!
    for (const cd of activeAcc.customDecks) {
      const wrap = document.createElement('span');
      wrap.className = 'custom-deck-pill' + (loadout.presetId === cd.id ? ' selected' : '');
      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.textContent = `★ ${cd.name}`;
      useBtn.onclick = () => { loadout.deck = [...cd.cards]; loadout.presetId = cd.id; persistLoadout(); renderLobby(); };
      const delBtn = document.createElement('button');
      delBtn.type = 'button'; delBtn.className = 'cd-del'; delBtn.textContent = '×';
      delBtn.onclick = () => { store.deleteCustomDeck(cd.id); renderLobby(); };
      wrap.append(useBtn, delBtn);
      presetRow.appendChild(wrap);
    }

    const catFilters = lobby.querySelector('#rl-cat-filters');
    catFilters.replaceChildren();
    for (const [fid, flbl] of [['all', t.filterAll], ['burst', t.filterBurst], ['curse', t.filterCurse], ['defense', t.filterDefense], ['passive', t.filterPassive]]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rl-filter-btn' + (loadout.cardFilter === fid ? ' active' : '');
      if (fid !== 'all') b.style.setProperty('--fcat', CARD_CATEGORIES[fid].color);
      b.textContent = flbl;
      b.onclick = () => { loadout.cardFilter = fid; renderLobby(); };
      catFilters.appendChild(b);
    }

    const selTray = lobby.querySelector('#rl-selected-tray');
    selTray.replaceChildren();
    for (const cid of loadout.deck) {
      const c = CARD_BY_ID[cid]; if (!c) continue;
      const chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'rl-sel-chip';
      chip.style.setProperty('--cat', CARD_CATEGORIES[c.category].color);
      chip.innerHTML = `${locCard(c, t).name} <i>×</i>`;
      chip.onclick = () => { loadout.presetId = 'custom'; loadout.deck = loadout.deck.filter(id => id !== cid); persistLoadout(); renderLobby(); };
      selTray.appendChild(chip);
    }

    const cardGrid = lobby.querySelector('#race-card-grid');
    cardGrid.replaceChildren();
    const visibleCards = loadout.cardFilter === 'all' ? RACE_CARDS : RACE_CARDS.filter(c => c.category === loadout.cardFilter);
    for (const c of visibleCards) {
      const cat = CARD_CATEGORIES[c.category], lc = locCard(c, t), chosen = loadout.deck.includes(c.id), isAce = c.cost >= 85;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'race-deck-card' + (chosen ? ' selected' : '') + (isAce ? ' epic-ace' : '');
      btn.style.setProperty('--cat', cat.color);
      btn.title = lc.desc;
      btn.innerHTML = `
        <div class="deck-card-art">
          ${getCardArtSVG(c.id)}
          ${isAce ? '<b class="ace-tag">ACE</b>' : ''}
          ${chosen ? '<u class="picked-mark">✓</u>' : ''}
          <em>${c.cost}${t.coinUnit}</em>
        </div>
        <div class="deck-card-body"><span>${lc.name}</span><small>${lc.short}</small></div>`;
      btn.onclick = () => {
        loadout.presetId = 'custom';
        const idx = loadout.deck.indexOf(c.id);
        if (idx >= 0) loadout.deck.splice(idx, 1);
        else if (loadout.deck.length < DECK_SIZE) loadout.deck.push(c.id);
        persistLoadout(); renderLobby();
      };
      cardGrid.appendChild(btn);
    }

    lobby.querySelector('#rl-eco-banner').textContent = getEcoFact(ecoIndex, lang);
    lobby.querySelector('#rl-controls-tip').textContent = t.controls;
    const launchBtn = lobby.querySelector('#race-launch-btn');
    launchBtn.disabled = loadout.deck.length !== DECK_SIZE;
    launchBtn.textContent = loadout.deck.length === DECK_SIZE
      ? (loadout.mode === 'online' ? t.launchOnline : t.launchReady)
      : t.launchNeed.replace('{n}', String(DECK_SIZE - loadout.deck.length));
    updateOnlineStatusDom();
  }

  // Lobby & Modal Event Bindings
  const currentPack = () => ({
    species: loadout.species,
    gear: loadout.gear,
    deck: [...loadout.deck],
    mapId: loadout.mapId,
    allyAiLevel: loadout.allyAiLevel,
    enemyAiLevel: loadout.enemyAiLevel,
    playerName: store.getActiveAccount().name,
  });

  // --- 3D Live Turntable Showcase in Ready Room (stops RAF on lobby close for zero in-match GPU cost!) ---
  let showcase = null;
  let showcaseInitTried = false;
  function ensureShowcase() {
    if (showcaseInitTried) return showcase;
    showcaseInitTried = true;
    const cv = lobby.querySelector('#rl-showcase-canvas');
    if (cv) showcase = createLobbyShowcase(cv);
    if (!showcase?.ready) {
      lobby.querySelector('#rl-showcase-canvas')?.classList.add('hidden');
      lobby.querySelector('#rl-showcase-fallback')?.classList.remove('hidden');
    }
    return showcase;
  }
  function syncShowcaseSpecies(heroDef) {
    if (!heroDef) return;
    const sc = ensureShowcase();
    if (sc?.ready) {
      sc.setSpecies(heroDef.id, heroDef.accent);
    } else {
      const fb = lobby.querySelector('#rl-showcase-fallback');
      if (fb) fb.innerHTML = getPenguinAvatarSVG(heroDef.id);
    }
  }
  lobby.addEventListener('close', () => {showcase?.stop();if(!inRoomMatch&&!lobby.open)leaveRoom();});

  function syncQualityButtons() {
    const q = store.getRaceQuality();
    const lang = curLang();
    lobby.querySelector('#rl-q-lbl').textContent = lang === 'en' ? '⚡ Quality' : (lang === 'zh-Hant' ? '⚡ 畫質' : '⚡ 画质');
    const labels = lang === 'en'
      ? { low: 'Fast', medium: 'Bal', high: 'High', ultra: 'Ultra' }
      : (lang === 'zh-Hant' ? { low: '低', medium: '中', high: '高', ultra: '極致·Ultra' } : { low: '低', medium: '中', high: '高', ultra: '极致·Ultra' });
    for (const rootEl of [lobby, pauseDialog]) {
      rootEl.querySelectorAll('[data-rq]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.rq === q);
        btn.textContent = labels[btn.dataset.rq] || btn.textContent;
      });
    }
  }
  for (const rootEl of [lobby, pauseDialog]) {
    rootEl.querySelectorAll('[data-rq]').forEach(btn => {
      btn.onclick = () => {
        const clean = store.setRaceQuality(btn.dataset.rq);
        onChangeQuality?.(clean);
        syncQualityButtons();
      };
    });
  }

  // --- Pause Dialog Wiring ---
  let forceTouchControls = false;
  function syncTouchVisibility() {
    document.body.classList.toggle('force-race-touch', forceTouchControls);
  }
  function openPauseModal() {
    clearRaceTouch();
    for(const [name,copy] of Object.entries({
      'q-lbl':words('画质','畫質','Graphics'),
      'sound-lbl':words('音效与音乐','音效與音樂','Sound & music'),
      'touch-lbl':words('始终显示触屏按键','總是顯示觸控按鍵','Always show touch controls'),
      'resume-btn':words('继续','繼續','Resume'),
      'restart-btn':words('重新开始','重新開始','Restart'),
      'quit-btn':words('返回首页','返回首頁','Home'),
    }))pauseDialog.querySelector('#rp-'+name).textContent=copy;
    pauseDialog.querySelector('#rp-vol-range').setAttribute('aria-label',words('音量','音量','Volume'));
    pauseDialog.querySelector('#rp-close').setAttribute('aria-label',words('关闭','關閉','Close'));
    pauseDialog.querySelector('#rp-restart-btn').hidden=inRoomMatch;
    pauseDialog.querySelector('.eyebrow').textContent=inRoomMatch?'3V3 ONLINE':'3V3 MATCH PAUSED';
    pauseDialog.querySelector('#rp-title').textContent=inRoomMatch?words('比赛仍在进行','比賽仍在進行','Match in progress'):words('竞赛已暂停','競賽已暫停','Race paused');
    const st = curSettings();
    syncQualityButtons();
    pauseDialog.querySelector('#rp-sound-chk').checked = st.sound !== false;
    pauseDialog.querySelector('#rp-vol-range').value = String(Math.round((st.volume ?? 0.7) * 100));
    pauseDialog.querySelector('#rp-touch-chk').checked = forceTouchControls;
    if (!pauseDialog.open) pauseDialog.showModal();
  }
  function closePauseModal() {
    if (pauseDialog.open) pauseDialog.close();
  }
  pauseDialog.querySelector('#rp-close').onclick = () => onTogglePause?.(false);
  pauseDialog.querySelector('#rp-resume-btn').onclick = () => onTogglePause?.(false);
  pauseDialog.querySelector('#rp-restart-btn').onclick = () => { if(inRoomMatch)return;closePauseModal(); onRestartMatch?.(currentPack()); };
  pauseDialog.querySelector('#rp-quit-btn').onclick = () => { closePauseModal(); hideHud(); onExitToMenu?.(); };
  pauseDialog.querySelector('#rp-sound-chk').onchange = e => onChangeAudio?.({ sound: e.target.checked });
  pauseDialog.querySelector('#rp-vol-range').oninput = e => onChangeAudio?.({ volume: Number(e.target.value) / 100 });
  pauseDialog.querySelector('#rp-touch-chk').onchange = e => { forceTouchControls = e.target.checked; syncTouchVisibility(); };
  pauseDialog.addEventListener('cancel', e => { e.preventDefault(); onTogglePause?.(false); });

  // --- Mobile 360-deg Virtual Joystick & Touch Buttons ---
  const touchState = { active: false, x: 0, z: 0, slide: false, fire: false, joyPid: null, slidePid: null, firePid: null };
  const joyEl = hud.querySelector('#rtc-joy');
  const knobEl = hud.querySelector('#rtc-knob');
  const slideBtn = hud.querySelector('#rtc-slide');
  const fireTouchBtn = hud.querySelector('#rtc-fire');
  const updateJoyFromPoint = (clientX, clientY) => {
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.5;
    const maxR = r.width * 0.36;
    let dx = clientX - cx, dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    // Third-person chase camera faces +Z: pushing left (-dx) -> +X screen-left; pushing up (-dy) -> +Z forward!
    touchState.x = Math.max(-1, Math.min(1, -dx / maxR));
    touchState.z = Math.max(-0.5, Math.min(1, -dy / maxR));
    touchState.active = dist > 5;
  };
  const resetJoy = () => {
    touchState.joyPid = null; touchState.active = false; touchState.x = 0; touchState.z = 0;
    knobEl.style.transform = 'translate(0px, 0px)';
  };
  function clearRaceTouch(){
    resetJoy();
    touchState.slidePid=touchState.firePid=null;
    touchState.slide=touchState.fire=false;
    for(const btn of [slideBtn,fireTouchBtn])btn.classList.remove('held');
  }
  window.addEventListener('blur',clearRaceTouch);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearRaceTouch();});
  joyEl.addEventListener('pointerdown', e => {
    if(touchState.joyPid!==null)return;
    e.preventDefault(); e.stopPropagation();
    touchState.joyPid = e.pointerId;
    joyEl.setPointerCapture?.(e.pointerId);
    updateJoyFromPoint(e.clientX, e.clientY);
  });
  joyEl.addEventListener('pointermove', e => {
    if (e.pointerId !== touchState.joyPid) return;
    e.preventDefault(); updateJoyFromPoint(e.clientX, e.clientY);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    joyEl.addEventListener(ev, e => { if (e.pointerId === touchState.joyPid) resetJoy(); });
  }
  slideBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); touchState.slidePid = e.pointerId; touchState.slide = true; slideBtn.classList.add('held'); slideBtn.setPointerCapture?.(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    slideBtn.addEventListener(ev, e => { if (e.pointerId === touchState.slidePid || touchState.slidePid === null) { touchState.slidePid = null; touchState.slide = false; slideBtn.classList.remove('held'); } });
  }
  fireTouchBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); touchState.firePid = e.pointerId; touchState.fire = true; fireTouchBtn.classList.add('held'); fireTouchBtn.setPointerCapture?.(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    fireTouchBtn.addEventListener(ev, e => { if (e.pointerId === touchState.firePid || touchState.firePid === null) { touchState.firePid = null; touchState.fire = false; fireTouchBtn.classList.remove('held'); } });
  }
  globalThis.addEventListener?.('touchstart', () => document.body.classList.add('has-touch'), { passive: true, once: true });

  lobby.querySelector('#race-lobby-close').onclick = () => lobby.close();
  lobby.querySelector('#rl-eco-banner').onclick = () => { ecoIndex = (ecoIndex + 1) % RACE_ECO_FACTS.length; renderLobby(); };
  lobby.querySelector('#rl-ally-ai-select').onchange = e => { loadout.allyAiLevel = e.target.value; persistLoadout(); };
  lobby.querySelector('#rl-enemy-ai-select').onchange = e => { loadout.enemyAiLevel = e.target.value; persistLoadout(); };
  lobby.querySelector('#rl-save-deck-btn').onclick = () => {
    if (loadout.deck.length !== DECK_SIZE) return;
    const name = globalThis.prompt?.(words('卡组名称','卡組名稱','Deck name'), `${words('卡组','卡組','Deck ')}${store.getActiveAccount().customDecks.length + 1}`);
    if (!name) return;
    const decks = store.saveCustomDeck(name, loadout.deck);
    const saved = decks.find(d => d.name === name.trim().slice(0, 12));
    if (saved) loadout.presetId = saved.id;
    persistLoadout(); renderLobby();
  };
  lobby.querySelector('#rl-tutorial-btn').onclick = () => {
    if (lobby.open) lobby.close();
    onStartTutorial?.({ ...currentPack(), launchAfter: false });
  };
  lobby.querySelector('#rl-account-btn').onclick = () => { renderAccountModal(); if (!accountDialog.open) accountDialog.showModal(); };
  lobby.querySelector('#rl-replays-btn').onclick = () => { renderReplayModal(); if (!replayDialog.open) replayDialog.showModal(); };

  // --- Post-30s Interactive Training Clear Celebration Modal ---
  function showTutorialComplete(elapsedSec = 28) {
    hideHud();
    store.setTutorialDone(true);
    const copy = getTutorialCopy(curLang());
    tutClearDialog.querySelector('#rtcc-title').textContent = copy.doneTitle;
    tutClearDialog.querySelector('#rtcc-sub').textContent = copy.doneSub;
    tutClearDialog.querySelector('#rtcc-time').textContent = copy.doneTime.replace('{s}', elapsedSec.toFixed(1));
    tutClearDialog.querySelector('#rtcc-launch-btn').textContent = copy.launchNow;
    tutClearDialog.querySelector('#rtcc-lobby-btn').textContent = copy.backLobby;
    if (!tutClearDialog.open) tutClearDialog.showModal();
  }
  tutClearDialog.querySelector('#rtcc-launch-btn').onclick = () => {
    if (tutClearDialog.open) tutClearDialog.close();
    onStartMatch?.(currentPack());
  };
  tutClearDialog.querySelector('#rtcc-lobby-btn').onclick = () => {
    if (tutClearDialog.open) tutClearDialog.close();
    onExitToMenu?.();
    openLobby();
  };
  tutClearDialog.addEventListener('cancel', e => {
    e.preventDefault();
    if (tutClearDialog.open) tutClearDialog.close();
    onExitToMenu?.();
    openLobby();
  });

  accountDialog.querySelector('#acc-close').onclick = () => accountDialog.close();
  accountDialog.querySelector('#acc-create-btn').onclick = () => {
    const nm = accountDialog.querySelector('#acc-new-name').value;
    const av = accountDialog.querySelector('#acc-new-avatar').value;
    const pin = accountDialog.querySelector('#acc-new-pin').value;
    if (pin&&!/^\d{4}$/.test(pin))return renderAccountModal(words('PIN 请填四位数字','PIN 請填四位數字','Use four digits for a PIN'));
    const acc = store.createAccount({ name: nm.trim()||words('选手','選手','Player ')+(store.listAccounts().length+1), avatar: av, pin });
    accountDialog.querySelector('#acc-new-name').value = '';
    accountDialog.querySelector('#acc-new-pin').value = '';
    loadout = syncLoadoutFromAccount();
    onPreviewSpecies?.(loadout.species);
    renderAccountModal('✓ '+acc.name);
    renderLobby();
  };
  accountDialog.querySelector('#acc-export-btn').onclick = async () => {
    const bundle = await store.exportAccountBundle();
    triggerJsonDownload(`penguin-account-${bundle.account.name}.json`, bundle);
    renderAccountModal(words('已导出','已匯出','Exported')+' · '+bundle.replays.length+' '+words('场回放','場回放','replays'));
  };
  accountDialog.querySelector('#acc-import-btn').onclick = async () => {
    const json = await pickJsonFile();
    if (!json) return;
    const res = await store.importAccountBundle(json);
    if (!res.ok) { renderAccountModal(words('备份无效','備份無效','Invalid backup')); return; }
    loadout = syncLoadoutFromAccount();
    renderAccountModal(words('已导入','已匯入','Imported')+' · '+res.importedReplays+' '+words('场回放','場回放','replays'));
    renderLobby();
  };

  replayDialog.querySelector('#rep-lib-close').onclick = () => replayDialog.close();
  replayDialog.querySelector('#rep-import-btn').onclick = async () => {
    const json = await pickJsonFile();
    if (!json) return;
    const chk = validateReplayData(json);
    if (!chk.ok) { globalThis.alert?.(words('回放文件无效','回放檔案無效','Invalid replay file')); return; }
    await store.saveReplay(json,undefined,true);
    replayDialog.close();
    if (lobby.open) lobby.close();
    onStartReplay?.(json);
  };

  lobby.querySelectorAll('#rl-mode-switch button').forEach(btn => {
    btn.onclick = () => { if(btn.dataset.rmode!==loadout.mode)leaveRoom();loadout.mode = btn.dataset.rmode; selectPane('map'); renderLobby(); };
  });
  lobby.querySelector('#rl-server-url').oninput = e => { leaveRoom();serverUrlVal = e.target.value;updateOnlineStatusDom(); };
  lobby.querySelector('#rl-room-code').oninput = e => { roomCodeVal = e.target.value.toUpperCase();updateOnlineStatusDom(); };
  window.addEventListener('pagehide',()=>{
    if(lobby.open&&!inRoomMatch&&(netRoom||pending))leaveRoom();
  });
  const invite=document.createElement('dialog');
  invite.id='room-invite';
  invite.innerHTML='<strong></strong><img alt="QR"><input readonly aria-label="URL"><button class="rl-net-btn accent"></button><button class="rl-net-btn"></button>';
  document.body.appendChild(invite);
  lobby.querySelector('#rl-leave').onclick=()=>{leaveRoom();updateOnlineStatusDom();};
  lobby.querySelector('#rl-share').onclick=()=>{
    if(!netRoom)return;
    const url=new URL('https://koukou13661057977-sketch.github.io/penguin-homebound/');
    url.search=new URLSearchParams({v:'4.0.0-room2',mode:'normal',lang:curLang()==='zh-Hans'?'zh':curLang(),room:netRoom.code});
    const qr=qrcode(0,'M');qr.addData(url.href);qr.make();
    invite.querySelector('strong').textContent=netRoom.code;
    invite.querySelector('img').src=qr.createDataURL(6,24);
    const field=invite.querySelector('input');field.value=url.href;
    const [copy,close]=invite.querySelectorAll('button');
    copy.textContent=words('复制链接','複製連結','Copy link');
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(url.href);copy.textContent=words('已复制','已複製','Copied');}
      catch{field.focus();field.select();}
    };
    close.textContent=words('关闭','關閉','Close');close.onclick=()=>invite.close();
    invite.showModal();
  };
  async function connectRoom(op) {
    leaveRoom();
    const pack=currentPack(), task=attempt=new AbortController();
    const timeout=setTimeout(()=>task.abort(),90000);
    pending=words('正在连接…','正在連線…','Connecting…');
    updateOnlineStatusDom();
    const note=setTimeout(()=>{
      if(attempt!==task)return;
      pending=words('服务器正在唤醒，首次约需一分钟…','伺服器正在喚醒，首次約需一分鐘…','Waking server… Allow about a minute.');
      updateOnlineStatusDom();
    },2600);
    try {
      if(serverUrlVal===cloud){
        const res=await fetch(cloud.replace('wss:','https:')+'/health',{signal:task.signal,cache:'no-store'});
        if(!res.ok||!(await res.json()).ok)throw Error('health');
      }
      if(attempt!==task)return;
      await netClient.connect(serverUrlVal, {playerName:pack.playerName,loadout:pack});
      if(attempt!==task)return;
      if(!lobby.open||loadout.mode!=='online')return leaveRoom();
      if(op==='create')netClient.createRoom(pack,pack.mapId);
      if(op==='join')netClient.joinRoom(roomCodeVal,pack);
      if(op==='quick'){
        matching=true;pending=words('匹配中…','配對中…','Matching…');updateOnlineStatusDom();
        netClient.quickMatch(pack,pack.mapId);
      }
    }catch{
      if(attempt!==task)return;
      pending='';
      netStatusText=words('连接失败，请重试或切回单机。','連線失敗，請重試或切回單機。','Connection failed. Retry or play offline.');
      if(lobby.open)updateOnlineStatusDom();
    }finally{clearTimeout(timeout);clearTimeout(note);}
  }
  for(const op of ['create','join','quick'])lobby.querySelector('#rl-net-'+op).onclick=()=>connectRoom(op);

  lobby.querySelector('#race-launch-btn').onclick = () => {
    if (loadout.deck.length !== DECK_SIZE) return;
    if (loadout.mode === 'online') { if(netRoom?.hostId===netClient.getState().playerId)netClient.startMatch(); return; }
    lobby.close();
    if (loadout.mode === 'offline' && !store.isTutorialDone()) {
      // Auto-launch straight into the live 30s 3D interactive training field (skippable anytime with 1 click!)
      onStartTutorial?.({ ...currentPack(), launchAfter: true });
      return;
    }
    onStartMatch?.(currentPack());
  };
  resultDialog.querySelector('#race-watch-replay-btn').onclick = () => {
    if (!lastFinishedReplay) return;
    resultDialog.close();
    onStartReplay?.(lastFinishedReplay);
  };
  resultDialog.addEventListener('cancel',e=>{e.preventDefault();resultDialog.close();onExitToMenu?.();});
  resultDialog.querySelector('#race-home-btn').onclick = () => { resultDialog.close(); onExitToMenu?.(); };

  // --- HUD & Replay Controls Wiring ---
  let activeSim = null;
  let replayHandlers = null;
  let isReplayMode = false;
  let isTutorialMode = false;
  let tutorialLaunchAfter = false;

  hud.querySelector('#race-tut-skip-btn').onclick = () => {
    store.setTutorialDone(true);
    onSkipTutorial?.(tutorialLaunchAfter, currentPack());
  };

  const dispatchAction = (kind, arg = null) => {
    if (isReplayMode || !activeSim) return;
    if (typeof onPlayerAction === 'function') { onPlayerAction(kind, arg); return; }
    const me = activeSim.teams.blue.members[0];
    if (kind === 'ult') triggerUlt(activeSim, me);
    else if (kind === 'gear') triggerGear(activeSim, me);
    else if (kind === 'rescue') triggerRescue(activeSim, me);
    else if (kind === 'buy') buyShopCard(activeSim, me, arg);
    else if (kind === 'cast') castHandCard(activeSim, me, arg);
    else if (kind === 'tactic') sendTacticSignal(activeSim, arg);
  };

  hud.querySelector('#race-quit-btn').onclick = () => {
    if (typeof onTogglePause === 'function') onTogglePause(true);
    else { hideHud(); onExitToMenu?.(); }
  };
  hud.querySelectorAll('[data-order]').forEach(btn => { btn.onclick = () => dispatchAction('tactic', btn.dataset.order); });
  hud.querySelector('#race-gear-btn').onclick = () => dispatchAction('gear');
  hud.querySelector('#race-ult-btn').onclick = () => dispatchAction('ult');
  hud.querySelector('#race-rescue-prompt').onclick = () => dispatchAction('rescue');

  // Replay transport bar buttons
  hud.querySelector('#rep-play-btn').onclick = () => replayHandlers?.onTogglePlay?.();
  hud.querySelector('#rep-scrub').oninput = e => replayHandlers?.onSeekFraction?.(Number(e.target.value) / 1000);
  hud.querySelectorAll('#rep-speeds button').forEach(btn => {
    btn.onclick = () => replayHandlers?.onSpeed?.(Number(btn.dataset.spd));
  });
  hud.querySelector('#rep-export-live').onclick = () => replayHandlers?.onExport?.();
  hud.querySelector('#rep-exit-btn').onclick = () => replayHandlers?.onExit?.();

  let lastShopKey = '__init__', lastHandKey = '__init__', lastFeedKey = '__init__', lastSkillArtKey = '', lastBossPortraitId = '', lastAllyArtKey = '', lastHudLang = '', lastPovKey = '';
  let lastDebuffKey = '', lastPinsKey = '', lastFloatEmpty = true;
  let blueTrailPct = 100, redTrailPct = 100;

  function openLobby(invited='') {
    leaveRoom();loadout.mode=invited?'online':'offline';
    if(invited)roomCodeVal=invited;
    selectPane('map');
    onPreviewSpecies?.(loadout.species);
    renderLobby();
    if (!lobby.open) lobby.showModal();
    lobby.querySelector('.rl-subbar').scrollTop=0;
    const sc = ensureShowcase();
    if (sc?.ready) {
      sc.resize();
      const cur = PENGUIN_BY_ID[loadout.species];
      if (cur) sc.setSpecies(cur.id, cur.accent);
      sc.start();
    }
  }

  function clearTutorialHighlights() {
    for (const sel of ['#race-fire-btn', '#race-gear-btn', '#race-ult-btn', '#race-shop-slots', '#race-hand-slots', '#rtc-slide', '#rtc-fire']) {
      hud.querySelector(sel)?.classList.remove('tut-pulse');
    }
  }

  function showHud(sim, { replay = false, handlers = null, tutorialLaunch = false } = {}) {
    activeSim = sim;
    let link=hud.querySelector('#race-link-state');
    if(!link){
      link=document.createElement('div');link.id='race-link-state';link.setAttribute('role','status');
      link.style.cssText='position:absolute;left:50%;top:32%;transform:translateX(-50%);padding:10px 22px;border-radius:28px;color:#fff;background:#052b45;z-index:8';
      hud.appendChild(link);
    }
    link.hidden=true;
    isReplayMode = !!replay;
    isTutorialMode = !isReplayMode && !!sim?.isTutorial;
    tutorialLaunchAfter = !!tutorialLaunch;
    replayHandlers = handlers;
    lastShopKey = lastHandKey = lastFeedKey = '__init__';
    lastSkillArtKey = lastBossPortraitId = lastAllyArtKey = lastHudLang = lastPovKey = '';
    lastDebuffKey = lastPinsKey = '';
    lastFloatEmpty = true;
    blueTrailPct = redTrailPct = 100;
    hud.classList.remove('hidden', 'in-boss', 'has-both-bars');
    hud.classList.toggle('is-replay', isReplayMode);
    hud.classList.toggle('is-tutorial', isTutorialMode);
    hud.querySelector('#replay-pov-bar').classList.toggle('hidden', !isReplayMode);
    hud.querySelector('#replay-transport').classList.toggle('hidden', !isReplayMode);
    hud.querySelector('#race-tut-bar').classList.toggle('hidden', !isTutorialMode);
    hud.querySelector('#race-tut-skip-btn').classList.toggle('hidden', !isTutorialMode);
    hud.querySelector('#race-orders-row').classList.toggle('hidden', isReplayMode || isTutorialMode);
    hud.querySelector('#race-crosshair').classList.toggle('hidden', isReplayMode);
    hud.querySelector('#race-quit-btn').classList.toggle('hidden', isReplayMode);
    hud.querySelector('#race-touch-controls').classList.toggle('hidden', isReplayMode);
    clearTutorialHighlights();
    clearRaceTouch();
  }

  function hideHud() {
    activeSim = null;
    isReplayMode = false;
    isTutorialMode = false;
    replayHandlers = null;
    clearTutorialHighlights();
    clearRaceTouch();
    closePauseModal();
    hud.classList.add('hidden');
    hud.classList.remove('is-tutorial');
    hud.querySelector('#race-tut-bar').classList.add('hidden');
    hud.querySelector('#race-tut-skip-btn').classList.add('hidden');
  }

  function updateReplayControls(player) {
    if (!isReplayMode || !player) return;
    const sim = player.sim;
    const totalDur = player.data.meta?.duration || (player.totalTicks * 0.025);
    hud.querySelector('#rep-play-btn').textContent = player.playing ? words('⏸ 暂停','⏸ 暫停','⏸ Pause') : words('▶ 播放','▶ 播放','▶ Play');
    hud.querySelector('#rep-export-live').textContent=words('导出','匯出','Export');
    hud.querySelector('#rep-exit-btn').textContent=words('退出','離開','Exit');
    hud.querySelector('#rep-time-txt').textContent = `${fmtClock(sim.time)} / ${fmtClock(totalDur)}`;
    hud.querySelector('#rep-scrub').value = String(Math.round(player.progress * 1000));
    hud.querySelectorAll('#rep-speeds button').forEach(b => b.classList.toggle('active', Number(b.dataset.spd) === player.speed));

    // Render highlight markers once per replay
    const marksEl = hud.querySelector('#rep-marks');
    const markerKey=curLang()+'|'+player.data.id;
    if (marksEl.dataset.rid !== markerKey) {
      marksEl.dataset.rid = markerKey;
      marksEl.innerHTML = (player.data.highlights || []).map(h => {
        const pct = Math.max(0, Math.min(100, (h.tick / Math.max(1, player.totalTicks)) * 100));
        return `<i class="rt-mark ${safeText(h.kind)}" style="left:${pct.toFixed(1)}%" title="${fmtClock(h.time)} · ${safeText(replayMarkerLabel(h,curLang()))}"></i>`;
      }).join('');
    }

    // 6-Player Perspective Switcher Buttons (keys 1-6!)
    const povKey = `${player.watchTeam}:${player.watchSlot}:${sim.teams.blue.members.map(m => m.dead).join('')}:${sim.teams.red.members.map(m => m.dead).join('')}`;
    if (povKey !== lastPovKey) {
      lastPovKey = povKey;
      const renderTeamPovs = (tid, startKey) => sim.teams[tid].members.map((m, idx) => {
        const active = player.watchTeam === tid && player.watchSlot === idx;
        return `<button type="button" class="rpov-btn ${tid}${active ? ' active' : ''}${m.dead ? ' dead' : ''}" data-pt="${tid}" data-ps="${idx}">
          <kbd>${startKey + idx}</kbd>
          <span class="rpov-ava">${getPenguinAvatarSVG(m.species)}</span>
          <b>${safeText(displayName(m.name))}</b>
        </button>`;
      }).join('');
      hud.querySelector('#rpov-blue').innerHTML = renderTeamPovs('blue', 1);
      hud.querySelector('#rpov-red').innerHTML = renderTeamPovs('red', 4);
      const watched = sim.teams[player.watchTeam].members[player.watchSlot];
      hud.querySelector('#rpov-cur-label').textContent='◉ '+displayName(watched.name)+' · '+teamLabel(player.watchTeam,player.watchTeam)+' · 1–6';
      hud.querySelectorAll('.rpov-btn').forEach(btn => {
        btn.onclick = () => replayHandlers?.onWatch?.(btn.dataset.pt, Number(btn.dataset.ps));
      });
    }
  }

  function updateHud(sim, projectFn, watchCtx = null) {
    if (!sim) return;
    activeSim = sim;
    const lang = curLang();
    const { t } = getRaceLocale(lang);
    const wTeamId = watchCtx?.teamId === 'red' ? 'red' : 'blue';
    const wSlot = watchCtx?.slotIndex ?? 0;
    const blue = sim.teams.blue, red = sim.teams.red;
    const watchedTeam = sim.teams[wTeamId];
    const me = watchedTeam.members[wSlot] || watchedTeam.members[0];

    if (lastHudLang !== lang+wTeamId) {
      lastHudLang = lang+wTeamId;
      hud.querySelector('#hud-blue-tag').textContent=teamLabel('blue',wTeamId);
      hud.querySelector('#hud-red-tag').textContent=teamLabel('red',wTeamId);
      slideBtn.querySelector('span').textContent=words('滑行','滑行','Slide');
      fireTouchBtn.querySelector('span').textContent=words('❄ 冰晶','❄ 冰晶','❄ Shard');
      hud.querySelector('#race-rescue-prompt').textContent=words('救同伴 +60','救同伴 +60','Rescue +60')+(matchMedia('(pointer:coarse)').matches?'':' · F');
      hud.querySelector('#hud-our-boss').textContent = wTeamId==='red'?t.enemyBoss:t.ourBoss;
      hud.querySelector('#hud-enemy-boss').textContent = wTeamId==='red'?t.ourBoss:t.enemyBoss;
      hud.querySelector('#race-quit-btn').textContent = inRoomMatch?words('⚙ 设置','⚙ 設定','⚙ Settings'):words('⏸ 暂停','⏸ 暫停','⏸ Pause');
      hud.querySelector('#hud-ord-burst').innerHTML = `<kbd>G</kbd> ${t.orderBurst}`;
      hud.querySelector('#hud-ord-curse').innerHTML = `<kbd>H</kbd> ${t.orderCurse}`;
      hud.querySelector('#hud-ord-safe').innerHTML = `<kbd>V</kbd> ${t.orderSafe}`;
      hud.querySelector('#hud-hp-lbl').textContent = t.vitalsHp;
      hud.querySelector('#hud-oil-lbl').textContent = t.vitalsOil;
      hud.querySelector('#hud-fire-key').textContent = t.skillKeyFire;
      hud.querySelector('#hud-fire-lbl').textContent = t.skillFire;
      hud.querySelector('#hud-coins-lbl').textContent = t.krillCoins;
      hud.querySelector('#hud-card-keys').textContent = isReplayMode ? '◉ '+displayName(me.name) : matchMedia('(pointer:coarse)').matches?words('左边买卡 · 右边使用','左邊買卡 · 右邊使用','Buy left · Play right'):t.cardKeys;
    } else if (isReplayMode) {
      hud.querySelector('#hud-card-keys').textContent = '◉ '+displayName(me.name);
    }

    const lb = locBoss(sim.bossDef, t);
    const cdEl = hud.querySelector('#race-countdown');
    if (sim.status === 'countdown') {
      cdEl.classList.remove('hidden');
      const n = Math.ceil(sim.countdown);
      const lm = t.maps?.[sim.map.id]?.name || sim.map.name;
      cdEl.innerHTML = `<strong>${n}</strong><small>${lm} · ${lb.name}（${lb.kind}）</small><div class="cd-eco-tip">${getEcoFact(ecoIndex, lang)}</div>`;
    } else {
      cdEl.classList.add('hidden');
    }

    hud.querySelector('#race-clock').textContent = fmtClock(sim.time);
    hud.querySelector('#race-segment-name').textContent = lang==='zh-Hans'||lang==='zh'?sim.map.segmentAt(me.z).name:
      (isTutorialMode?words('特训','特訓','Training')+' '+Math.min(4,sim.tutorial.state.stage+1)+'/4':t.maps?.[sim.map.id]?.name||sim.map.name);
    hud.querySelector('#race-boss-badge').textContent = `${lb.short} · P${watchedTeam.boss.phase}`;

    const bossStart = sim.map.bossStart || BOSS_ARENA_START;
    const fmtTeamState = tm => tm.inBoss
      ? `Boss ${Math.ceil((tm.boss.hp / tm.boss.maxHp) * 30)}/30${t.barsUnit}`
      : `${Math.min(bossStart, Math.round(tm.leadZ))}m / ${bossStart}m`;
    hud.querySelector('#race-blue-status').textContent = fmtTeamState(blue);
    hud.querySelector('#race-red-status').textContent = fmtTeamState(red);

    const fmtDebuffs = tm => {
      const tags = [];
      if (sim.time < tm.wardUntil && tm.wardCharges > 0) tags.push(`<i class="tag ward">🛡️×${tm.wardCharges}</i>`);
      if (sim.time < tm.goldStormUntil) tags.push('<i class="tag ward">👑×2</i>');
      if (sim.time < tm.sealUntil) tags.push(`<i class="tag seal">🔒${t.sealed}</i>`);
      if (sim.time < tm.chillUntil) tags.push('<i class="tag chill">❄️</i>');
      if (sim.time < tm.meteorCurseUntil) tags.push('<i class="tag seal">☄️</i>');
      if (tm.members.some(m => !m.dead && sim.time < m.freezeUntil)) tags.push('<i class="tag chill">🧊</i>');
      if (sim.time < tm.touristCurseUntil) tags.push('<i class="tag slow">📷</i>');
      return tags.join('');
    };
    const bDeb = fmtDebuffs(blue), rDeb = fmtDebuffs(red);
    const debKey = `${bDeb}|${rDeb}`;
    if (debKey !== lastDebuffKey) {
      lastDebuffKey = debKey;
      hud.querySelector('#race-blue-debuffs').innerHTML = bDeb;
      hud.querySelector('#race-red-debuffs').innerHTML = rDeb;
    }

    const showBossBars = isTutorialMode ? blue.inBoss : (blue.inBoss || red.inBoss);
    const activeMembers = isTutorialMode ? blue.members.filter(m => !m.tutStandby) : [...blue.members, ...red.members];
    const allReachedBoss = activeMembers.every(m => m.dead || m.inBossArena);
    const showProgress = !allReachedBoss;
    hud.classList.toggle('in-boss', showBossBars);
    hud.classList.toggle('has-both-bars', showBossBars && showProgress);
    hud.querySelector('#race-boss-bars').classList.toggle('hidden', !showBossBars);
    hud.querySelector('#race-progress-bar').classList.toggle('hidden', !showProgress);
    if (showProgress) {
      const colPct = isTutorialMode ? 0 : Math.max(0, Math.min(100, (watchedTeam.collapseZ / bossStart) * 100));
      hud.querySelector('#race-collapse-fill').style.width = `${colPct.toFixed(1)}%`;
      const pinsKey = activeMembers.map(m => `${Math.round(m.z / 4)}:${m.dead ? 1 : 0}:${m.id === me.id ? 1 : 0}`).join('|');
      if (pinsKey !== lastPinsKey) {
        lastPinsKey = pinsKey;
        const pins = activeMembers.map(m => {
          const pct = Math.max(0, Math.min(100, (m.z / bossStart) * 100));
          return `<span class="race-pin ${m.teamId}${m.id === me.id ? ' me' : ''}${m.dead ? ' dead' : ''}" style="left:${pct.toFixed(1)}%" title="${safeText(displayName(m.name))}"></span>`;
        }).join('');
        hud.querySelector('#race-pins').innerHTML = pins;
      }
    }
    if (showBossBars) {
      if (lastBossPortraitId !== sim.bossDef.id) {
        lastBossPortraitId = sim.bossDef.id;
        hud.querySelector('#race-boss-portrait').innerHTML = getBossPortraitSVG(sim.bossDef.id);
      }
      const pEl = hud.querySelector('#race-boss-portrait');
      pEl.classList.toggle('weak', watchedTeam.boss.weakTimer > 0);
      pEl.classList.toggle('enraged', watchedTeam.boss.phase >= 3 && watchedTeam.boss.weakTimer <= 0);
      const setBar = (prefix, b, isBlue) => {
        const pct = (b.hp / b.maxHp) * 100;
        if (isBlue) blueTrailPct = Math.max(pct, blueTrailPct - (blueTrailPct - pct) * .08 - .04);
        else redTrailPct = Math.max(pct, redTrailPct - (redTrailPct - pct) * .08 - .04);
        const trailPct = isBlue ? blueTrailPct : redTrailPct;
        const shPct = b.shield > 0 ? Math.min(100, (b.shield / Math.max(1, b.maxShield)) * 100) : 0;
        hud.querySelector(`#race-${prefix}-boss-trail`).style.width = `${trailPct.toFixed(2)}%`;
        hud.querySelector(`#race-${prefix}-boss-fill`).style.width = `${pct.toFixed(2)}%`;
        hud.querySelector(`#race-${prefix}-boss-shield`).style.width = `${shPct.toFixed(1)}%`;
        const stateTag = b.weakTimer > 0 ? ` ⚡${b.weakTimer.toFixed(1)}s` : (b.shield > 0 ? ` 🛡${Math.round(b.shield)}` : '');
        hud.querySelector(`#race-${prefix}-boss-txt`).textContent = `${Math.ceil(pct * .3)}/30 (${Math.round(pct)}%)${stateTag}`;
      };
      setBar('blue', blue.boss, true);
      setBar('red', red.boss, false);
    }
    const weakBanner = hud.querySelector('#race-weak-banner');
    weakBanner.classList.toggle('hidden', !(watchedTeam.inBoss && watchedTeam.boss.weakTimer > 0 && !watchedTeam.boss.purified));
    if (watchedTeam.boss.weakTimer > 0) {
      weakBanner.textContent = `⚡ 【${lb.name}】${watchedTeam.boss.weakTimer.toFixed(1)}s · ×${sim.bossDef.weakMultiplier.toFixed(2)} DMG!`;
    }

    // Live 30s Interactive In-Game Training Prompt Bar + Pulsing HUD Highlights!
    const tutBar = hud.querySelector('#race-tut-bar');
    if (isTutorialMode && sim.tutorial) {
      const isTouch = matchMedia('(pointer:coarse)').matches || document.body.classList.contains('has-touch') || document.body.classList.contains('force-race-touch');
      const ts = sim.tutorial.getHudState(sim, lang, isTouch);
      const copy = getTutorialCopy(lang);
      tutBar.classList.remove('hidden');
      hud.querySelector('#rtb-badge').textContent = `🎮 ${ts.badge}`;
      hud.querySelector('#rtb-short').textContent = `${Math.min(ts.stage + 1, ts.total)}/${ts.total} · ${ts.short}`;
      hud.querySelector('#rtb-key').textContent = ts.keys;
      hud.querySelector('#rtb-prompt').textContent = ts.prompt;
      hud.querySelector('#race-tut-skip-btn').textContent = tutorialLaunchAfter ? copy.skipLaunch : copy.skipLobby;
      const dots = hud.querySelectorAll('#rtb-dots i');
      dots.forEach((d, idx) => {
        d.classList.toggle('done', idx < ts.stage);
        d.classList.toggle('active', idx === ts.stage);
        d.textContent = idx < ts.stage ? '✓' : String(idx + 1);
      });
      const clr = hud.querySelector('#rtb-clear');
      clr.classList.toggle('hidden', !ts.clearText);
      if (ts.clearText) clr.textContent = ts.clearText;

      clearTutorialHighlights();
      if (ts.highlight === 'slide') hud.querySelector('#rtc-slide')?.classList.add('tut-pulse');
      else if (ts.highlight === 'fire') {
        hud.querySelector('#race-fire-btn')?.classList.add('tut-pulse');
        hud.querySelector('#rtc-fire')?.classList.add('tut-pulse');
      } else if (ts.highlight === 'shop') hud.querySelector('#race-shop-slots')?.classList.add('tut-pulse');
      else if (ts.highlight === 'hand') hud.querySelector('#race-hand-slots')?.classList.add('tut-pulse');
      else if (ts.highlight === 'skills') {
        hud.querySelector('#race-gear-btn')?.classList.add('tut-pulse');
        hud.querySelector('#race-ult-btn')?.classList.add('tut-pulse');
      }
    } else {
      tutBar.classList.add('hidden');
    }

    const visibleTeamMembers = watchedTeam.members.filter(m => !m.tutStandby);
    const allyArtKey = `${lang}|${wTeamId}|${wSlot}|` + visibleTeamMembers.map(m => `${m.species}:${m.dead}:${m.inBossArena}:${m.ultActive > 0}:${Math.round(m.hp)}:${Math.round(m.ultCharge)}:${m.inBossArena ? m.stats.bossDamage : Math.round(m.z)}`).join('|');
    if (allyArtKey !== lastAllyArtKey) {
      lastAllyArtKey = allyArtKey;
      hud.querySelector('#race-allies').innerHTML = visibleTeamMembers.map(m => {
        const hpPct = Math.round((m.hp / m.maxHp) * 100);
        const spName = locPenguin(m.hero, t).name;
        const posLabel = m.dead ? 'KO' : (m.inBossArena ? `⚔ ${m.stats.bossDamage}` : `${Math.round(m.z)}m`);
        return `<div class="ally-card${m.dead ? ' dead' : ''}${m.id === me.id ? ' me' : ''}${m.ultActive > 0 ? ' ulting' : ''}">
          <span class="ally-avatar">${getPenguinAvatarSVG(m.species)}</span>
          <div class="ally-body">
            <div class="ally-head"><b>${safeText(displayName(m.name))}</b><small>${spName}</small></div>
            <div class="ally-bar"><i style="width:${hpPct}%"></i></div>
            <div class="ally-meta"><span>${t.ultTag} ${Math.round(m.ultCharge)}%</span><span>${posLabel}</span></div>
          </div>
        </div>`;
      }).join('');
    }

    const collapseDist = me.z - watchedTeam.collapseZ;
    hud.querySelector('#race-collapse-warn').classList.toggle('hidden', isReplayMode || isTutorialMode || me.dead || collapseDist > 16);
    if (collapseDist <= 16) {
      hud.querySelector('#race-collapse-warn').textContent = `⚠ ${words('黑潮','黑潮','Oil surge')} ${Math.max(0, Math.round(collapseDist))} m`;
    }
    hud.querySelector('#race-rescue-prompt').classList.toggle('hidden', isReplayMode || !me.nearRescueId || me.dead);

    const feedKey=lang+'-'+wTeamId+sim.feed.map(f=>f.time+f.text).join('|');
    if (feedKey !== lastFeedKey) {
      lastFeedKey = feedKey;
      hud.querySelector('#race-feed').innerHTML=sim.feed.filter(f=>f.event!=='tactic'||f.teamId===wTeamId).slice(0,5).map(f=>{
        const tone=!f.teamId?f.tone:f.teamId===wTeamId?'ally':'enemy';
        return '<div class="feed-item '+tone+'">'+safeText(feedLabel(f,sim,t))+'</div>';
      }).join('');
    }

    hud.querySelector('#race-hp-txt').textContent = `${Math.round(me.hp)} / ${me.maxHp}`;
    hud.querySelector('#race-hp-fill').style.width = `${(me.hp / me.maxHp) * 100}%`;
    const oilPct = Math.round(me.oil);
    hud.querySelector('#race-oil-txt').textContent = `${oilPct}%`;
    hud.querySelector('#race-oil-row').classList.toggle('oiled', oilPct > 0);
    const pTags = [];
    if (me.passives.krillSpirit) pTags.push(`💎+${me.passives.krillStacks * 3}%`);
    if (me.passives.auroraThunder) pTags.push('🌩️');
    if (me.passives.rescueKit) pTags.push('➕');
    if (sim.time < me.furyUntil) pTags.push('🔥+55%');
    if (sim.time < me.stampedeUntil) pTags.push('🐧+35%');
    if (sim.time < watchedTeam.goldStormUntil) pTags.push('👑×2');
    if (watchedTeam.loneBonus > 0) pTags.push(`❄️+${Math.round(watchedTeam.loneBonus * 100)}%`);
    hud.querySelector('#race-passives-row').innerHTML = pTags.map(tag => `<span>${tag}</span>`).join('');

    const skillArtKey = `${me.gear.id}|${me.hero.ult.id}`;
    if (skillArtKey !== lastSkillArtKey) {
      lastSkillArtKey = skillArtKey;
      hud.querySelector('#race-fire-art').innerHTML = getSkillArtSVG('basic_shard');
      hud.querySelector('#race-gear-art').innerHTML = getSkillArtSVG(me.gear.id);
      hud.querySelector('#race-ult-art').innerHTML = getSkillArtSVG(me.hero.ult.id);
    }
    const sealed = sim.time < watchedTeam.sealUntil;
    const gearBtn = hud.querySelector('#race-gear-btn');
    gearBtn.classList.toggle('ready', me.gearCd <= 0 && !sealed && !me.dead);
    gearBtn.classList.toggle('sealed', sealed);
    hud.querySelector('#race-gear-cd').textContent = sealed ? t.sealed : (me.gearCd <= 0 ? t.ready : `${me.gearCd.toFixed(1)}s`);
    hud.querySelector('#race-gear-name').textContent = locGear(me.gear, t).name.slice(0, 6);
    hud.querySelector('#race-gear-veil').style.height = `${(sealed ? 100 : Math.min(100, Math.max(0, (me.gearCd / Math.max(1, me.gear.cooldown)) * 100))).toFixed(1)}%`;

    const ultBtn = hud.querySelector('#race-ult-btn');
    ultBtn.classList.toggle('ready', me.ultCharge >= 100 && !sealed && !me.dead);
    ultBtn.classList.toggle('sealed', sealed);
    hud.querySelector('#race-ult-pct').textContent = sealed ? t.sealed : (me.ultActive > 0 ? t.casting : `${Math.round(me.ultCharge)}%`);
    hud.querySelector('#race-ult-name').textContent = locPenguin(me.hero, t).uName.slice(0, 6);
    hud.querySelector('#race-ult-veil').style.height = `${(sealed ? 100 : (me.ultActive > 0 ? 0 : Math.max(0, 100 - me.ultCharge))).toFixed(1)}%`;

    hud.querySelector('#race-coins').textContent = String(me.coins);
    const shopKey = `${lang}|${me.id}|${me.shop.join(',')}|${Math.floor(me.coins / 5)}|${me.hand.length}`;
    if (shopKey !== lastShopKey) {
      lastShopKey = shopKey;
      const shopWrap = hud.querySelector('#race-shop-slots');
      shopWrap.replaceChildren();
      const hotkeys = ['Z', 'X', 'C'];
      me.shop.forEach((cid, idx) => {
        const c = CARD_BY_ID[cid], cost = cardCostFor(cid, me), cat = CARD_CATEGORIES[c.category];
        const canBuy = me.coins >= cost && (c.passiveEquip || me.hand.length < 3);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'live-card shop' + (canBuy ? ' affordable' : '');
        b.style.setProperty('--cat', cat.color);
        b.innerHTML = `<div class="live-card-art">${getCardArtSVG(cid)}<kbd>${hotkeys[idx]}</kbd><em>${cost}${t.coinUnit}</em></div><div class="live-card-info"><b>${locCard(c, t).name}</b></div>`;
        b.onclick = () => dispatchAction('buy', idx);
        shopWrap.appendChild(b);
      });
    }
    const handKey = `${lang}|${me.id}|${me.hand.join(',')}`;
    if (handKey !== lastHandKey) {
      lastHandKey = handKey;
      const handWrap = hud.querySelector('#race-hand-slots');
      handWrap.replaceChildren();
      for (let i = 0; i < 3; i++) {
        const cid = me.hand[i];
        const b = document.createElement('button');
        b.type = 'button';
        if (cid) {
          const c = CARD_BY_ID[cid], cat = CARD_CATEGORIES[c.category];
          b.className = 'live-card hand filled';
          b.style.setProperty('--cat', cat.color);
          b.innerHTML = `<div class="live-card-art">${getCardArtSVG(cid)}<kbd>${i + 1}</kbd></div><div class="live-card-info"><b>${locCard(c, t).name}</b></div>`;
          b.onclick = () => dispatchAction('cast', i);
        } else {
          b.className = 'live-card hand empty';
          b.innerHTML = `<kbd>${i + 1}</kbd><span>${t.emptySlot}</span>`;
        }
        handWrap.appendChild(b);
      }
    }

    if (projectFn) {
      const floatLayer = hud.querySelector('#race-floats');
      const teamFloats = sim.floats.filter(f => !f.teamId || f.teamId === wTeamId);
      if (teamFloats.length > 0) {
        lastFloatEmpty = false;
        floatLayer.innerHTML = teamFloats.map(f => {
          const pt = projectFn(f.x, f.y, f.z);
          if (!pt) return '';
          const op = Math.max(0, 1 - f.age / f.life);
          return `<span class="race-float${f.big ? ' big' : ''}" style="left:${pt.x.toFixed(0)}px;top:${pt.y.toFixed(0)}px;color:${f.color};opacity:${op.toFixed(2)}">${safeText(rewardLabel(f.text))}</span>`;
        }).join('');
      } else if (!lastFloatEmpty) {
        lastFloatEmpty = true;
        floatLayer.innerHTML = '';
      }
    }
  }

  async function showResult(sim, replayData = null) {
    hideHud();
    lastFinishedReplay = replayData;
    const lang = curLang();
    const { t } = getRaceLocale(lang);
    const seat=sim.localSeat||{teamId:'blue',slotIndex:0};
    const won = sim.winner === seat.teamId;
    const { member: mvp, score } = computeRaceMVP(sim);
    const lb = locBoss(sim.bossDef, t);

    // Save match stats & replay automatically into current account!
    const me = sim.teams[seat.teamId].members[seat.slotIndex];
    if(sim.localSeat){
      resultDialog.querySelector('#race-again-btn').textContent=words('返回竞赛大厅','返回競賽大廳','Race lobby');
      resultDialog.querySelector('#race-again-btn').onclick=()=>{resultDialog.close();onExitToMenu?.();openLobby();};
    }else{
      resultDialog.querySelector('#race-again-btn').textContent=words('再来一局 3v3','再來一局 3v3','Play again');
      resultDialog.querySelector('#race-again-btn').onclick=()=>{resultDialog.close();onPlayAgain?.(currentPack());};
    }
    store.recordMatchResult({ won, isMvp: mvp.id === me.id, bossDamage: me.stats.bossDamage });
    if (replayData) store.saveReplay(replayData).then(refreshReplayCount).catch(()=>{});

    resultDialog.querySelector('#race-watch-replay-btn').classList.toggle('hidden', !replayData);
    resultDialog.querySelector('#race-res-eyebrow').textContent = `3V3 POLAR BOSS RACE · ${fmtClock(sim.time)} · AI ${sim.allyAiLevel || 'lv3'} vs ${sim.enemyAiLevel || 'lv2'}`;
    const side = sim.winner==='red'?words('红队','紅隊','Red'):words('蓝队','藍隊','Blue');
    const reason=sim.teams[sim.winner]?.boss.hp<=0?words('率先完成净化','率先完成淨化','Boss cleared first'):
      sim.time>=sim.maxDuration?words('计时结束，进度领先','計時結束，進度領先','Ahead at the time limit'):words('全队失温','全隊失溫','Team eliminated');
    resultDialog.querySelector('#race-res-title').textContent=(won?words('🏆 你赢了','🏆 你贏了','🏆 Victory'):words('挑战失败','挑戰失敗','Defeat'))+' · '+side+words('获胜','獲勝',' wins');
    resultDialog.querySelector('#race-watch-replay-btn').textContent=words('观看回放','觀看回放','Watch replay');
    resultDialog.querySelector('#race-res-sub').textContent = lb.name+' · '+reason;
    resultDialog.querySelector('#race-mvp-banner').innerHTML = `
      <span>${t.mvpLabel}</span>
      <b>${safeText(displayName(mvp.name))}（${locPenguin(mvp.hero, t).name}）</b>
      <em>${t.scoreLabel} ${score}</em>`;
    const renderTeamTable = (team) => `
      <div class="score-team ${team.id}">
        <h4>${teamLabel(team.id,seat.teamId)} · Boss ${Math.round((team.boss.hp / team.boss.maxHp) * 100)}%</h4>
        <table>
          <thead><tr><th>${t.thMember}</th><th>${t.thSpecies}</th><th>${t.thDmg}</th><th>${t.thCoins}</th><th>${t.thUtil}</th></tr></thead>
          <tbody>
            ${team.members.map(m => `<tr class="${m.id===me.id ? 'me' : ''}">
              <td>${safeText(displayName(m.name))}${m.id === mvp.id ? ' 👑' : ''}</td>
              <td>${locPenguin(m.hero, t).name}</td>
              <td><b>${m.stats.bossDamage.toLocaleString()}</b></td>
              <td>${m.totalCoins}</td>
              <td>${m.stats.rescues} / ${m.stats.cursesLanded}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
    resultDialog.querySelector('#race-scoreboard').innerHTML = renderTeamTable(sim.teams.blue) + renderTeamTable(sim.teams.red);
    resultDialog.querySelector('#race-res-eco').textContent = getEcoFact(ecoIndex + 3, lang);
    if (!sim.localSeat) resultDialog.querySelector('#race-again-btn').textContent = t.playAgain;
    resultDialog.querySelector('#race-home-btn').textContent = t.backHome;
    const heading=resultDialog.querySelector('#race-res-title');
    heading.tabIndex=-1;
    heading.setAttribute('autofocus','');
    if (!resultDialog.open) resultDialog.showModal();
    heading.focus({preventScroll:true});
    resultDialog.scrollTop=0;
  }

  return {
    loadout,
    store,
    netClient,leaveRoom,
    openLobby,
    showTutorialComplete,
    openPauseModal,
    closePauseModal,
    syncQualityButtons,
    getRaceQuality: () => store.getRaceQuality(),
    setRaceQuality: q => { const clean = store.setRaceQuality(q); syncQualityButtons(); return clean; },
    getTouchInput: () => touchState,
    showHud,
    hideHud,
    updateHud,
    updateReplayControls,
    showResult,
    exportReplayJson: rep => triggerJsonDownload(`penguin-3v3-replay-${rep.id || 'match'}.json`, rep),
    fireButton: hud.querySelector('#race-fire-btn'),
    isLobbyOpen: () => lobby.open || accountDialog.open || replayDialog.open || tutClearDialog.open || pauseDialog.open,
    isResultOpen: () => resultDialog.open,
    closeDialogs: () => {
      if (lobby.open) lobby.close();
      if (accountDialog.open) accountDialog.close();
      if (replayDialog.open) replayDialog.close();
      if (tutClearDialog.open) tutClearDialog.close();
      if (pauseDialog.open) pauseDialog.close();
      if (resultDialog.open) resultDialog.close();
    },
  };
}
