import Dexie, { type Table } from 'dexie';
import type { CalendarEntry, Garment, ImageRecord, OutfitScene, SavedOutfit } from '../types';

export type SyncTable = 'garments' | 'images' | 'outfits' | 'scenes' | 'calendarEntries' | 'settings';

/** A change that still has to be uploaded to the account's cloud copy. */
export interface OutboxRow {
  key: string; // `${table}:${id}`
  table: SyncTable;
  id: string;
  op: 'put' | 'delete';
  ts: string;
}

/** The last cloud version this device has seen (or written) for a record. */
export interface SyncStateRow {
  key: string; // `${table}:${id}`
  ts: string;
}

export class AtelierDB extends Dexie {
  garments!: Table<Garment, string>;
  images!: Table<ImageRecord, string>;
  outfits!: Table<SavedOutfit, string>;
  scenes!: Table<OutfitScene, string>;
  calendarEntries!: Table<CalendarEntry, string>;
  settings!: Table<{ key: string; value: unknown }, string>;
  outbox!: Table<OutboxRow, string>;
  syncState!: Table<SyncStateRow, string>;

  constructor(name = 'atelier') {
    super(name);
    // Only index fields we query by. Booleans are not valid IndexedDB keys, so they are filtered in memory.
    this.version(1).stores({
      garments: 'id, category, status, gender, primaryColor, createdAt, updatedAt',
      images: 'id, kind',
      outfits: 'id, createdAt',
      scenes: 'id, updatedAt',
      calendarEntries: 'id, date',
      settings: 'key',
    });
    // v2: bookkeeping for cloud sync (what still needs uploading, and what the cloud already has).
    this.version(2).stores({
      outbox: 'key, table',
      syncState: 'key',
    });
  }
}

/** Database used when nobody is signed in (and by every version before accounts existed). */
export const LEGACY_DB_NAME = 'atelier';

/** Every signed-in account gets its own database, so wardrobes can never mix. */
export const accountDbName = (uid: string) => `atelier-u-${uid}`;

/**
 * The active database. It is a live binding: `openDatabase` swaps it when the account changes, and the
 * app tree is re-mounted (keyed by database name) so nothing keeps a handle on the old one.
 */
export let db = new AtelierDB();

/** Makes an already-constructed database the active one without closing the previous one (tests, multi-device simulations). */
export function useDatabase(next: AtelierDB): AtelierDB {
  db = next;
  return db;
}

export function openDatabase(name: string): AtelierDB {
  if (db.name === name) return db;
  db.close();
  db = new AtelierDB(name);
  return db;
}

export function uid(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const nowIso = () => new Date().toISOString();

export const todayKey = (d = new Date()) => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export function friendlyStorageError(e: unknown): Error {
  const name = (e as { name?: string })?.name;
  if (name === 'QuotaExceededError' || /quota/i.test(String((e as Error)?.message))) {
    return new Error('Your device is out of storage. Export a backup, then free some space or archive items.');
  }
  return e instanceof Error ? e : new Error('Storage error');
}

export async function estimateStorage(): Promise<{ usage: number; quota: number } | null> {
  try {
    if (navigator.storage?.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      return { usage, quota };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}
