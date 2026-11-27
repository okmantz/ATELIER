import Dexie from 'dexie';
import { AtelierDB, LEGACY_DB_NAME } from '../storage/database';

const CLAIM_KEY = 'atelier-legacy-claimed';

export interface LegacySummary {
  garments: number;
}

/** Wardrobe data from before accounts existed (or from "this device only" mode) that nobody has claimed yet. */
export async function peekLegacy(): Promise<LegacySummary | null> {
  try {
    if (localStorage.getItem(CLAIM_KEY)) return null;
    if (!(await Dexie.exists(LEGACY_DB_NAME))) return null;
    const legacy = new AtelierDB(LEGACY_DB_NAME);
    try {
      const garments = await legacy.garments.count();
      return garments > 0 ? { garments } : null;
    } finally {
      legacy.close();
    }
  } catch {
    return null;
  }
}

/**
 * Copies a pre-account wardrobe into an account database (once per browser). Because the account's sync
 * engine is already running, the copied records are queued for upload automatically.
 */
export async function claimLegacy(target: AtelierDB, uid: string): Promise<number> {
  const found = await peekLegacy();
  if (!found) return 0;
  const legacy = new AtelierDB(LEGACY_DB_NAME);
  try {
    const [images, garments, scenes, outfits, calendarEntries, settings] = await Promise.all([
      legacy.images.toArray(),
      legacy.garments.toArray(),
      legacy.scenes.toArray(),
      legacy.outfits.toArray(),
      legacy.calendarEntries.toArray(),
      legacy.settings.toArray(),
    ]);
    // Never overwrite something the account already has.
    const missing = async <T extends { id: string }>(table: { bulkGet(k: string[]): Promise<(T | undefined)[]> }, rows: T[]) => {
      const have = await table.bulkGet(rows.map((r) => r.id));
      return rows.filter((_, i) => !have[i]);
    };
    await target.images.bulkPut(await missing(target.images, images));
    await target.garments.bulkPut(await missing(target.garments, garments));
    await target.scenes.bulkPut(await missing(target.scenes, scenes));
    await target.outfits.bulkPut(await missing(target.outfits, outfits));
    await target.calendarEntries.bulkPut(await missing(target.calendarEntries, calendarEntries));
    if (!(await target.settings.get('app'))) {
      const s = settings.find((r) => r.key === 'app');
      if (s) await target.settings.put(s);
    }
    try {
      localStorage.setItem(CLAIM_KEY, uid);
    } catch {
      /* private mode */
    }
    return garments.length;
  } finally {
    legacy.close();
  }
}
