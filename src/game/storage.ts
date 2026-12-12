import { HEROES } from './catalog';
import { MatchState, PlayerState } from './types';

const DB_NAME = 'hero_ascent_db';
const DB_VERSION = 1;
const STORE_NAME = 'saved_matches';
const ACTIVE_MATCH_KEY = 'active_match';
const FALLBACK_LS_KEY = 'hero_ascent_saved_match_fallback_v1';

export interface SavedMatchSnapshot {
  match: MatchState;
  diceValues: [number, number];
  rollCounts: [number, number];
  flipP2Tabletop: boolean;
  savedAt: number;
}

function normalizePlayer(p: PlayerState): PlayerState {
  return {
    ...p,
    attackCooldownTurns:
      typeof p.attackCooldownTurns === 'number' && p.attackCooldownTurns >= 0
        ? p.attackCooldownTurns
        : 0,
  };
}

function normalizeSnapshot(raw: SavedMatchSnapshot): SavedMatchSnapshot | null {
  if (!raw || !raw.match || !Array.isArray(raw.match.players) || raw.match.players.length !== 2) {
    return null;
  }
  const [p0, p1] = raw.match.players;
  if (!(p0.heroId in HEROES) || !(p1.heroId in HEROES)) {
    return null;
  }
  if (raw.match.phase === 'victory') {
    return null;
  }

  // Never resume stuck in a transient 'animating' state
  const safePhase = raw.match.phase === 'animating' ? 'pre_roll' : raw.match.phase;

  return {
    match: {
      ...raw.match,
      diceModesEnabled: raw.match.diceModesEnabled === true,
      phase: safePhase,
      players: [normalizePlayer(p0), normalizePlayer(p1)],
    },
    diceValues:
      Array.isArray(raw.diceValues) && raw.diceValues.length === 2
        ? [raw.diceValues[0], raw.diceValues[1]]
        : [6, 6],
    rollCounts:
      Array.isArray(raw.rollCounts) && raw.rollCounts.length === 2
        ? [raw.rollCounts[0], raw.rollCounts[1]]
        : [0, 0],
    flipP2Tabletop: Boolean(raw.flipP2Tabletop),
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveMatchToIndexedDB(snapshot: SavedMatchSnapshot): Promise<void> {
  const normalized = normalizeSnapshot(snapshot);
  if (!normalized) return;

  const db = await openDatabase();
  if (!db) {
    try {
      localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(normalized, ACTIVE_MATCH_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadMatchFromIndexedDB(): Promise<SavedMatchSnapshot | null> {
  const db = await openDatabase();
  if (!db) {
    try {
      const raw = localStorage.getItem(FALLBACK_LS_KEY);
      if (!raw) return null;
      return normalizeSnapshot(JSON.parse(raw) as SavedMatchSnapshot);
    } catch {
      return null;
    }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_MATCH_KEY);
      req.onsuccess = () => {
        const result = req.result as SavedMatchSnapshot | undefined;
        db.close();
        resolve(result ? normalizeSnapshot(result) : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearSavedMatchFromIndexedDB(): Promise<void> {
  try {
    localStorage.removeItem(FALLBACK_LS_KEY);
  } catch {
    // ignore
  }

  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(ACTIVE_MATCH_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
