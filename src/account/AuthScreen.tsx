import { useState } from 'react';
import { useAccount } from './AccountContext';

export default function AuthScreen() {
  const { signIn, signUp, signInWithGoogle, resetPassword, useThisDeviceOnly } = useAccount();
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    void run(() => (tab === 'in' ? signIn(email, password) : signUp(email, password)));
  };

  const forgot = () => {
    if (!email.trim()) {
      setError('Type your email above first, then tap “Forgot password”.');
      return;
    }
    void run(async () => {
      await resetPassword(email);
      setInfo('If an account exists for that email, a reset link is on its way.');
    });
  };

  return (
    <div className="auth">
      <div className="auth-card">
        <span className="eyebrow">Welcome to</span>
        <h1 className="serif auth-mark">ATELIER</h1>
        <p className="auth-sub">Sign in so your wardrobe is saved to your account and follows you to every device.</p>

        <div className="seg auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'in'} className={tab === 'in' ? 'on' : ''} onClick={() => { setTab('in'); setError(null); }}>
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={tab === 'up'} className={tab === 'up' ? 'on' : ''} onClick={() => { setTab('up'); setError(null); }}>
            Create account
          </button>
        </div>

        <form onSubmit={submit} className="auth-form" noValidate>
          <label className="auth-field">
            <span className="eyebrow">Email</span>
            <input className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="auth-field">
            <span className="eyebrow">Password</span>
            <input
              className="input"
              type="password"
              autoComplete={tab === 'in' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'in' ? 'Your password' : 'At least 6 characters'}
            />
          </label>
          {error && <p className="auth-msg error" role="alert">{error}</p>}
          {info && <p className="auth-msg" role="status">{info}</p>}
          <button type="submit" className="btn primary wide" disabled={busy}>
            {busy ? 'One moment…' : tab === 'in' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button type="button" className="btn ghost wide" disabled={busy} onClick={() => void run(signInWithGoogle)}>
          Continue with Google
        </button>
        {tab === 'in' && (
          <button type="button" className="link auth-link" disabled={busy} onClick={forgot}>
            Forgot password?
          </button>
        )}
        <button type="button" className="link auth-link subtle" onClick={useThisDeviceOnly}>
          Use on this device only (no account)
        </button>
        <p className="auth-note">Without an account, pieces are kept only in this browser and can be lost if your phone clears its storage.</p>
      </div>
    </div>
  );
}
