'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { POOL } from '@/data/pool2027';
import { fmtPar } from '@/lib/pool2027-shared';
import { EMAIL_KEY } from './WelcomeForm';

const DRAFT_KEY = 'mmp2027_entry';
const WORD = ['', 'one', 'two', 'three'];
const emptyPicks = () => Object.fromEntries(POOL.groups.map((g) => [g.key, []]));
const split = (n) => { const i = n.indexOf(' '); return [n.slice(0, i), n.slice(i + 1)]; };

export default function EntryFlow() {
  const [picks, setPicks] = useState(emptyPicks);
  const [amateur, setAmateur] = useState('');
  const [score, setScore] = useState(POOL.winningScore.start);
  const [who, setWho] = useState({ name: '', email: '', phone: '', venmo: '' });
  const [tab, setTab] = useState(POOL.groups[0].key);
  const [step, setStep] = useState('picks');
  const [status, setStatus] = useState('draft'); // draft | saving | submitted
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [back, setBack] = useState(null); // returning patron: { name, history }
  const [paid, setPaid] = useState(false);
  const [signedIn, setSignedIn] = useState(null); // null until we know

  // Signed-in patrons: greet them, pre-fill their details, and show this year's entry if they have one.
  // Nothing is looked up from a typed email any more; only a signed-in patron sees their own record.
  const loadMe = async () => {
    try {
      const out = await (await fetch('/api/2027/patron/me')).json();
      if (!out.signedIn) { setSignedIn(false); return; }
      setSignedIn(true);
      setBack({ name: out.patron.name || '', history: out.history || [] });
      setWho((w) => ({ name: w.name || out.patron.name, email: out.patron.email, phone: w.phone || out.patron.phone, venmo: w.venmo || out.patron.venmo.replace(/^@/, '') }));
      if (out.entry) {
        setPicks({ ...emptyPicks(), ...out.entry.picks }); setAmateur(out.entry.amateur || ''); if (Number.isInteger(out.entry.score)) setScore(out.entry.score);
        setCode(out.entry.code || ''); setPaid(out.entry.status === 'paid'); setStatus('submitted'); setStep('entry');
      }
    } catch { setSignedIn(false); }
  };

  // Restore an unfinished (or submitted) entry on this device.
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (d) {
        setPicks({ ...emptyPicks(), ...d.picks }); setAmateur(d.amateur || ''); setScore(d.score ?? POOL.winningScore.start);
        setWho((w) => ({ ...w, ...d.who })); setCode(d.code || ''); if (d.status === 'submitted') { setStatus('submitted'); setStep('entry'); }
      }
      const email = sessionStorage.getItem(EMAIL_KEY);
      if (email) setWho((w) => (w.email ? w : { ...w, email }));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) loadMe(); }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ picks, amateur, score, who, code, status: status === 'submitted' ? 'submitted' : 'draft' })); } catch {}
  }, [loaded, picks, amateur, score, who, code, status]);

  const locked = status !== 'draft';
  const count = POOL.groups.reduce((n, g) => n + picks[g.key].length, 0);
  const total = POOL.groups.reduce((n, g) => n + g.pick, 0);
  const missingGroup = POOL.groups.find((g) => picks[g.key].length < g.pick);
  const picksDone = !missingGroup && !!amateur;
  const team = useMemo(() => POOL.groups.flatMap((g) => picks[g.key].map((name) => ({ name, group: g.name }))), [picks]);
  const emailOk = /^\S+@\S+\.\S+$/.test(who.email.trim());
  const todo = missingGroup ? `Choose ${WORD[missingGroup.pick - picks[missingGroup.key].length] || 'more'} more in ${missingGroup.name}`
    : !amateur ? 'Pick your low amateur'
    : !who.name.trim() ? 'Add your full name'
    : !emailOk ? 'Add your email'
    : !who.venmo.trim() ? 'Add your Venmo username' : '';

  const toggle = (g, name) => {
    if (locked) return;
    setPicks((cur) => {
      const have = cur[g.key];
      const next = have.includes(name) ? have.filter((x) => x !== name) : have.length < g.pick ? [...have, name] : [...have.slice(1), name];
      return { ...cur, [g.key]: next };
    });
  };
  const nextTab = () => {
    if (picksDone) { setStep('entry'); window.scrollTo({ top: 0 }); return; }
    const order = [...POOL.groups.map((g) => g.key), 'tb'];
    const firstOpen = missingGroup ? missingGroup.key : 'tb';
    setTab(firstOpen !== tab ? firstOpen : order[Math.min(order.indexOf(tab) + 1, order.length - 1)]);
    window.scrollTo({ top: 0 });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (todo || status !== 'draft') return;
    setError(''); setStatus('saving');
    try {
      const res = await fetch('/api/2027/entries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...who, picks, amateur, score }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || '');
      setCode(out.code); setStatus('submitted');
    } catch (err) {
      setError(err.message || 'Your entry did not save. Check your connection and try again.');
      setStatus('draft');
    }
  };

  const venmoUrl = `https://venmo.com/${POOL.venmoHandle}?txn=pay&amount=${POOL.entryFee}&note=${encodeURIComponent(code)}`;
  const field = (id, label, key, props = {}) => (
    <div className="pg-field">
      <label className="pg-k" htmlFor={id}>{label}</label>
      <input id={id} value={who[key]} disabled={locked} onChange={(e) => setWho((w) => ({ ...w, [key]: e.target.value }))} {...props} />
    </div>
  );

  return (
    <form className="pg-enter" onSubmit={submit} noValidate>
      {back && (
        <p className="pg-back" style={{ gridColumn: '1 / -1', margin: 0 }}>
          <b>{back.name ? `Welcome back, ${back.name.split(' ')[0]}.` : 'You are signed in.'}</b>
          {back.history.length > 0
            ? back.history.map((h) => `${h.year}: finished ${h.finish}${h.entries ? ` of ${h.entries}` : ''}`).join(' · ')
            : 'Your details are filled in from your patron page.'}
        </p>
      )}
      {signedIn === false && status === 'draft' && (
        <p className="pg-back" style={{ gridColumn: '1 / -1', margin: 0 }}>
          <b>Entered before?</b> <a href="/2027/signin?next=/2027/enter" className="pg-green" style={{ textDecoration: 'underline' }}>Sign in</a> to bring back your name and Venmo.
        </p>
      )}
      <div className={'pg-step' + (step === 'picks' ? ' on' : '')}>
        <div className="pg-enter-head">
          <h2 className="pg-h2">Make your picks</h2>
          <div className="pg-serif" style={{ fontStyle: 'italic', fontSize: 20 }}>{count} of {total} selected</div>
        </div>
        <div className="pg-gtabs" role="tablist" aria-label="Groups">
          {POOL.groups.map((g, i) => (
            <button type="button" key={g.key} role="tab" aria-selected={tab === g.key} onClick={() => setTab(g.key)}>
              {['I', 'II', 'III', 'IV', 'V', 'VI'][i]}<span>{picks[g.key].length}/{g.pick}</span>
            </button>
          ))}
          <button type="button" role="tab" aria-selected={tab === 'tb'} onClick={() => setTab('tb')}>Tiebreak<span>{amateur ? 2 : 1}/2</span></button>
        </div>
        <div className="pg-groups">
          {POOL.groups.map((g) => (
            <div key={g.key} className={'pg-grp' + (tab === g.key ? ' on' : '')}>
              <div className="pg-grp-head">
                <div className="pg-k">Select {WORD[g.pick]}</div>
                <h3>{g.name}</h3>
              </div>
              {g.golfers.map((name) => {
                const on = picks[g.key].includes(name);
                const [first, last] = split(name);
                return (
                  <button type="button" key={name} className={'pg-golfer' + (on ? ' on' : '')} aria-pressed={on} disabled={locked} onClick={() => toggle(g, name)}>
                    <span className="pg-serif">{first} <b>{last}</b></span>
                    <i aria-hidden="true">{on ? '✓' : ''}</i>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {POOL.fieldIsSample && <p className={'pg-muted pg-grp pg-note' + (tab !== 'tb' ? ' on' : '')} style={{ fontSize: 12, margin: '10px 0 0' }}>Sample field. The {POOL.year} groups load when the Chairman sets them.</p>}
        <div className={'pg-tb pg-grp' + (tab === 'tb' ? ' on' : '')}>
          <div className="pg-panel">
            <div className="pg-k">Tiebreaker one</div>
            <h3>Who will be low amateur?</h3>
            <div className="pg-ams">
              {POOL.amateurs.map((a) => (
                <button type="button" key={a} aria-pressed={amateur === a} disabled={locked} onClick={() => setAmateur(a)}>{a}</button>
              ))}
            </div>
            {POOL.fieldIsSample && <p className="pg-muted" style={{ fontSize: 12, margin: '10px 0 0' }}>{POOL.year} amateurs to be announced.</p>}
          </div>
          <div className="pg-panel">
            <div className="pg-k">Tiebreaker two</div>
            <h3>What will the winning score be?</h3>
            <div className="pg-stepper">
              <button type="button" aria-label="Lower winning score" disabled={locked} onClick={() => setScore((s) => Math.max(POOL.winningScore.min, s - 1))}>&minus;</button>
              <output className={'pg-serif' + (score < 0 ? ' pg-red' : '')}>{fmtPar(score)}</output>
              <button type="button" aria-label="Raise winning score" disabled={locked} onClick={() => setScore((s) => Math.min(POOL.winningScore.max, s + 1))}>+</button>
            </div>
          </div>
        </div>
      </div>

      <div className={'pg-step' + (step === 'entry' ? ' on' : '')}>
        <div className="pg-six-card">
          <div className="pg-enter-head" style={{ marginBottom: 12 }}>
            <h2 className="pg-h2">Your six</h2>
            <span className={'pg-pill' + (paid ? ' paid' : status === 'submitted' ? ' wait' : '')}>{paid ? 'Paid' : status === 'submitted' ? 'Awaiting payment' : 'Not submitted'}</span>
          </div>
          <div className="pg-rows">
            {team.map((p, i) => (
              <div className="pg-pick" key={p.name} style={{ minHeight: 42, borderTop: 0, borderBottom: '1px solid var(--rule)', padding: '0 8px' }}>
                <span className="pg-serif pg-muted" style={{ width: 16, fontStyle: 'italic', fontSize: 17 }}>{i + 1}</span>
                <span className="g pg-serif" style={{ fontSize: 21 }}>{p.name}</span>
                <span className="pg-k" style={{ letterSpacing: '.1em' }}>{p.group}</span>
              </div>
            ))}
            {team.length === 0 && <p className="pg-muted" style={{ margin: 0, padding: '14px 8px', fontSize: 14 }}>No golfers chosen yet.</p>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', padding: '12px 8px 0' }}>
            <div><div className="pg-k">Low amateur</div><div style={{ fontSize: 14, fontWeight: 600, marginTop: 3 }}>{amateur || '–'}</div></div>
            <div style={{ textAlign: 'right' }}><div className="pg-k">Winning score</div><div className={score < 0 ? 'pg-red' : ''} style={{ fontSize: 16, fontWeight: 700, marginTop: 3 }}>{fmtPar(score)}</div></div>
          </div>
        </div>

        <div className="pg-ink pg-pay">
          {status !== 'submitted' ? (
            <>
              <h3 className="pg-serif">Your picks aren't valid <em className="pg-red">until paid.</em></h3>
              {field('pg-name', 'Full name', 'name', { autoComplete: 'name' })}
              {field('pg-mail', 'Email', 'email', { type: 'email', autoComplete: 'email', readOnly: !!signedIn })}
              {field('pg-venmo', 'Your Venmo username', 'venmo', { placeholder: '@your-venmo', autoCapitalize: 'none', spellCheck: false })}
              {field('pg-phone', 'Mobile number (optional)', 'phone', { type: 'tel', autoComplete: 'tel' })}
              <button type="submit" className="pg-btn" disabled={!!todo || status === 'saving'} style={{ width: '100%' }}>
                {status === 'saving' ? 'Saving…' : 'Submit my entry'}
              </button>
              {todo && <p className="pg-muted" style={{ margin: 0, fontSize: 13 }}>{todo} to submit.</p>}
              {error && <p role="alert" className="pg-red" style={{ margin: 0, fontSize: 14 }}>{error}</p>}
              {!POOL.entriesOpen && <p className="pg-muted" style={{ margin: 0, fontSize: 12 }}>Preview mode: entries are not open, so nothing is saved.</p>}
            </>
          ) : paid ? (
            <>
              <div className="pg-k y">Paid and confirmed</div>
              <h3 className="pg-serif">You're officially in.</h3>
              <p className="pg-muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>Your payment was matched to this entry. Follow your six on the leaderboard once play begins.</p>
              <a className="pg-btn" href="/2027/leaderboard" style={{ width: '100%', boxSizing: 'border-box' }}>View the leaderboard</a>
            </>
          ) : (
            <>
              <div className="pg-k y">Entry received · One step left</div>
              <h3 className="pg-serif">Pay the Chairman to make it official.</h3>
              <div className="pg-code"><span className="pg-k">Your Venmo note</span><b>{code}</b></div>
              <a className="pg-btn" href={venmoUrl} target="_blank" rel="noopener noreferrer" style={{ width: '100%', boxSizing: 'border-box' }}>Pay ${POOL.entryFee} on Venmo</a>
              <p className="pg-muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
                Opens Venmo to @{POOL.venmoHandle} with ${POOL.entryFee} and your note filled in. Leave the note as is so your payment matches your entry. The Chairman confirms payments each night.
              </p>
              {!POOL.entriesOpen && <p className="pg-muted" style={{ margin: 0, fontSize: 12 }}>Preview mode: this entry was not saved.</p>}
            </>
          )}
        </div>
      </div>

      <div className="pg-action">
        {step === 'picks' ? (
          <>
            <span className="pg-serif" style={{ fontStyle: 'italic', fontSize: 20 }}>{count} of {total} picked</span>
            <button type="button" className="pg-btn" style={{ minHeight: 46 }} onClick={nextTab}>{picksDone ? 'Review' : 'Next'}</button>
          </>
        ) : (
          <>
            <span className="pg-serif" style={{ fontStyle: 'italic', fontSize: 20 }}>{paid ? 'Paid and confirmed' : status === 'submitted' ? 'Entry received' : 'Review and submit'}</span>
            {status !== 'submitted' && <button type="button" className="pg-btn ghost" style={{ minHeight: 46 }} onClick={() => { setStep('picks'); window.scrollTo({ top: 0 }); }}>Edit picks</button>}
          </>
        )}
      </div>
    </form>
  );
}
