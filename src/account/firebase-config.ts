import type { FirebaseOptions } from 'firebase/app';

/**
 * ─────────────────────────────────────────────────────────────────────────────────────────────
 *  ACCOUNTS & CLOUD SAVING — one-time setup (5 minutes, free)
 * ─────────────────────────────────────────────────────────────────────────────────────────────
 *  1. console.firebase.google.com → Add project (any name; turn Google Analytics off).
 *  2. Build → Authentication → Get started → enable "Email/Password" (and "Google" if you want it).
 *  3. Build → Firestore Database → Create database (production mode, any region).
 *     Then open the "Rules" tab and paste the contents of firestore.rules from this repo → Publish.
 *  4. Project settings (gear) → "Your apps" → Web app (</>) → register it → copy the firebaseConfig.
 *  5. Paste it below, replacing `null`, and commit. Example:
 *
 *       export const FIREBASE_CONFIG: FirebaseOptions | null = {
 *         apiKey: 'AIza…',
 *         authDomain: 'your-project.firebaseapp.com',
 *         projectId: 'your-project',
 *         appId: '1:123…:web:abc…',
 *       };
 *
 *  6. Authentication → Settings → Authorized domains → add  okmantz.github.io
 *
 *  These values are not secrets — Firebase web keys are meant to be public. What protects your
 *  data is the rule in firestore.rules: each signed-in person can only read and write their own folder.
 *
 *  While this is `null`, ATELIER still works, but saves only inside this browser (no accounts).
 * ─────────────────────────────────────────────────────────────────────────────────────────────
 */
export const FIREBASE_CONFIG: FirebaseOptions | null = null;
