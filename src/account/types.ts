import type { CloudStore } from '../sync/types';

export interface AccountUser {
  uid: string;
  email: string | null;
  name: string | null;
}

/** Sign-in + cloud storage for one backend (Firebase in production). */
export interface CloudBackend {
  readonly kind: 'firebase' | 'mock';
  /** Fires with the current user (or null) now and whenever it changes; the session survives refreshes and offline starts. */
  onAuth(cb: (u: AccountUser | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  signOut(): Promise<void>;
  storeFor(uid: string): CloudStore;
}
