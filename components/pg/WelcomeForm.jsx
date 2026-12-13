'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export const EMAIL_KEY = 'mmp2027_email';

/** Email field on the welcome page. The address is carried to the entry form, never put in the URL. */
export default function WelcomeForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  useEffect(() => { try { setEmail(sessionStorage.getItem(EMAIL_KEY) || ''); } catch {} }, []);
  const submit = (e) => {
    e.preventDefault();
    try { sessionStorage.setItem(EMAIL_KEY, email.trim()); } catch {}
    router.push('/2027/enter');
  };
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
