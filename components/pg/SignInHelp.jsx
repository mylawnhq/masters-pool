'use client';
import { useState } from 'react';

/** Chairman's office: make a one-time sign-in code for a patron who cannot get the email. */
export default function SignInHelp({ api }) {
  const [email, setEmail] = useState('');
  const [made, setMade] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const make = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setMade(null);
    try { setMade(await api('/api/2027/admin/patron-code', { method: 'POST', body: { email } })); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <section style={{ marginTop: 40 }}>
      <h2 className="pg-h2" style={{ fontSize: 28 }}>Sign-in help</h2>
      <p className="pg-muted" style={{ margin: '8px 0 0', maxWidth: 620, fontSize: 14 }}>If a patron cannot get their sign-in email, make them a code here and text it to them. They enter it on the Sign in page with the same email. It works once, for 24 hours.</p>
      <form onSubmit={make} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12, marginTop: 16 }}>
        <div className="pg-field" style={{ flex: '1 1 260px', maxWidth: 360 }}>
          <label className="pg-k" htmlFor="pg-help-email">Patron&rsquo;s email</label>
          <input id="pg-help-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button type="submit" className="pg-btn ghost" disabled={busy}>{busy ? 'Making' : 'Make a code'}</button>
      </form>
      {error && <p role="alert" className="pg-red" style={{ margin: '10px 0 0', fontSize: 14 }}>{error}</p>}
      {made && (
        <div className="pg-ink" style={{ marginTop: 16, padding: '16px 18px', maxWidth: 420 }} role="status">
          <div className="pg-k">Code for {made.email}</div>
          <div className="pg-serif pg-green" style={{ marginTop: 4, fontSize: 44, fontWeight: 600, letterSpacing: '.12em', lineHeight: 1.1 }}>{made.code}</div>
        </div>
      )}
    </section>
  );
}
