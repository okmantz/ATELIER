import type { SyncTable } from '../src/storage/database';
import type { CloudStore, RemoteBatch, RemoteDoc } from '../src/sync/types';

/** In-memory stand-in for the cloud, shared by several "devices". */
export class FakeCloud {
  docs: Record<string, Map<string, RemoteDoc>> = {};
  blobs = new Map<string, Uint8Array>();
  subs: { table: SyncTable; cb: (b: RemoteBatch) => void }[] = [];
  offline = false;
  writes = 0;

  private tbl(t: string) {
    return (this.docs[t] ??= new Map());
  }

  store(): CloudStore {
    const self = this;
    return {
      subscribe(table, cb) {
        const sub = { table, cb };
        self.subs.push(sub);
        queueMicrotask(() => cb({ docs: [...self.tbl(table).values()], fromCache: false }));
        return () => {
          self.subs = self.subs.filter((s) => s !== sub);
        };
      },
      async putDoc(table, id, ts, data) {
        if (self.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        self.writes++;
        const doc = { id, ts, data: JSON.parse(JSON.stringify(data)) };
        self.tbl(table).set(id, doc);
        self.emit(table, doc);
      },
      async deleteDoc(table, id, ts) {
        if (self.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        const doc = { id, ts, deleted: true };
        self.tbl(table).set(id, doc);
        self.emit(table, doc);
      },
      async putBlob(id, bytes) {
        if (self.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        self.blobs.set(id, bytes);
      },
      async getBlob(id) {
        return self.blobs.get(id);
      },
      async deleteBlob(id) {
        self.blobs.delete(id);
      },
    };
  }

  private emit(table: SyncTable, doc: RemoteDoc) {
    for (const s of this.subs) if (s.table === table) queueMicrotask(() => s.cb({ docs: [doc], fromCache: false }));
  }
}

export const settle = async (ms = 60) => {
  await new Promise((r) => setTimeout(r, ms));
};
