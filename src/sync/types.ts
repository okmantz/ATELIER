import type { SyncTable } from '../storage/database';

export type { SyncTable };

/** One record as the cloud stores it. `ts` is the time of the last change; deleted records stay behind as tombstones. */
export interface RemoteDoc {
  id: string;
  ts: string;
  deleted?: boolean;
  /** JSON-serialisable record (absent on tombstones). */
  data?: unknown;
}

export interface RemoteBatch {
  docs: RemoteDoc[];
  /** True while the data only comes from a local cache, i.e. the server has not been heard from yet. */
  fromCache: boolean;
}

/**
 * The only thing the sync engine knows about the cloud. Firebase implements it for real;
 * tests and the offline demo use in-memory versions.
 */
export interface CloudStore {
  subscribe(table: SyncTable, onBatch: (b: RemoteBatch) => void, onError: (e: Error) => void): () => void;
  putDoc(table: SyncTable, id: string, ts: string, data: unknown): Promise<void>;
  deleteDoc(table: SyncTable, id: string, ts: string): Promise<void>;
  putBlob(id: string, bytes: Uint8Array): Promise<void>;
  getBlob(id: string): Promise<Uint8Array | undefined>;
  deleteBlob(id: string): Promise<void>;
}

export interface SyncStatus {
  state: 'off' | 'syncing' | 'synced' | 'offline' | 'error';
  /** Local changes still waiting to be uploaded. */
  pending: number;
  lastSync?: string;
  error?: string;
}
