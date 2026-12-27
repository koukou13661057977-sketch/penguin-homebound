// Multi-Account Local Profile & IndexedDB Replay Storage for 3v3 Polar Boss Race.
// Strict isolation: uses dedicated key 'penguin-race-accounts-v1' + IndexedDB 'penguin-race-replays-v1'.
// Never touches host single-player keys ('homebound-profile-v1' / 'homebound-booth-v1')!
// Gracefully degrades to in-memory storage in headless Node or restricted private-browsing environments.

import { RACE_DECK_PRESETS, validateDeck } from './race-cards.js?v=4.0.0-release2';
import { RACE_PENGUINS, RACE_GEARS } from './race-roster.js?v=4.0.0-release';
import { RACE_MAPS } from './race-map.js?v=4.0.0-release';
import { validateReplayData } from './race-replay.js?v=4.0.0-release2';

const ACCOUNT_STORAGE_KEY = 'penguin-race-accounts-v1';
const IDB_NAME = 'penguin-race-replays-v1';
const IDB_STORE = 'replays';
const MAX_REPLAYS_PER_ACCOUNT = 40;

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function defaultAccount(name = '极地先锋', avatar = 'gentoo', pin = '') {
  return {
    id: makeId('acc'),
    name,
    avatar,
    pin, // Optional 4-digit PIN lock when switching accounts
    createdAt: new Date().toISOString(),
    loadout: {
      species: avatar || 'gentoo',
      gear: 'homing_shards',
      deck: [...RACE_DECK_PRESETS[0].cards],
      presetId: RACE_DECK_PRESETS[0].id,
      mapId: 'blacktide_rift',
      allyAiLevel: 'lv3',
      enemyAiLevel: 'lv2',
    },
    customDecks: [], // [{ id, name, cards: string[6] }]
    stats: { matches: 0, wins: 0, mvps: 0, bestDamage: 0 },
    tutorialDone: false,
    raceQuality: 'ultra',
  };
}

// --- Lightweight Storage Drivers (localStorage + IndexedDB with full in-memory fallback) ---
function createMemoryKV() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function openReplayDB() {
  return new Promise(resolve => {
    try {
      const idb = globalThis.indexedDB;
      if (!idb) return resolve(null);
      const req = idb.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const st = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
          st.createIndex('accountId', 'accountId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function createRaceAccountStore({ storage = null, useIndexedDB = true } = {}) {
  let kv = storage;
  if (!kv) {
    try {
      if (globalThis.localStorage) {
        globalThis.localStorage.setItem('__race_probe__', '1');
        globalThis.localStorage.removeItem('__race_probe__');
        kv = globalThis.localStorage;
      }
    } catch {}
    if (!kv) kv = createMemoryKV();
  }

  // In-memory replay mirror (used when IndexedDB is unavailable, e.g., Node tests / private mode)
  const memReplays = new Map(); // id -> { ...replay, accountId }
  let dbPromise = null;
  function getDB() {
    if (!useIndexedDB) return Promise.resolve(null);
    if (!dbPromise) dbPromise = openReplayDB();
    return dbPromise;
  }

  function loadState() {
    try {
      const raw = kv.getItem(ACCOUNT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
          if (!parsed.accounts.some(a => a.id === parsed.activeId)) parsed.activeId = parsed.accounts[0].id;
          return parsed;
        }
      }
    } catch {}
    const first = defaultAccount('极地先锋', 'gentoo');
    const init = { version: 1, activeId: first.id, accounts: [first] };
    saveState(init);
    return init;
  }

  function saveState(st) {
    try { kv.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(st)); } catch {}
  }

  let state = loadState();

  function listAccounts() {
    return state.accounts.map(a => ({ ...a, stats: { ...a.stats }, customDecks: a.customDecks.map(d => ({ ...d, cards: [...d.cards] })) }));
  }

  function getActiveAccount() {
    let acc = state.accounts.find(a => a.id === state.activeId);
    if (!acc) {
      acc = state.accounts[0] || defaultAccount();
      if (!state.accounts.length) state.accounts.push(acc);
      state.activeId = acc.id;
      saveState(state);
    }
    return acc;
  }

  function createAccount({ name, avatar = 'gentoo', pin = '' }) {
    const cleanName = String(name || '').trim().slice(0, 14) || `企鹅选手${state.accounts.length + 1}`;
    const cleanPin = String(pin || '').replace(/\D/g, '').slice(0, 4);
    const acc = defaultAccount(cleanName, avatar, cleanPin);
    state.accounts.push(acc);
    state.activeId = acc.id;
    saveState(state);
    return acc;
  }

  function switchAccount(accountId, pin = '') {
    const acc = state.accounts.find(a => a.id === accountId);
    if (!acc) return { ok: false, error: '账号不存在' };
    if (acc.pin && String(pin) !== acc.pin) return { ok: false, error: 'PIN 密码不正确' };
    state.activeId = acc.id;
    saveState(state);
    return { ok: true, account: acc };
  }

  function deleteAccount(accountId) {
    if (state.accounts.length <= 1) return { ok: false, error: '至少保留 1 个本地账号' };
    const idx = state.accounts.findIndex(a => a.id === accountId);
    if (idx < 0) return { ok: false, error: '账号不存在' };
    state.accounts.splice(idx, 1);
    if (state.activeId === accountId) state.activeId = state.accounts[0].id;
    saveState(state);
    // Delete the matching IndexedDB records as well, without affecting other players.
    void listReplays(accountId).then(rows=>Promise.all(rows.map(r=>deleteReplay(r.id)))).catch(()=>{});
    // Clean associated in-memory replays
    for (const [rid, rep] of memReplays.entries()) if (rep.accountId === accountId) memReplays.delete(rid);
    return { ok: true };
  }

  function updateLoadout(partial) {
    const acc = getActiveAccount();
    acc.loadout = { ...acc.loadout, ...partial };
    if (partial.deck) acc.loadout.deck = validateDeck(partial.deck);
    saveState(state);
    return acc.loadout;
  }

  function saveCustomDeck(name, cards) {
    const acc = getActiveAccount();
    const cleanName = String(name || '').trim().slice(0, 12) || `我的卡组 ${acc.customDecks.length + 1}`;
    const valid = validateDeck(cards);
    const existing = acc.customDecks.find(d => d.name === cleanName);
    if (existing) {
      existing.cards = valid;
    } else {
      acc.customDecks.push({ id: makeId('deck'), name: cleanName, cards: valid });
      if (acc.customDecks.length > 12) acc.customDecks.shift();
    }
    saveState(state);
    return acc.customDecks;
  }

  function deleteCustomDeck(deckId) {
    const acc = getActiveAccount();
    acc.customDecks = acc.customDecks.filter(d => d.id !== deckId);
    saveState(state);
    return acc.customDecks;
  }

  function recordMatchResult({ won, isMvp, bossDamage }) {
    const acc = getActiveAccount();
    acc.stats.matches++;
    if (won) acc.stats.wins++;
    if (isMvp) acc.stats.mvps++;
    if (bossDamage > acc.stats.bestDamage) acc.stats.bestDamage = Math.round(bossDamage);
    saveState(state);
    return acc.stats;
  }

  function isTutorialDone() {
    return !!getActiveAccount().tutorialDone;
  }

  function setTutorialDone(done = true) {
    const acc = getActiveAccount();
    acc.tutorialDone = !!done;
    saveState(state);
    return acc.tutorialDone;
  }

  function getRaceQuality() {
    const q = getActiveAccount().raceQuality;
    return (q === 'low' || q === 'medium' || q === 'high' || q === 'ultra') ? q : 'ultra';
  }

  function setRaceQuality(q) {
    const clean = (q === 'low' || q === 'medium' || q === 'high' || q === 'ultra') ? q : 'ultra';
    const acc = getActiveAccount();
    acc.raceQuality = clean;
    saveState(state);
    return clean;
  }

  // --- Per-Account Replay Library (IndexedDB + Memory Fallback) ---
  async function saveReplay(replay, accountId = getActiveAccount().id, copy = false) {
    const chk = validateReplayData(replay);
    if (!chk.ok) throw new Error(chk.error);
    const record = { ...replay, accountId, id:copy||!replay.id?makeId('rep'):replay.id };
    memReplays.set(record.id, record);

    const db = await getDB();
    if (db) {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      }).catch(() => {});
    }
    // Enforce cap per account (keep newest MAX_REPLAYS_PER_ACCOUNT)
    const all = await listReplays(accountId);
    if (all.length > MAX_REPLAYS_PER_ACCOUNT) {
      for (const old of all.slice(MAX_REPLAYS_PER_ACCOUNT)) {
        await deleteReplay(old.id);
      }
    }
    return record.id;
  }

  async function listReplays(accountId = getActiveAccount().id) {
    const db = await getDB();
    let rows = [];
    if (db) {
      rows = await new Promise(resolve => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const idx = tx.objectStore(IDB_STORE).index('accountId');
          const req = idx.getAll(accountId);
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => resolve([]);
        } catch { resolve([]); }
      });
    } else {
      rows = [...memReplays.values()].filter(r => r.accountId === accountId);
    }
    // A storage quota failure still leaves an in-memory copy for this session.
    const records=new Map(rows.map(row=>[row.id,row]));
    for(const [id,record] of memReplays)if(record.accountId===accountId)records.set(id,record);
    return [...records.values()]
      .map(r => ({ id: r.id, recordedAt: r.recordedAt, meta: r.meta, highlightCount: r.highlights?.length || 0 }))
      .sort((a, b) => String(b.recordedAt).localeCompare(String(a.recordedAt)));
  }

  async function loadReplay(replayId) {
    if (memReplays.has(replayId)) return memReplays.get(replayId);
    const db = await getDB();
    if (!db) return null;
    return await new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(replayId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }

  async function deleteReplay(replayId) {
    memReplays.delete(replayId);
    const db = await getDB();
    if (!db) return true;
    await new Promise(resolve => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(replayId);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
    return true;
  }

  // Export & Import complete account bundle (profile + custom decks + all replays of that account!)
  async function exportAccountBundle(accountId = getActiveAccount().id) {
    const acc = state.accounts.find(a => a.id === accountId) || getActiveAccount();
    const summaries = await listReplays(acc.id);
    const fullReplays = [];
    for (const s of summaries) {
      const r = await loadReplay(s.id);
      if (r) fullReplays.push(r);
    }
    return {
      format: 'blue-planet-race-account-v1',
      exportedAt: new Date().toISOString(),
      account: { ...acc, pin: '' }, // Strip PIN on export for smooth portability
      replays: fullReplays,
    };
  }

  async function importAccountBundle(bundle) {
    if (!bundle || bundle.format !== 'blue-planet-race-account-v1' || !bundle.account) {
      return { ok: false, error: '无效的账号备份文件' };
    }
    const src = bundle.account;
    const species = id=>RACE_PENGUINS.some(p=>p.id===id)?id:'gentoo';
    const acc = defaultAccount(String(src.name || '导入账号').slice(0,14), species(src.avatar), '');
    if (src.loadout) {
      const {gear, deck, presetId, mapId, allyAiLevel, enemyAiLevel} = src.loadout;
      acc.loadout.species=species(src.loadout.species);
      if(RACE_GEARS.some(g=>g.id===gear))acc.loadout.gear=gear;
      if(RACE_DECK_PRESETS.some(d=>d.id===presetId))acc.loadout.presetId=presetId;
      if(mapId==='random'||RACE_MAPS.some(m=>m.id===mapId))acc.loadout.mapId=mapId;
      if(/^lv[1-5]$/.test(allyAiLevel))acc.loadout.allyAiLevel=allyAiLevel;
      if(/^lv[1-5]$/.test(enemyAiLevel))acc.loadout.enemyAiLevel=enemyAiLevel;
      acc.loadout.deck=validateDeck(deck);
    }
    if (Array.isArray(src.customDecks)) {
      acc.customDecks = src.customDecks.filter(d=>d&&typeof d==='object').slice(0, 12).map(d => ({
        id: makeId('deck'), name: String(d.name || '导入卡组').slice(0, 12), cards: validateDeck(d.cards),
      }));
    }
    if (src.stats) for(const key of Object.keys(acc.stats)){
      if(Number.isFinite(src.stats[key]))acc.stats[key]=Math.max(0,Math.trunc(src.stats[key]));
    }
    if (typeof src.tutorialDone === 'boolean') acc.tutorialDone = src.tutorialDone;
    if (src.raceQuality === 'low' || src.raceQuality === 'medium' || src.raceQuality === 'high' || src.raceQuality === 'ultra') acc.raceQuality = src.raceQuality;
    state.accounts.push(acc);
    state.activeId = acc.id;
    saveState(state);

    let importedReplays = 0;
    if (Array.isArray(bundle.replays)) {
      for (const rep of bundle.replays.slice(0, MAX_REPLAYS_PER_ACCOUNT)) {
        if (validateReplayData(rep).ok) {
          await saveReplay({ ...rep, id: makeId('rep') }, acc.id);
          importedReplays++;
        }
      }
    }
    return { ok: true, account: acc, importedReplays };
  }

  return {
    listAccounts,
    getActiveAccount,
    createAccount,
    switchAccount,
    deleteAccount,
    updateLoadout,
    saveCustomDeck,
    deleteCustomDeck,
    recordMatchResult,
    isTutorialDone,
    setTutorialDone,
    getRaceQuality,
    setRaceQuality,
    saveReplay,
    listReplays,
    loadReplay,
    deleteReplay,
    exportAccountBundle,
    importAccountBundle,
  };
}
