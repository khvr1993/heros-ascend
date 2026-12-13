import { ATTACK_COOLDOWN_TURNS, HEROES, MAX_XP } from './catalog';
import { GameMode, HeroId, MatchState, PlayerState } from './types';

const DB_NAME = 'hero_ascent_db';
const DB_VERSION = 1;
const STORE_NAME = 'game_saves';
const ACTIVE_SAVE_KEY = 'active_match';
export const SAVE_SCHEMA_VERSION = 3;

export interface SavedMatchSnapshot {
  id: string;
  schemaVersion?: number;
  savedAt: number;
  match: MatchState;
  p1Hero: HeroId;
  p2Hero: HeroId;
  gameMode: GameMode;
  diceModesEnabled: boolean;
  flipP2Tabletop: boolean;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

function getDatabase(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = openDatabase()
      .then((db) => {
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        return db;
      })
      .catch((err) => {
        dbPromise = null;
        throw err;
      });
  }
  return dbPromise;
}

function isValidHeroId(val: unknown): val is HeroId {
  return typeof val === 'string' && val in HEROES;
}

function normalizePlayer(raw: Partial<PlayerState>, fallbackIndex: 0 | 1): PlayerState | null {
  if (!raw || !isValidHeroId(raw.heroId)) return null;
  const hero = HEROES[raw.heroId];
  const maxHp =
    typeof raw.maxHp === 'number' ? Math.max(1, Math.min(hero.maxHp, raw.maxHp)) : hero.maxHp;
  return {
    index: raw.index === 1 ? 1 : fallbackIndex,
    heroId: raw.heroId,
    name: typeof raw.name === 'string' ? raw.name : hero.name,
    isAI: Boolean(raw.isAI),
    tile: typeof raw.tile === 'number' ? Math.max(1, Math.min(100, Math.round(raw.tile))) : 1,
    hp: typeof raw.hp === 'number' ? Math.max(0, Math.min(maxHp, raw.hp)) : maxHp,
    maxHp,
    xp: typeof raw.xp === 'number' ? Math.max(0, Math.min(MAX_XP, raw.xp)) : 0,
    maxXp: MAX_XP,
    attackCooldown:
      typeof raw.attackCooldown === 'number'
        ? Math.max(0, Math.min(ATTACK_COOLDOWN_TURNS, raw.attackCooldown))
        : 0,
    skipTurns: typeof raw.skipTurns === 'number' ? Math.max(0, raw.skipTurns) : 0,
    signatureUsed: Boolean(raw.signatureUsed),
    damageDealt: typeof raw.damageDealt === 'number' ? raw.damageDealt : 0,
    attacksLanded: typeof raw.attacksLanded === 'number' ? raw.attacksLanded : 0,
    boostsTriggered: typeof raw.boostsTriggered === 'number' ? raw.boostsTriggered : 0,
    collapses: typeof raw.collapses === 'number' ? raw.collapses : 0,
  };
}

/**
 * Pure snapshot migrator: upgrades legacy v1/v2/unversioned saved matches to schema v3
 * while safely rejecting corrupted or unrecognized future snapshots.
 */
export function migrateMatchSnapshot(raw: unknown): SavedMatchSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<SavedMatchSnapshot> & {
    match?: Partial<MatchState> & { players?: unknown[] };
  };

  const version = candidate.schemaVersion;
  if (version !== undefined) {
    if (
      typeof version !== 'number' ||
      !Number.isInteger(version) ||
      version < 1 ||
      version > SAVE_SCHEMA_VERSION
    ) {
      return null;
    }
  }

  if (!candidate.match || !Array.isArray(candidate.match.players) || candidate.match.players.length !== 2) {
    return null;
  }

  const p1 = normalizePlayer(candidate.match.players[0] as Partial<PlayerState>, 0);
  const p2 = normalizePlayer(candidate.match.players[1] as Partial<PlayerState>, 1);
  if (!p1 || !p2) return null;

  const p1Hero: HeroId = isValidHeroId(candidate.p1Hero) ? candidate.p1Hero : p1.heroId;
  const p2Hero: HeroId = isValidHeroId(candidate.p2Hero) ? candidate.p2Hero : p2.heroId;
  const gameMode: GameMode =
    candidate.gameMode === 'pvp' || candidate.match.mode === 'pvp' ? 'pvp' : 'ai';
  const diceModesEnabled = Boolean(
    candidate.diceModesEnabled ?? candidate.match.diceModesEnabled ?? false
  );

  // The saved player flags are not authoritative: a legacy AI save can lose `isAI`.
  // `gameMode` is the source of truth for who the AI controls.
  p1.isAI = false;
  p2.isAI = gameMode === 'ai';

  const normalizedMatch: MatchState = {
    mode: candidate.match.mode === 'pvp' ? 'pvp' : gameMode,
    diceModesEnabled,
    turnNumber:
      typeof candidate.match.turnNumber === 'number' && candidate.match.turnNumber >= 1
        ? Math.round(candidate.match.turnNumber)
        : 1,
    activePlayerIndex: candidate.match.activePlayerIndex === 1 ? 1 : 0,
    turnHasRolled: Boolean(candidate.match.turnHasRolled),
    phase: candidate.match.phase === 'victory' ? 'victory' : 'idle',
    players: [p1, p2],
    selectedDiceMode:
      diceModesEnabled &&
      (candidate.match.selectedDiceMode === 'dash' ||
        candidate.match.selectedDiceMode === 'precision')
        ? candidate.match.selectedDiceMode
        : 'standard',
    lastRoll: candidate.match.lastRoll ?? null,
    lastEventBanner: candidate.match.lastEventBanner ?? null,
    lastAttackOutcome: null,
    winnerIndex:
      candidate.match.winnerIndex === 0 || candidate.match.winnerIndex === 1
        ? candidate.match.winnerIndex
        : null,
    logs: Array.isArray(candidate.match.logs) ? candidate.match.logs : [],
  };

  return {
    id: ACTIVE_SAVE_KEY,
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt: typeof candidate.savedAt === 'number' ? candidate.savedAt : Date.now(),
    match: normalizedMatch,
    p1Hero,
    p2Hero,
    gameMode,
    diceModesEnabled,
    flipP2Tabletop: Boolean(candidate.flipP2Tabletop),
  };
}

function normalizeSnapshot(raw: unknown): SavedMatchSnapshot | null {
  return migrateMatchSnapshot(raw);
}

let writeQueue: Promise<void> = Promise.resolve();

export function saveMatchProgress(
  snapshot: Omit<SavedMatchSnapshot, 'id' | 'savedAt' | 'schemaVersion'>
): Promise<void> {
  if (!isIndexedDbAvailable()) return Promise.resolve();

  writeQueue = writeQueue.then(async () => {
    try {
      const db = await getDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const record: SavedMatchSnapshot = {
          id: ACTIVE_SAVE_KEY,
          schemaVersion: SAVE_SCHEMA_VERSION,
          savedAt: Date.now(),
          ...snapshot,
        };
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to save match snapshot.'));
      });
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  });

  return writeQueue;
}

export async function loadMatchProgress(): Promise<SavedMatchSnapshot | null> {
  if (!isIndexedDbAvailable()) return null;
  try {
    await writeQueue;
    const db = await getDatabase();
    return await new Promise<SavedMatchSnapshot | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_SAVE_KEY);
      req.onsuccess = () => resolve(normalizeSnapshot(req.result));
      req.onerror = () => reject(req.error ?? new Error('Failed to load match snapshot.'));
    });
  } catch {
    return null;
  }
}

export function clearMatchProgress(): Promise<void> {
  if (!isIndexedDbAvailable()) return Promise.resolve();

  writeQueue = writeQueue.then(async () => {
    try {
      const db = await getDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(ACTIVE_SAVE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to clear match snapshot.'));
      });
    } catch {
      // Ignore storage deletion errors gracefully
    }
  });

  return writeQueue;
}
