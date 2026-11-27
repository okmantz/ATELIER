/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Optional: Firebase web config as a JSON string (alternative to editing src/account/firebase-config.ts). */
  readonly VITE_FIREBASE_CONFIG?: string;
  /** Test builds only: use an in-browser fake cloud instead of Firebase. */
  readonly VITE_MOCK_CLOUD?: string;
}
