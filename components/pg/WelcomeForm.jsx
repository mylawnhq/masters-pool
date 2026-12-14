'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export const EMAIL_KEY = 'mmp2027_email';

/** Email field on the welcome page. The address is carried to the entry form, never put in the URL. */
export default function WelcomeForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [me, setMe] = useState(null); // the signed-in patron, if there is one
  useEffect(() => {
    try { setEmail(sessionStorage.getItem(EMAIL_KEY) || ''); } catch {}
    fetch('/api/2027/patron/me').then((r) => r.json()).then((o) => { if (o.signedIn) setMe(o); }).catch(() => {});
  }, []);
  const submit = (e) => {
    e.preventDefault();
    try { sessionStorage.setItem(EMAIL_KEY, email.trim()); } catch {}
    router.push('/2027/enter');
  };
  // Signed-in patrons are not asked for their email again.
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
    <form onSubmit={submit} style={{ maxWidth: 420, margin: '26px auto 0', textAlign: 'left' }}>
      <div className="pg-field">
        <label className="pg-k" htmlFor="pg-email">Your email</label>
        <input id="pg-email" type="email" required autoComplete="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 14 }}>Make my picks</button>
    </form>
  );
}
