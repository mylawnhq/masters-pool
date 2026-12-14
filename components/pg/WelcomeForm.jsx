'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export const EMAIL_KEY = 'mmp2027_email';

const post = async (url, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Try again.');
  return out;
};

/**
 * First stop after the access code: are you a returning patron or is this your first year?
 * Returning patrons sign in so their name, Venmo and record come with them. First-year patrons
 * give an email and go straight to their picks. Either way the email is checked, so someone who
 * picks the wrong door is pointed to the right one. The address is never put in the URL.
 */
export default function WelcomeForm() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [path, setPath] = useState(''); // '' | 'back' | 'new'
  const [email, setEmail] = useState('');
  const [found, setFound] = useState(null); // result of the last check, when it disagrees with the chosen door
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  useEffect(() => {
    try { setEmail(sessionStorage.getItem(EMAIL_KEY) || ''); } catch {}
    fetch('/api/2027/patron/me').then((r) => r.json()).then((o) => { if (o.signedIn) setMe(o); }).catch(() => {});
  }, []);
  useEffect(() => { if (path) input.current?.focus(); }, [path]);

  const remember = () => { try { sessionStorage.setItem(EMAIL_KEY, email.trim()); } catch {} };
  const toSignIn = () => { remember(); router.push('/2027/signin?next=/2027/enter&go=1'); };
  const toPicks = () => { remember(); router.push('/2027/enter'); };
  const choose = (p) => { setPath(p); setFound(null); setError(''); };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setFound(null);
    try {
      const { known } = await post('/api/2027/patron/check', { email });
      if (path === 'back') { if (known) toSignIn(); else setFound('unknown'); }
      else if (known) setFound('known'); else toPicks();
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  // Signed-in patrons are not asked anything.
  if (me) {
    const first = (me.patron.name || '').split(' ')[0];
    return (
      <div style={{ maxWidth: 420, margin: '26px auto 0', textAlign: 'center' }}>
        <div className="pg-serif pg-green" style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1 }}>{first ? `Welcome back, ${first}.` : 'Welcome back.'}</div>
        <Link href="/2027/enter" className="pg-btn" style={{ width: '100%', marginTop: 16 }}>{me.entry ? 'See my entry' : 'Make my picks'}</Link>
        <Link href="/2027/me" className="pg-btn ghost" style={{ width: '100%', marginTop: 10 }}>My page</Link>
      </div>
    );
  }

  return (
    <div className="pg-doors">
      <div className="pg-doors-pair" role="group" aria-label="Have you played before?">
        <button type="button" className={'pg-door' + (path === 'back' ? ' on' : '')} aria-pressed={path === 'back'} onClick={() => choose('back')}>
          <span className="pg-k">Returning patron</span>
          <b className="pg-serif">I&rsquo;ve played before</b>
          <span className="d">Sign in and your name, Venmo and record come with you.</span>
        </button>
        <button type="button" className={'pg-door' + (path === 'new' ? ' on' : '')} aria-pressed={path === 'new'} onClick={() => choose('new')}>
          <span className="pg-k">First-year patron</span>
          <b className="pg-serif">It&rsquo;s my first year</b>
          <span className="d">Welcome. Give us your email and go make your picks.</span>
        </button>
      </div>

      {path && (
        <form onSubmit={submit} className="pg-doors-form">
          <div className="pg-field">
            <label className="pg-k" htmlFor="pg-email">{path === 'back' ? 'The email your invitation came to' : 'Your email'}</label>
            <input id="pg-email" ref={input} type="email" required autoComplete="email" inputMode="email" placeholder="you@email.com" value={email} onChange={(e) => { setEmail(e.target.value); setFound(null); }} />
          </div>
          {error && <p role="alert" className="pg-red" style={{ margin: '10px 0 0', fontSize: 14 }}>{error}</p>}
          {!found && <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'Checking' : path === 'back' ? 'Sign me in' : 'Make my picks'}</button>}
          {found === 'unknown' && (
            <div className="pg-doors-note" role="status">
              <p>We don&rsquo;t have that email on file. Try the address your invitation came to, or start fresh.</p>
              <button type="button" className="pg-btn ghost" onClick={toPicks}>Continue as a first-year patron</button>
            </div>
          )}
          {found === 'known' && (
            <div className="pg-doors-note" role="status">
              <p><b>Good news: you&rsquo;ve played before.</b> Sign in and your name, Venmo and record come with you.</p>
              <button type="button" className="pg-btn" onClick={toSignIn}>Sign me in</button>
              <button type="button" className="pg-k pg-green" style={{ minHeight: 44 }} onClick={toPicks}>Skip for now and make picks</button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
