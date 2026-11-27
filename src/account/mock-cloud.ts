import Dexie, { type Table } from 'dexie';
import type { SyncTable } from '../storage/database';
import type { CloudStore, RemoteBatch, RemoteDoc } from '../sync/types';
import type { AccountUser, CloudBackend } from './types';

/**
 * A fake "cloud" that lives in this browser. It is only compiled into test builds
 * (VITE_MOCK_CLOUD=1) and exists so the sign-in, sync and recovery flows can be tested end-to-end
 * without a Firebase project. It is never part of the production bundle.
 */
class MockDB extends Dexie {
  docs!: Table<{ path: string; uid: string; table: string; id: string; doc: RemoteDoc }, string>;
  blobs!: Table<{ path: string; bytes: Uint8Array }, string>;
  constructor() {
    super('mock-cloud');
    this.version(1).stores({ docs: 'path, uid, table', blobs: 'path' });
  }
}

const SESSION = 'mock-cloud-session';
const USERS = 'mock-cloud-users';

export function createMockBackend(): CloudBackend {
  const db = new MockDB();
  const authListeners = new Set<(u: AccountUser | null) => void>();
  const subs = new Set<{ uid: string; table: SyncTable; cb: (b: RemoteBatch) => void }>();
  const users = (): Record<string, { uid: string; pw: string }> => JSON.parse(localStorage.getItem(USERS) ?? '{}');
  const current = (): AccountUser | null => {
    const raw = localStorage.getItem(SESSION);
    return raw ? (JSON.parse(raw) as AccountUser) : null;
  };
  const emitAuth = () => authListeners.forEach((l) => l(current()));
  const fail = (code: string) => Object.assign(new Error(code), { code });

  return {
    kind: 'mock',
    onAuth(cb) {
      authListeners.add(cb);
      queueMicrotask(() => cb(current()));
      return () => authListeners.delete(cb);
    },
    async signIn(email, pw) {
      const u = users()[email.toLowerCase()];
      if (!u || u.pw !== pw) throw fail('auth/invalid-credential');
      localStorage.setItem(SESSION, JSON.stringify({ uid: u.uid, email, name: null }));
      emitAuth();
    },
    async signUp(email, pw) {
      const all = users();
      if (all[email.toLowerCase()]) throw fail('auth/email-already-in-use');
      if (pw.length < 6) throw fail('auth/weak-password');
      const uid = 'u' + Math.random().toString(36).slice(2, 10);
      all[email.toLowerCase()] = { uid, pw };
      localStorage.setItem(USERS, JSON.stringify(all));
      localStorage.setItem(SESSION, JSON.stringify({ uid, email, name: null }));
      emitAuth();
    },
    async signInWithGoogle() {
      throw fail('auth/operation-not-allowed');
    },
    async resetPassword() {
      /* no-op */
    },
    async signOut() {
      localStorage.removeItem(SESSION);
      emitAuth();
    },
    storeFor(uid): CloudStore {
      const notify = (table: SyncTable, doc: RemoteDoc) => subs.forEach((s) => s.uid === uid && s.table === table && queueMicrotask(() => s.cb({ docs: [doc], fromCache: false })));
      return {
        subscribe(table, cb) {
          const sub = { uid, table, cb };
          subs.add(sub);
          void db.docs
            .where('uid')
            .equals(uid)
            .filter((r) => r.table === table)
            .toArray()
            .then((rows) => cb({ docs: rows.map((r) => r.doc), fromCache: false }));
          return () => subs.delete(sub);
        },
        async putDoc(table, id, ts, data) {
          const doc: RemoteDoc = { id, ts, data: JSON.parse(JSON.stringify(data)) };
          await db.docs.put({ path: `${uid}/${table}/${id}`, uid, table, id, doc });
          notify(table, doc);
        },
        async deleteDoc(table, id, ts) {
          const doc: RemoteDoc = { id, ts, deleted: true };
          await db.docs.put({ path: `${uid}/${table}/${id}`, uid, table, id, doc });
          notify(table, doc);
        },
        async putBlob(id, bytes) {
          await db.blobs.put({ path: `${uid}/${id}`, bytes });
        },
        async getBlob(id) {
          return (await db.blobs.get(`${uid}/${id}`))?.bytes;
        },
        async deleteBlob(id) {
          await db.blobs.delete(`${uid}/${id}`);
        },
      };
    },
  };
}
