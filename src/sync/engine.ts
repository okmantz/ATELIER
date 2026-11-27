import type { Table } from 'dexie';
import type { AtelierDB, OutboxRow, SyncTable } from '../storage/database';
import type { ImageRecord } from '../types';
import { blobToBytes, fitForCloud } from './blob';
import type { CloudStore, RemoteBatch, RemoteDoc, SyncStatus } from './types';

/** Upload order: pictures first, so a garment never reaches the cloud before its image does. */
export const SYNC_TABLES: SyncTable[] = ['images', 'garments', 'scenes', 'outfits', 'calendarEntries', 'settings'];
const PRIORITY: Record<SyncTable, number> = { images: 0, garments: 1, scenes: 2, outfits: 3, calendarEntries: 4, settings: 5 };

interface ImageMeta {
  kind: ImageRecord['kind'];
  mime: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface EngineOptions {
  /** Shrinks big pictures so they fit a cloud document. Tests pass an identity function. */
  prepareBlob?: (b: Blob) => Promise<Blob>;
  isOnline?: () => boolean;
  retryMs?: number;
  onStatus?: (s: SyncStatus) => void;
  now?: () => string;
}

type AnyTable = Table<any, string>;

/**
 * Local-first sync between one account's IndexedDB and the cloud.
 *
 *  - Every local write is noticed (Dexie hooks) and queued in the `outbox`; the queue survives refreshes
 *    and being offline, and is retried until it succeeds.
 *  - Cloud changes (from this or another device) are applied locally unless this device has a newer,
 *    not-yet-uploaded change for the same record. Last writer wins.
 *  - Deletes travel as tombstones so a deleted piece cannot come back from another device.
 *  - On start-up anything that exists locally but not in the cloud (first sign-in, legacy data) is uploaded.
 */
export class SyncEngine {
  private readonly prepare: (b: Blob) => Promise<Blob>;
  private readonly online: () => boolean;
  private readonly retryMs: number;
  private readonly now: () => string;
  private readonly onStatus?: (s: SyncStatus) => void;

  private status: SyncStatus = { state: 'off', pending: 0 };
  private started = false;
  private stopped = false;
  private unsubs: (() => void)[] = [];
  private remote = new Set<string>();
  private seen: Record<SyncTable, Set<string>> = { images: new Set(), garments: new Set(), scenes: new Set(), outfits: new Set(), calendarEntries: new Set(), settings: new Set() };
  private scanned = new Set<SyncTable>();
  private chain: Promise<unknown> = Promise.resolve();
  private pumping: Promise<void> | null = null;
  private pumpAgain = false;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private hookCleanup: (() => void)[] = [];
  private downloads: { id: string; meta: ImageMeta; ts: string }[] = [];
  private downloading = false;
  private listeners: (() => void)[] = [];

  constructor(
    private readonly db: AtelierDB,
    private readonly store: CloudStore,
    opts: EngineOptions = {},
  ) {
    this.prepare = opts.prepareBlob ?? fitForCloud;
    this.online = opts.isOnline ?? (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
    this.retryMs = opts.retryMs ?? 15000;
    this.now = opts.now ?? (() => new Date().toISOString());
    this.onStatus = opts.onStatus;
  }

  private table(t: SyncTable): AnyTable {
    return (this.db as unknown as Record<SyncTable, AnyTable>)[t];
  }

  getStatus(): SyncStatus {
    return this.status;
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.setStatus({ state: 'syncing' });
    this.attachHooks();
    for (const t of SYNC_TABLES) {
      this.unsubs.push(
        this.store.subscribe(
          t,
          (batch) => this.enqueueApply(t, batch),
          (e) => this.fail(e),
        ),
      );
    }
    if (typeof window !== 'undefined') {
      const on = () => void this.pump();
      const off = () => this.setStatus({ state: 'offline' });
      window.addEventListener('online', on);
      window.addEventListener('offline', off);
      this.listeners.push(
        () => window.removeEventListener('online', on),
        () => window.removeEventListener('offline', off),
      );
    }
    void this.pump();
  }

  stop(): void {
    this.stopped = true;
    for (const u of this.unsubs) u();
    this.unsubs = [];
    this.hookCleanup.forEach((c) => c());
    this.hookCleanup = [];
    this.listeners.forEach((c) => c());
    this.listeners = [];
    if (this.retryTimer) clearTimeout(this.retryTimer);
  }

  /** Try to upload everything that is waiting. Resolves when done (or after `timeoutMs`). Returns the number still pending. */
  async flush(timeoutMs = 8000): Promise<number> {
    await Promise.race([this.pump(), new Promise((r) => setTimeout(r, timeoutMs))]);
    return this.db.outbox.count().catch(() => 0);
  }

  /** Make sure every local record is in the cloud (used by "Sync now"). */
  async syncNow(): Promise<void> {
    for (const t of SYNC_TABLES) await this.scanLocal(t, true);
    await this.pump();
  }

  // -----------------------------------------------------------------------------------------
  // noticing local changes
  // -----------------------------------------------------------------------------------------

  private attachHooks(): void {
    for (const t of SYNC_TABLES) {
      const table = this.table(t);
      const track = (primKey: unknown, trans: { on: (e: string, fn: () => void) => void }, op: 'put' | 'delete') => {
        if (typeof primKey !== 'string') return;
        if (this.remote.has(`${t}:${primKey}`)) return;
        trans.on('complete', () => void this.enqueue(t, primKey, op));
      };
      const creating = (primKey: unknown, _obj: unknown, trans: any) => {
        track(primKey, trans, 'put');
      };
      const updating = (_mods: unknown, primKey: unknown, _obj: unknown, trans: any) => {
        track(primKey, trans, 'put');
      };
      const deleting = (primKey: unknown, _obj: unknown, trans: any) => {
        track(primKey, trans, 'delete');
      };
      table.hook('creating', creating as never);
      table.hook('updating', updating as never);
      table.hook('deleting', deleting as never);
      this.hookCleanup.push(() => {
        table.hook('creating').unsubscribe(creating as never);
        table.hook('updating').unsubscribe(updating as never);
        table.hook('deleting').unsubscribe(deleting as never);
      });
    }
  }

  private async enqueue(table: SyncTable, id: string, op: 'put' | 'delete'): Promise<void> {
    if (this.stopped) return;
    try {
      await this.db.outbox.put({ key: `${table}:${id}`, table, id, op, ts: this.now() });
    } catch {
      return; // database closed (signed out) — the start-up scan will catch it next time
    }
    void this.pump();
  }

  // -----------------------------------------------------------------------------------------
  // uploading
  // -----------------------------------------------------------------------------------------

  pump(): Promise<void> {
    if (this.stopped) return Promise.resolve();
    if (this.pumping) {
      this.pumpAgain = true;
      return this.pumping;
    }
    this.pumping = this.runPump().finally(() => {
      this.pumping = null;
      if (this.pumpAgain && !this.stopped) {
        this.pumpAgain = false;
        void this.pump();
      }
    });
    return this.pumping;
  }

  private async runPump(): Promise<void> {
    try {
      if (!this.online()) {
        await this.refreshPending();
        this.setStatus({ state: 'offline' });
        return;
      }
      for (;;) {
        if (this.stopped) return;
        const rows = (await this.db.outbox.toArray()).sort((a, b) => PRIORITY[a.table] - PRIORITY[b.table] || (a.ts < b.ts ? -1 : 1));
        let progressed = false;
        for (const row of rows) {
          if (this.stopped) return;
          const r = await this.push(row);
          if (r === 'done') progressed = true;
        }
        await this.refreshPending();
        if (!progressed) break;
      }
      const pending = await this.db.outbox.count();
      this.setStatus({ state: 'synced', pending, lastSync: this.now(), error: undefined });
    } catch (e) {
      this.fail(e);
    }
  }

  private async push(row: OutboxRow): Promise<'done' | 'deferred'> {
    const { table, id } = row;
    const t = this.table(table);
    const rec = await t.get(id);
    const gone = row.op === 'delete' || !rec;
    let neverSynced = false;
    if (gone) {
      const known = await this.db.syncState.get(row.key);
      neverSynced = !known;
      if (known) {
        await this.store.deleteDoc(table, id, row.ts);
        if (table === 'images') await this.store.deleteBlob(id).catch(() => undefined);
      }
    } else if (table === 'images') {
      const img = rec as ImageRecord;
      const blob = await this.prepare(img.blob);
      await this.store.putBlob(id, await blobToBytes(blob));
      const meta: ImageMeta = { kind: img.kind, mime: blob.type || img.mime, width: img.width, height: img.height, createdAt: img.createdAt };
      await this.store.putDoc('images', id, row.ts, meta);
    } else if (table === 'garments' && (rec as { pending?: string }).pending) {
      return 'deferred'; // still showing its instant preview — upload the finished picture instead
    } else if (table === 'settings') {
      await this.store.putDoc('settings', id, row.ts, { value: (rec as { value: unknown }).value });
    } else {
      await this.store.putDoc(table, id, row.ts, JSON.parse(JSON.stringify(rec)));
    }
    // Only clear the queue entry if nothing newer was queued while we were uploading.
    await this.db.transaction('rw', this.db.outbox, this.db.syncState, async () => {
      const cur = await this.db.outbox.get(row.key);
      if (cur && cur.ts === row.ts) await this.db.outbox.delete(row.key);
      if (!neverSynced) await this.db.syncState.put({ key: row.key, ts: row.ts });
    });
    return 'done';
  }

  private scheduleRetry(): void {
    if (this.retryTimer || this.stopped) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      void this.pump();
      void this.drainDownloads();
    }, this.retryMs);
  }

  // -----------------------------------------------------------------------------------------
  // applying cloud changes
  // -----------------------------------------------------------------------------------------

  private enqueueApply(table: SyncTable, batch: RemoteBatch): void {
    this.chain = this.chain.then(() => this.apply(table, batch)).catch((e) => this.fail(e));
  }

  private async withRemote<T>(key: string, fn: () => Promise<T>): Promise<T> {
    this.remote.add(key);
    try {
      return await fn();
    } finally {
      this.remote.delete(key);
    }
  }

  private async apply(table: SyncTable, batch: RemoteBatch): Promise<void> {
    if (this.stopped) return;
    for (const d of batch.docs) this.seen[table].add(d.id);
    for (const doc of batch.docs) {
      const key = `${table}:${doc.id}`;
      if (await this.db.outbox.get(key)) continue; // this device has a newer change waiting to upload
      const known = (await this.db.syncState.get(key))?.ts;
      if (known && doc.ts <= known) continue;
      await this.applyDoc(table, doc, key);
    }
    if (!batch.fromCache && !this.scanned.has(table)) {
      this.scanned.add(table);
      await this.scanLocal(table);
    }
    await this.refreshPending();
    if (this.status.state === 'syncing' && !this.pumping) this.setStatus({ state: 'synced', lastSync: this.now() });
  }

  private async applyDoc(table: SyncTable, doc: RemoteDoc, key: string): Promise<void> {
    const t = this.table(table);
    if (doc.deleted) {
      await this.withRemote(key, () => t.delete(doc.id));
      await this.db.syncState.put({ key, ts: doc.ts });
      return;
    }
    if (table === 'images') {
      const have = await this.db.images.get(doc.id);
      if (have) {
        await this.db.syncState.put({ key, ts: doc.ts });
      } else {
        this.downloads.push({ id: doc.id, meta: doc.data as ImageMeta, ts: doc.ts });
        void this.drainDownloads();
      }
      return;
    }
    if (table === 'settings') {
      await this.withRemote(key, () => t.put({ key: doc.id, value: (doc.data as { value: unknown }).value }));
    } else {
      await this.withRemote(key, () => t.put(doc.data as never));
    }
    await this.db.syncState.put({ key, ts: doc.ts });
  }

  private async drainDownloads(): Promise<void> {
    if (this.downloading) return;
    this.downloading = true;
    try {
      const rank = (k: string) => (k === 'thumb' ? 0 : k === 'scene' ? 1 : 2);
      let failed = false;
      while (this.downloads.length && !this.stopped) {
        this.downloads.sort((a, b) => rank(a.meta.kind) - rank(b.meta.kind));
        const batch = this.downloads.splice(0, 3);
        await Promise.all(
          batch.map(async (item) => {
            try {
              const bytes = await this.store.getBlob(item.id);
              if (!bytes) throw new Error('picture not uploaded yet');
              const key = `images:${item.id}`;
              if (await this.db.outbox.get(key)) return;
              const rec: ImageRecord = {
                id: item.id,
                kind: item.meta.kind,
                mime: item.meta.mime,
                width: item.meta.width,
                height: item.meta.height,
                createdAt: item.meta.createdAt,
                blob: new Blob([bytes as BlobPart], { type: item.meta.mime }),
              };
              await this.withRemote(key, () => this.db.images.put(rec));
              await this.db.syncState.put({ key, ts: item.ts });
            } catch {
              failed = true;
              this.downloads.push(item);
              this.scheduleRetry();
            }
          }),
        );
        if (failed) break; // failed ones wait for the retry timer
      }
    } finally {
      this.downloading = false;
    }
  }

  /** Queue anything that exists here but the cloud has never seen. */
  private async scanLocal(table: SyncTable, force = false): Promise<void> {
    const ids = (await this.table(table).toCollection().primaryKeys()) as string[];
    for (const id of ids) {
      if (!force && this.seen[table].has(id)) continue;
      const key = `${table}:${id}`;
      if (force) {
        const known = await this.db.syncState.get(key);
        if (known) continue;
      }
      if (await this.db.outbox.get(key)) continue;
      await this.db.outbox.put({ key, table, id, op: 'put', ts: this.now() });
    }
    void this.pump();
  }

  // -----------------------------------------------------------------------------------------
  // status
  // -----------------------------------------------------------------------------------------

  private async refreshPending(): Promise<void> {
    const pending = await this.db.outbox.count().catch(() => 0);
    this.setStatus({ pending });
  }

  private fail(e: unknown): void {
    if (this.stopped) return;
    const err = e as { code?: string; message?: string };
    const offline = !this.online() || /unavailable|network|offline|failed to fetch/i.test(`${err.code ?? ''} ${err.message ?? ''}`);
    this.scheduleRetry();
    if (offline) this.setStatus({ state: 'offline' });
    else if (err.code === 'permission-denied') this.setStatus({ state: 'error', error: 'The cloud refused the save. Check the Firestore security rules (see the README).' });
    else this.setStatus({ state: 'error', error: err.message ?? 'Sync problem' });
  }

  private setStatus(patch: Partial<SyncStatus>): void {
    this.status = { ...this.status, ...patch };
    this.onStatus?.(this.status);
  }
}
