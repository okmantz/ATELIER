import type { FirebaseOptions } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import type { CloudStore } from '../sync/types';
import type { AccountUser, CloudBackend } from './types';
import { FIREBASE_CONFIG } from './firebase-config';

function resolveConfig(): FirebaseOptions | null {
  const env = import.meta.env.VITE_FIREBASE_CONFIG;
  if (env) {
    try {
      return JSON.parse(env) as FirebaseOptions;
    } catch {
      console.warn('VITE_FIREBASE_CONFIG is not valid JSON');
    }
  }
  return FIREBASE_CONFIG;
}

/** Turns Firebase's error codes into something a person can act on. */
export function friendlyAuthError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'That email address doesn’t look right.',
    'auth/missing-password': 'Enter your password.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/email-already-in-use': 'There’s already an account with that email — try signing in instead.',
    'auth/user-not-found': 'No account with that email. Create one instead?',
    'auth/wrong-password': 'Wrong password.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
    'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow pop-ups, or use email instead.',
    'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
    'auth/operation-not-allowed': 'This sign-in method isn’t switched on in Firebase yet (Authentication → Sign-in method).',
    'auth/unauthorized-domain': 'This website isn’t authorised in Firebase yet (Authentication → Settings → Authorized domains).',
  };
  return map[code] ?? (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
}

type FS = typeof import('firebase/firestore');

function firestoreStore(fs: FS, db: Firestore, uid: string): CloudStore {
  const docRef = (table: string, id: string) => fs.doc(db, 'users', uid, table, id);
  return {
    subscribe(table, onBatch, onError) {
      return fs.onSnapshot(
        fs.collection(db, 'users', uid, table),
        (snap) => {
          const docs = snap
            .docChanges()
            .filter((c) => c.type !== 'removed')
            .map((c) => {
              const d = c.doc.data() as { ts: string; json?: string; deleted?: boolean };
              return { id: c.doc.id, ts: d.ts, deleted: !!d.deleted, data: d.json ? JSON.parse(d.json) : undefined };
            });
          onBatch({ docs, fromCache: snap.metadata.fromCache });
        },
        (e) => onError(e),
      );
    },
    async putDoc(table, id, ts, data) {
      await fs.setDoc(docRef(table, id), { ts, json: JSON.stringify(data) });
    },
    async deleteDoc(table, id, ts) {
      await fs.setDoc(docRef(table, id), { ts, deleted: true });
    },
    async putBlob(id, bytes) {
      await fs.setDoc(docRef('blobs', id), { bytes: fs.Bytes.fromUint8Array(bytes) });
    },
    async getBlob(id) {
      const snap = await fs.getDoc(docRef('blobs', id));
      if (!snap.exists()) return undefined;
      return (snap.data().bytes as { toUint8Array(): Uint8Array }).toUint8Array();
    },
    async deleteBlob(id) {
      await fs.deleteDoc(docRef('blobs', id));
    },
  };
}

/** Loads the cloud backend, or returns null when no Firebase project has been configured. */
export async function loadBackend(): Promise<CloudBackend | null> {
  if (import.meta.env.VITE_MOCK_CLOUD === '1') {
    const m = await import('./mock-cloud');
    return m.createMockBackend();
  }
  const config = resolveConfig();
  if (!config) return null;

  const [appMod, authMod, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(config);
  const auth = authMod.getAuth(app);
  const firestore = fs.getFirestore(app);

  const toUser = (u: { uid: string; email: string | null; displayName: string | null } | null): AccountUser | null =>
    u ? { uid: u.uid, email: u.email, name: u.displayName } : null;

  return {
    kind: 'firebase',
    onAuth: (cb) => authMod.onAuthStateChanged(auth, (u) => cb(toUser(u))),
    async signIn(email, password) {
      await authMod.signInWithEmailAndPassword(auth, email.trim(), password);
    },
    async signUp(email, password) {
      await authMod.createUserWithEmailAndPassword(auth, email.trim(), password);
    },
    async signInWithGoogle() {
      await authMod.signInWithPopup(auth, new authMod.GoogleAuthProvider());
    },
    async resetPassword(email) {
      await authMod.sendPasswordResetEmail(auth, email.trim());
    },
    async signOut() {
      await authMod.signOut(auth);
    },
    storeFor: (uid) => firestoreStore(fs, firestore, uid),
  };
}
