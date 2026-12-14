'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { EMAIL_KEY } from './WelcomeForm';

const post = async (url, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Try again.');
  return out;
};
/** Only ever send people to a page inside the pool after sign-in. */
const safeNext = (v) => (typeof v === 'string' && /^\/2027(\/[a-z0-9/-]*)?$/i.test(v) ? v : '/2027/me');

/** Passwordless sign-in: email, then a 6-digit code. An emailed link lands here too, with its token. */
export default function SignIn() {
  const router = useRouter();
  const [step, setStep] = useState('email'); // email | code | link
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [next, setNext] = useState('/2027/me');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [emailOff, setEmailOff] = useState(false);
  const codeRef = useRef(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setNext(safeNext(q.get('next')));
    const t = q.get('t');
    if (t) { setToken(t); setStep('link'); window.history.replaceState(null, '', window.location.pathname); }
    let stored = '';
    try { stored = sessionStorage.getItem(EMAIL_KEY) || ''; } catch {}
    setEmail(stored);
    // Arriving from the welcome page with an email already given: ask for the code straight away.
    if (q.get('go') && stored && !t) { window.history.replaceState(null, '', window.location.pathname + (q.get('next') ? `?next=${encodeURIComponent(safeNext(q.get('next')))}` : '')); requestCode(stored); }
    fetch('/api/2027/patron/me').then((r) => r.json()).then((o) => { if (o.signedIn && !t) router.replace(safeNext(q.get('next'))); }).catch(() => {});
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  const run = async (fn) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(e.message); } setBusy(false); };
  const done = () => { router.replace(next); router.refresh(); };

  const requestCode = (address) => run(async () => {
    const out = await post('/api/2027/patron/signin', { email: address });
    try { sessionStorage.setItem(EMAIL_KEY, address.trim()); } catch {}
    setCode(out.sampleCode || ''); setEmailOff(!!out.emailOff);
    setNote(out.emailOff
      ? 'Sign-in emails are not switched on yet. Ask the Chairman for a code, then enter it here.'
      : out.sampleCode ? 'Preview mode: no email was sent, so the code is filled in for you.' : `We sent a 6-digit code to ${address.trim()}. It works for 15 minutes.`);
    setStep('code');
  });
  const askForCode = (e) => { e?.preventDefault(); requestCode(email); };
  const checkCode = (e) => { e.preventDefault(); run(async () => { await post('/api/2027/patron/verify', { email, code }); done(); }); };
  const useLink = () => run(async () => { await post('/api/2027/patron/verify', { token }); done(); });

  return (
    <div className="pg-signin">
      <div className="pg-k" style={{ textAlign: 'center' }}>Patrons</div>
      <h2 className="pg-h2" style={{ textAlign: 'center', marginTop: 4 }}>Sign in</h2>

      {step === 'link' && (
        <>
          <p className="pg-signin-lede">One more tap and you are in.</p>
          {error && <p role="alert" className="pg-red pg-signin-msg">{error}</p>}
          <button type="button" className="pg-btn" style={{ width: '100%', marginTop: 18 }} disabled={busy} onClick={useLink}>{busy ? 'Signing in' : 'Finish signing in'}</button>
          {error && <button type="button" className="pg-k pg-green pg-signin-alt" onClick={() => { setError(''); setStep('email'); }}>Get a new code</button>}
        </>
      )}

      {step === 'email' && (
        <form onSubmit={askForCode}>
          <p className="pg-signin-lede">No password. We email you a code.</p>
          <div className="pg-field" style={{ marginTop: 20 }}>
            <label className="pg-k" htmlFor="pg-si-email">Your email</label>
            <input id="pg-si-email" type="email" required autoComplete="email" inputMode="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {error && <p role="alert" className="pg-red pg-signin-msg">{error}</p>}
          <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'Sending' : 'Email me a code'}</button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={checkCode}>
          <p className="pg-signin-lede" aria-live="polite">{note}</p>
          <div className="pg-field" style={{ marginTop: 20 }}>
            <label className="pg-k" htmlFor="pg-si-code">6-digit code</label>
            <input id="pg-si-code" ref={codeRef} className="pg-code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
          </div>
          {error && <p role="alert" className="pg-red pg-signin-msg">{error}</p>}
          <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 14 }} disabled={busy || code.length !== 6}>{busy ? 'Checking' : 'Sign in'}</button>
          <button type="button" className="pg-k pg-green pg-signin-alt" onClick={() => { setError(''); setCode(''); setStep('email'); }}>Use a different email or resend</button>
          {emailOff && next === '/2027/enter' && <a href="/2027/enter" className="pg-k pg-green pg-signin-alt" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Make my picks without signing in</a>}
        </form>
      )}
    </div>
  );
}
