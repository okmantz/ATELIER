import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { LEGACY_DB_NAME, accountDbName, openDatabase } from '../storage/database';
import { SyncEngine } from '../sync/engine';
import { claimLegacy } from '../sync/legacy';
import type { SyncStatus } from '../sync/types';
import { friendlyAuthError, loadBackend } from './firebase';
import type { AccountUser, CloudBackend } from './types';

const LOCAL_KEY = 'atelier-local-mode';

type Phase = 'boot' | 'auth' | 'app';

interface AccountCtx {
  phase: Phase;
  /** 'cloud' = signed in, saved to the account; 'local' = this browser only. */
  mode: 'cloud' | 'local';
  /** Whether a Firebase project has been configured at all. */
  cloudAvailable: boolean;
  user: AccountUser | null;
  /** Name of the active IndexedDB — the app tree is re-mounted whenever it changes. */
  dbName: string;
  sync: SyncStatus;
  /** One-off message to show after (re)entering the app, e.g. “Moved 12 pieces into your account”. */
  notice: string | null;
  clearNotice: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Try to upload everything waiting; resolves to how many changes could not be uploaded. */
  flush: () => Promise<number>;
  syncNow: () => Promise<void>;
  useThisDeviceOnly: () => void;
  openSignIn: () => void;
}

const Ctx = createContext<AccountCtx | null>(null);

export function useAccount(): AccountCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAccount outside provider');
  return c;
}

const OFF: SyncStatus = { state: 'off', pending: 0 };

export function AccountProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('boot');
  const [mode, setMode] = useState<'cloud' | 'local'>('local');
  const [user, setUser] = useState<AccountUser | null>(null);
  const [dbName, setDbName] = useState(LEGACY_DB_NAME);
  const [sync, setSync] = useState<SyncStatus>(OFF);
  const [notice, setNotice] = useState<string | null>(null);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const backend = useRef<CloudBackend | null>(null);
  const engine = useRef<SyncEngine | null>(null);
  const currentUid = useRef<string | null>(null);

  const stopEngine = useCallback(() => {
    engine.current?.stop();
    engine.current = null;
    setSync(OFF);
  }, []);

  const enterLocal = useCallback(() => {
    stopEngine();
    currentUid.current = null;
    openDatabase(LEGACY_DB_NAME);
    setUser(null);
    setMode('local');
    setDbName(LEGACY_DB_NAME);
    setPhase('app');
  }, [stopEngine]);

  const enterAccount = useCallback(
    async (u: AccountUser) => {
      const b = backend.current;
      if (!b) return;
      if (currentUid.current === u.uid && engine.current) return;
      stopEngine();
      currentUid.current = u.uid;
      const name = accountDbName(u.uid);
      const db = openDatabase(name);
      const eng = new SyncEngine(db, b.storeFor(u.uid), { onStatus: setSync });
      engine.current = eng;
      eng.start();
      try {
        const moved = await claimLegacy(db, u.uid);
        if (moved > 0) setNotice(`Moved ${moved} ${moved === 1 ? 'piece' : 'pieces'} from this device into your account.`);
      } catch (e) {
        console.warn('Could not import the existing wardrobe', e);
      }
      setUser(u);
      setMode('cloud');
      setDbName(name);
      setPhase('app');
    },
    [stopEngine],
  );

  useEffect(() => {
    let off: (() => void) | undefined;
    let alive = true;
    loadBackend()
      .then((b) => {
        if (!alive) return;
        backend.current = b;
        setCloudAvailable(!!b);
        if (!b) {
          enterLocal();
          return;
        }
        off = b.onAuth((u) => {
          if (u) void enterAccount(u);
          else {
            currentUid.current = null;
            if (localStorage.getItem(LOCAL_KEY) === '1') enterLocal();
            else {
              stopEngine();
              setUser(null);
              setPhase('auth');
            }
          }
        });
      })
      .catch((e) => {
        console.error('Could not start accounts', e);
        if (alive) enterLocal();
      });
    return () => {
      alive = false;
      off?.();
      engine.current?.stop();
    };
  }, [enterAccount, enterLocal, stopEngine]);

  const need = () => {
    if (!backend.current) throw new Error('Accounts are not set up yet.');
    return backend.current;
  };
  const wrap = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      throw new Error(friendlyAuthError(e));
    }
  };

  const value = useMemo<AccountCtx>(
    () => ({
      phase,
      mode,
      cloudAvailable,
      user,
      dbName,
      sync,
      notice,
      clearNotice: () => setNotice(null),
      signIn: (email, pw) => wrap(() => need().signIn(email, pw).then(() => { localStorage.removeItem(LOCAL_KEY); })),
      signUp: (email, pw) => wrap(() => need().signUp(email, pw).then(() => { localStorage.removeItem(LOCAL_KEY); })),
      signInWithGoogle: () => wrap(() => need().signInWithGoogle().then(() => { localStorage.removeItem(LOCAL_KEY); })),
      resetPassword: (email) => wrap(() => need().resetPassword(email)),
      signOut: async () => {
        await engine.current?.flush(4000);
        await need().signOut();
      },
      flush: async () => (engine.current ? engine.current.flush(8000) : 0),
      syncNow: async () => {
        await engine.current?.syncNow();
      },
      useThisDeviceOnly: () => {
        try {
          localStorage.setItem(LOCAL_KEY, '1');
        } catch {
          /* private mode */
        }
        enterLocal();
      },
      openSignIn: () => {
        try {
          localStorage.removeItem(LOCAL_KEY);
        } catch {
          /* ignore */
        }
        setPhase('auth');
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, mode, cloudAvailable, user, dbName, sync, notice, enterLocal],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
