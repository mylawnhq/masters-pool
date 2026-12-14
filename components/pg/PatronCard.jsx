'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { POOL } from '@/data/pool2027';
import { ordinal } from '@/lib/pool2027-shared';

/** The signed-in patron's own page: this year's entry, their record, and the details we keep. */
export default function PatronCard() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [form, setForm] = useState({ name: '', venmo: '', phone: '' });
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/2027/patron/me').then((r) => r.json()).then((o) => {
      if (!o.signedIn) { router.replace('/2027/signin'); return; }
      setMe(o); setForm({ name: o.patron.name, venmo: o.patron.venmo.replace(/^@/, ''), phone: o.patron.phone });
    }).catch(() => router.replace('/2027/signin'));
  }, [router]);

  if (!me) return <div style={{ minHeight: 360 }} />;

  const { patron, entry, history, years } = me;
  const finishes = history.map((h) => Number(h.finish)).filter((n) => Number.isFinite(n) && n > 0);
  const best = finishes.length ? Math.min(...finishes) : null;
  const first = (patron.name || '').split(' ')[0];
  const venmoUrl = entry && `https://venmo.com/${POOL.venmoHandle}?txn=pay&amount=${POOL.entryFee}&note=${encodeURIComponent(entry.code || '')}`;
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setSaved(''); };

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(''); setSaved('');
    try {
      const res = await fetch('/api/2027/patron/me', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'That did not save. Try again.');
      setMe((m) => ({ ...m, patron: out.patron })); setSaved('Saved.');
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  const signOut = async () => { await fetch('/api/2027/patron/signout', { method: 'POST' }); window.location.assign('/2027'); };

  return (
    <div className="pg-me">
      <div className="pg-me-head">
        <div className="pg-k">Patron&rsquo;s card</div>
        <h2 className="pg-h2" style={{ marginTop: 4 }}>{patron.name || 'Welcome'}</h2>
        <div className="pg-muted" style={{ marginTop: 6, fontSize: 14, overflowWrap: 'anywhere' }}>{patron.email}</div>
      </div>

      <div className="pg-facts" style={{ marginTop: 22 }}>
        <div><div className="n">{years.length || '—'}</div><div className="pg-k" style={{ marginTop: 6 }}>{years.length === 1 ? 'Year played' : 'Years played'}</div></div>
        <div><div className="n">{best ? ordinal(best) : '—'}</div><div className="pg-k" style={{ marginTop: 6 }}>Best finish</div></div>
        <div><div className="n">{entry ? (entry.status === 'paid' ? 'Paid' : 'Due') : '—'}</div><div className="pg-k" style={{ marginTop: 6 }}>{POOL.year} entry</div></div>
      </div>

      <section className="pg-me-sec">
        <h3 className="pg-me-h">{POOL.year} entry</h3>
        {!entry && (
          <div className="pg-me-cta">
            <p className="pg-muted" style={{ margin: '8px 0 0' }}>{first ? `${first}, you have` : 'You have'} not made your picks yet. They are due {POOL.deadlineLabel}.</p>
            <Link href="/2027/enter" className="pg-btn pg-pulse" style={{ marginTop: 18 }}>Make my picks</Link>
          </div>
        )}
        {entry && (
          <>
            <ul className="pg-me-rows">
              {POOL.groups.map((g) => (
                <li key={g.key}><span className="pg-k">{g.name}</span><span>{(entry.picks[g.key] || []).join(', ')}</span></li>
              ))}
              <li><span className="pg-k">Tiebreakers</span><span>{entry.amateur} &middot; {entry.score > 0 ? '+' : ''}{entry.score === 0 ? 'E' : entry.score}</span></li>
            </ul>
            {entry.status === 'paid'
              ? <p className="pg-green" style={{ margin: '14px 0 0', fontWeight: 600 }}>Paid and confirmed. You are on the leaderboard.</p>
              : (
                <div className="pg-ink" style={{ marginTop: 16, padding: '16px 16px 18px' }}>
                  <div className="pg-k">Awaiting payment</div>
                  <p style={{ margin: '6px 0 0', fontSize: 15 }}>Send ${POOL.entryFee} to @{POOL.venmoHandle} with <b>{entry.code}</b> in the note. Your entry counts once the Chairman confirms it.</p>
                  <a className="pg-btn" style={{ marginTop: 14 }} href={venmoUrl} target="_blank" rel="noreferrer">Pay on Venmo</a>
                </div>
              )}
          </>
        )}
      </section>

      <section className="pg-me-sec">
        <h3 className="pg-me-h">Your record</h3>
        {history.length === 0
          ? <p className="pg-muted" style={{ margin: '8px 0 0' }}>No past finishes on file yet. Your first year starts here.</p>
          : (
            <ul className="pg-me-rows">
              {history.map((h) => (
                <li key={h.year}><span className="pg-k">{h.year}</span><span>Finished {ordinal(Number(h.finish))}{h.entries ? ` of ${h.entries}` : ''}</span></li>
              ))}
            </ul>
          )}
      </section>

      <section className="pg-me-sec">
        <h3 className="pg-me-h">Par 3 Challenge</h3>
        <p className="pg-muted" style={{ margin: '8px 0 0' }}>Rounds that count open Masters week, and your scores will be kept here. Practice is open now.</p>
        <Link href="/2027/par3" className="pg-btn ghost" style={{ marginTop: 14 }}>Play a practice round</Link>
      </section>

      <section className="pg-me-sec">
        <h3 className="pg-me-h">Your details</h3>
        <form onSubmit={save} className="pg-me-form">
          <div className="pg-field"><label className="pg-k" htmlFor="pg-me-name">Full name</label><input id="pg-me-name" required autoComplete="name" value={form.name} onChange={set('name')} /></div>
          <div className="pg-field"><label className="pg-k" htmlFor="pg-me-venmo">Venmo username</label><input id="pg-me-venmo" autoComplete="off" autoCapitalize="none" placeholder="your-venmo" value={form.venmo} onChange={set('venmo')} /></div>
          <div className="pg-field"><label className="pg-k" htmlFor="pg-me-phone">Phone, optional</label><input id="pg-me-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></div>
          {error && <p role="alert" className="pg-red" style={{ margin: 0, fontSize: 14 }}>{error}</p>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button type="submit" className="pg-btn" disabled={busy}>{busy ? 'Saving' : 'Save details'}</button>
            <span className="pg-green" role="status" style={{ fontSize: 14 }}>{saved}</span>
          </div>
        </form>
      </section>

      <button type="button" className="pg-k pg-green" style={{ minHeight: 44, marginTop: 30 }} onClick={signOut}>Sign out</button>
    </div>
  );
}
