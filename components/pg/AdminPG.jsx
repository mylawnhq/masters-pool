'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { POOL } from '@/data/pool2027';
import { fmtMoney } from '@/lib/pool2027-shared';
import InvitePanel from './InvitePanel';
import SignInHelp from './SignInHelp';

const api = async (url, opts) => {
  const res = await fetch(url, opts && { ...opts, headers: { 'Content-Type': 'application/json' }, body: opts.body && JSON.stringify(opts.body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Try again.');
  return out;
};
const KINDS = [
  ['match', 'Ready to confirm', 'Code and amount both match.'],
  ['review', 'Needs a look', 'Tick the ones you accept.'],
  ['unmatched', 'No matching entry', 'Not counted. Mark the right entry paid by hand below if one belongs to the pool.'],
];

export default function AdminPG({ sampleCsv }) {
  const [session, setSession] = useState(null); // { configured, admin }
  const [password, setPassword] = useState('');
  const [entries, setEntries] = useState([]);
  const [sample, setSample] = useState(false);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try { const out = await api('/api/2027/admin/entries'); setEntries(out.entries); setSample(out.sample); }
    catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { api('/api/2027/admin/session').then(setSession).catch(() => setSession({ configured: false, admin: false })); }, []);
  const ready = session && (!session.configured || session.admin);
  useEffect(() => { if (ready) load(); }, [ready, load]);

  const signIn = async (e) => {
    e.preventDefault(); setError('');
    try { await api('/api/2027/admin/session', { method: 'POST', body: { password } }); setPassword(''); setSession({ configured: true, admin: true }); }
    catch (err) { setError(err.message); }
  };
  const signOut = async () => { await api('/api/2027/admin/session', { method: 'DELETE' }).catch(() => {}); setSession({ configured: true, admin: false }); setEntries([]); setPreview(null); };

  const runPreview = async (text, name) => {
    setError(''); setNotice(''); setBusy(true); setCsv(text); setFileName(name);
    try {
      const out = await api('/api/2027/admin/venmo', { method: 'POST', body: { csv: text } });
      setPreview(out);
      setPicked(Object.fromEntries(out.results.filter((r) => r.kind === 'match').map((r) => [r.txnId, true])));
    } catch (e) { setPreview(null); setError(e.message); }
    setBusy(false);
  };
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (f) runPreview(await f.text(), f.name);
    e.target.value = '';
  };
  const chosen = preview ? preview.results.filter((r) => picked[r.txnId] && r.entryId) : [];
  const apply = async () => {
    setBusy(true); setError('');
    try {
      const out = await api('/api/2027/admin/venmo', { method: 'POST', body: { csv, confirm: chosen.map((r) => ({ txnId: r.txnId, entryId: r.entryId })) } });
      if (out.saved) { setNotice(`${out.applied} ${out.applied === 1 ? 'entry' : 'entries'} marked paid.`); await load(); }
      else {
        const ids = new Set(chosen.map((r) => r.entryId));
        setEntries((cur) => cur.map((en) => (ids.has(String(en.id)) ? { ...en, status: 'confirmed' } : en)));
        setNotice(`Sample mode: ${out.applied} marked paid on this screen only. Nothing was saved.`);
      }
      setPreview(null); setCsv(''); setFileName('');
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const setPaid = async (en, paid) => {
    setError('');
    try {
      await api('/api/2027/admin/entries', { method: 'PATCH', body: { id: en.id, paid } });
      setEntries((cur) => cur.map((x) => (x.id === en.id ? { ...x, status: paid ? 'confirmed' : 'pending_payment' } : x)));
    } catch (e) { setError(e.message); }
  };

  const paidCount = entries.filter((e) => e.status === 'confirmed').length;
  const newCount = entries.filter((e) => e.returning === false).length;
  const q = query.trim().toLowerCase();
  const shown = useMemo(() => entries.filter((e) => (filter === 'all' || (filter === 'paid') === (e.status === 'confirmed'))
    && (!q || [e.name, e.email, e.venmo, e.payment_code].some((v) => String(v || '').toLowerCase().includes(q)))), [entries, filter, q]);

  if (!session) return <div style={{ minHeight: 300 }} />;
  if (session.configured && !session.admin) {
    return (
      <form onSubmit={signIn} style={{ maxWidth: 420, margin: '34px auto 0' }}>
        <h2 className="pg-h2" style={{ marginBottom: 16 }}>Chairman's office</h2>
        <div className="pg-field">
          <label className="pg-k" htmlFor="pg-admin-pw">Admin password</label>
          <input id="pg-admin-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="pg-red" style={{ margin: '10px 0 0', fontSize: 14 }}>{error}</p>}
        <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 16 }}>Sign in</button>
      </form>
    );
  }

  return (
    <div style={{ marginTop: 28 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '10px 20px' }}>
        <h2 className="pg-h2">Chairman's office</h2>
        {session.configured && <button type="button" className="pg-k pg-green" style={{ minHeight: 44 }} onClick={signOut}>Sign out</button>}
      </div>
      {sample && <p className="pg-muted" style={{ margin: '10px 0 0', fontSize: 13 }}>Sample mode: the server keys are not set, so this shows made-up entries and saves nothing.</p>}

      <div className="pg-facts" style={{ marginTop: 18, gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <div><div className="n">{entries.length}</div><div className="pg-k" style={{ marginTop: 6 }}>Entries</div></div>
        <div><div className="n">{paidCount}</div><div className="pg-k" style={{ marginTop: 6 }}>Paid</div></div>
        <div><div className="n">{entries.length - paidCount}</div><div className="pg-k" style={{ marginTop: 6 }}>Awaiting</div></div>
        <div><div className="n">{fmtMoney(paidCount * POOL.entryFee)}</div><div className="pg-k" style={{ marginTop: 6 }}>Collected</div></div>
      </div>
      <p className="pg-muted" style={{ margin: '12px 0 0', fontSize: 14 }}><b style={{ color: 'var(--ink)' }}>{newCount}</b> first-year {newCount === 1 ? 'patron' : 'patrons'} &middot; <b style={{ color: 'var(--ink)' }}>{entries.length - newCount}</b> returning</p>

      <section className="pg-ink" style={{ marginTop: 28, padding: '20px 18px 18px' }}>
        <div className="pg-k y">Nightly step</div>
        <h3 className="pg-serif" style={{ margin: '4px 0 8px', fontSize: 26, lineHeight: 1.1, fontWeight: 500 }}>Upload the Venmo statement</h3>
        <p className="pg-muted" style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.5, maxWidth: 640 }}>
          On venmo.com open Statements and download the CSV. Payments already recorded from an earlier upload are skipped, so uploading the same month again is safe.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <input ref={fileRef} id="pg-csv" type="file" accept=".csv,text/csv" onChange={onFile} style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }} />
          <label htmlFor="pg-csv" className="pg-btn" style={{ cursor: 'pointer' }}>Choose statement CSV</label>
          {sample && <button type="button" className="pg-btn ghost" onClick={() => runPreview(sampleCsv, 'sample-statement.csv')}>Try a sample statement</button>}
          {fileName && <span className="pg-muted" style={{ fontSize: 13 }}>{fileName}</span>}
        </div>
        {notice && <p role="status" className="pg-green" style={{ margin: '14px 0 0', fontSize: 14, fontWeight: 600 }}>{notice}</p>}
        {error && <p role="alert" className="pg-red" style={{ margin: '14px 0 0', fontSize: 14 }}>{error}</p>}

        {preview && (
          <div style={{ marginTop: 18 }}>
            {KINDS.map(([kind, title, hint]) => {
              const rows = preview.results.filter((r) => r.kind === kind);
              if (!rows.length) return null;
              return (
                <div key={kind} style={{ marginTop: 16 }}>
                  <div className="pg-k pg-green">{title} · {rows.length}</div>
                  <p className="pg-muted" style={{ margin: '2px 0 6px', fontSize: 13 }}>{hint}</p>
                  {rows.map((r) => (
                    <label key={r.txnId} className="pg-pay-row">
                      {r.entryId ? <input type="checkbox" checked={!!picked[r.txnId]} onChange={(e) => setPicked((p) => ({ ...p, [r.txnId]: e.target.checked }))} /> : <span style={{ width: 20 }} />}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{r.payer}</b> paid ${r.amount.toFixed(2)}{r.entryName ? <> → entry <b>{r.entryName}</b></> : null}
                        <span className="pg-muted" style={{ display: 'block', fontSize: 12 }}>Note: “{r.note || 'none'}” · {r.reason}</span>
                      </span>
                    </label>
                  ))}
                </div>
              );
            })}
            <p className="pg-muted" style={{ margin: '14px 0 0', fontSize: 13 }}>
              {preview.results.filter((r) => r.kind === 'recorded').length} already recorded · {preview.ignored} other lines ignored (payments you sent, transfers, pending).
            </p>
            <button type="button" className="pg-btn" disabled={busy || chosen.length === 0} onClick={apply} style={{ marginTop: 14 }}>
              {busy ? 'Working…' : `Mark ${chosen.length} paid`}
            </button>
          </div>
        )}
      </section>

      <section style={{ marginTop: 34 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '10px 20px', marginBottom: 12 }}>
          <h2 className="pg-h2" style={{ fontSize: 28 }}>Entries</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {[['all', 'All'], ['unpaid', 'Awaiting'], ['paid', 'Paid']].map(([k, label]) => (
              <button type="button" key={k} className="pg-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
            ))}
          </div>
        </div>
        <label className="pg-k" htmlFor="pg-aq" style={{ display: 'block', marginBottom: 6 }}>Search name, email, Venmo or code</label>
        <input id="pg-aq" className="pg-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="pg-rows" style={{ marginTop: 16, overflowX: 'auto' }}>
          <table className="pg-table">
            <thead>
              <tr><th scope="col">Status</th><th scope="col">Patron</th><th scope="col">Venmo</th><th scope="col">Code</th><th scope="col">Email</th><th scope="col"><span className="pg-sr">Action</span></th></tr>
            </thead>
            <tbody>
              {shown.map((e) => {
                const paid = e.status === 'confirmed';
                return (
                  <tr key={e.id}>
                    <td><span className={'pg-pill' + (paid ? ' paid' : ' wait')}>{paid ? 'Paid' : 'Awaiting'}</span></td>
                    <th scope="row">{e.name}{e.returning === false && <span className="pg-new">New</span>}</th>
                    <td>{e.venmo || '–'}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{e.payment_code || '–'}</td>
                    <td className="pg-muted">{e.email}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="pg-k pg-green" style={{ minHeight: 44, padding: '0 6px' }} onClick={() => setPaid(e, !paid)}>{paid ? 'Mark unpaid' : 'Mark paid'}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {shown.length === 0 && <p className="pg-muted" style={{ padding: '18px 8px', margin: 0, fontSize: 14 }}>No entries here yet.</p>}
        </div>
      </section>

      <SignInHelp api={api} />
      <InvitePanel />
    </div>
  );
}
