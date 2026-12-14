'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { POOL } from '@/data/pool2027';
import { fmtPar } from '@/lib/pool2027-shared';
import { EMAIL_KEY } from './WelcomeForm';

/*
 * Picks, one decision at a time, with the patron's card always in view.
 * The stage shows a single question (a group, a tiebreaker, or signing the card). The card lists
 * every slot still to fill, so nobody misses the tiebreakers or the payment step. Same data,
 * Drafts are kept on the device under DRAFT_KEY; submitting posts to /api/2027/entries.
 */
const DRAFT_KEY = 'mmp2027_entry';
const WORD = ['', 'one', 'two', 'three'];
const emptyPicks = () => Object.fromEntries(POOL.groups.map((g) => [g.key, []]));
/** Lower case with accents removed, so "hojgaard" finds "H\u00f8jgaard" and "aberg" finds "\u00c5berg". */
const plain = (v) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00f8/gi, 'o').toLowerCase();
const LONG = 16; // groups bigger than this get a search box
const split = (n) => { const i = n.indexOf(' '); return i < 0 ? ['', n] : [n.slice(0, i), n.slice(i + 1)]; };
const STEPS = [...POOL.groups.map((g) => ({ id: g.key, kind: 'group', group: g, label: g.name })),
  { id: 'amateur', kind: 'amateur', label: 'Low amateur' }, { id: 'score', kind: 'score', label: 'Winning score' }, { id: 'sign', kind: 'sign', label: 'Sign your card' }];

export default function PickFlow() {
  const [picks, setPicks] = useState(emptyPicks);
  const [amateur, setAmateur] = useState('');
  const [score, setScore] = useState(POOL.winningScore.start);
  const [scoreSet, setScoreSet] = useState(false);
  const [who, setWho] = useState({ name: '', email: '', phone: '', venmo: '' });
  const [at, setAt] = useState(0);
  const [status, setStatus] = useState('draft'); // draft | saving | submitted
  const [code, setCode] = useState('');
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [me, setMe] = useState(null);
  const [signedIn, setSignedIn] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [justSet, setJustSet] = useState('');
  const [hold, setHold] = useState(false); // true for a moment after the step changes, so a stray tap cannot land on the new step
  const [nudge, setNudge] = useState('');
  const [find, setFind] = useState(''); // name filter, offered on long groups
  const holdTimer = useRef(null);
  const timer = useRef(null);
  const stage = useRef(null);

  const doneOf = (s, p = picks, a = amateur, sc = scoreSet) => (s.kind === 'group' ? p[s.id].length === s.group.pick : s.kind === 'amateur' ? !!a : s.kind === 'score' ? sc : false);

  useEffect(() => {
    let draft = null;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      const email = sessionStorage.getItem(EMAIL_KEY);
      if (email) setWho((w) => (w.email ? w : { ...w, email }));
    } catch {}
    if (draft) {
      const p = { ...emptyPicks(), ...draft.picks };
      setPicks(p); setAmateur(draft.amateur || ''); setScore(draft.score ?? POOL.winningScore.start); setScoreSet(!!draft.scoreSet);
      setWho((w) => ({ ...w, ...draft.who })); setCode(draft.code || '');
      if (draft.status === 'submitted') { setStatus('submitted'); setAt(STEPS.length - 1); }
      else { const first = STEPS.findIndex((s) => !doneOf(s, p, draft.amateur, !!draft.scoreSet)); setAt(first < 0 ? STEPS.length - 1 : first); }
    }
    setLoaded(true);
    fetch('/api/2027/patron/me').then((r) => r.json()).then((out) => {
      if (!out.signedIn) { setSignedIn(false); return; }
      setSignedIn(true); setMe(out);
      setWho((w) => ({ name: w.name || out.patron.name, email: out.patron.email, phone: w.phone || out.patron.phone, venmo: w.venmo || out.patron.venmo.replace(/^@/, '') }));
      if (out.entry) {
        setPicks({ ...emptyPicks(), ...out.entry.picks }); setAmateur(out.entry.amateur || ''); if (Number.isInteger(out.entry.score)) { setScore(out.entry.score); setScoreSet(true); }
        setCode(out.entry.code || ''); setPaid(out.entry.status === 'paid'); setStatus('submitted'); setAt(STEPS.length - 1);
      }
    }).catch(() => setSignedIn(false));
    return () => { clearTimeout(timer.current); clearTimeout(holdTimer.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ picks, amateur, score, scoreSet, who, code, status: status === 'submitted' ? 'submitted' : 'draft' })); } catch {}
  }, [loaded, picks, amateur, score, scoreSet, who, code, status]);

  const locked = status !== 'draft';
  const step = STEPS[at];
  const total = POOL.groups.reduce((n, g) => n + g.pick, 0);
  const count = POOL.groups.reduce((n, g) => n + picks[g.key].length, 0);
  const firstOpen = STEPS.findIndex((s) => s.kind !== 'sign' && !doneOf(s));
  const allSet = firstOpen < 0;
  const emailOk = /^\S+@\S+\.\S+$/.test(who.email.trim());
  const detailTodo = !who.name.trim() ? 'Add your full name' : !emailOk ? 'Add your email' : !who.venmo.trim() ? 'Add your Venmo username' : '';

  const go = (i) => {
    clearTimeout(timer.current); clearTimeout(holdTimer.current);
    setJustSet(''); setNudge(''); setFind(''); setAt(i); setSheet(false);
    setHold(true); holdTimer.current = setTimeout(() => setHold(false), 450);
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };
  /** The Next button never skips an unfinished step: it says what is missing instead. Skip ahead is the explicit way past. */
  const next = () => {
    if (hold || justSet) return; // already on the way to the next step
    if (allSet) { go(STEPS.length - 1); return; }
    if (doneOf(step)) { go(nextAfter(at)); return; }
    const left = step.kind === 'group' ? step.group.pick - picks[step.id].length : 0;
    setNudge(step.kind === 'group' ? `Choose ${WORD[left] || left} more` : step.kind === 'amateur' ? 'Choose your low amateur' : 'Lock in a score');
    clearTimeout(holdTimer.current); holdTimer.current = setTimeout(() => setNudge(''), 1800);
  };
  /** Next unfinished step after this one, or the signing step when everything is chosen. */
  const nextAfter = (i, p = picks, a = amateur, sc = scoreSet) => { for (let k = i + 1; k < STEPS.length - 1; k++) if (!doneOf(STEPS[k], p, a, sc)) return k; const any = STEPS.findIndex((s) => s.kind !== 'sign' && !doneOf(s, p, a, sc)); return any < 0 ? STEPS.length - 1 : any; };
  const advanceSoon = (label, p, a, sc) => { setJustSet(label); clearTimeout(timer.current); timer.current = setTimeout(() => go(nextAfter(at, p, a, sc)), 750); };

  const toggle = (g, name) => {
    if (locked || hold) return;
    const have = picks[g.key];
    const next = have.includes(name) ? have.filter((x) => x !== name) : have.length < g.pick ? [...have, name] : [...have.slice(1), name];
    const p = { ...picks, [g.key]: next };
    setPicks(p);
    if (next.length === g.pick && !have.includes(name)) advanceSoon(g.name, p, amateur, scoreSet); else { clearTimeout(timer.current); setJustSet(''); }
  };
  const chooseAmateur = (a) => { if (locked || hold) return; setAmateur(a); advanceSoon('Low amateur', picks, a, scoreSet); };
  const lockScore = () => { setScoreSet(true); go(nextAfter(at, picks, amateur, true)); };

  const submit = async (e) => {
    e.preventDefault();
    if (!allSet || detailTodo || status !== 'draft') return;
    setError(''); setStatus('saving');
    try {
      const res = await fetch('/api/2027/entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...who, picks, amateur, score }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || '');
      setCode(out.code); setStatus('submitted');
    } catch (err) { setError(err.message || 'Your entry did not save. Check your connection and try again.'); setStatus('draft'); }
  };

  const venmoUrl = `https://venmo.com/${POOL.venmoHandle}?txn=pay&amount=${POOL.entryFee}&note=${encodeURIComponent(code)}`;
  const field = (id, label, key, props = {}) => (
    <div className="pg-field">
      <label className="pg-k" htmlFor={id}>{label}</label>
      <input id={id} value={who[key]} disabled={locked} onChange={(e) => setWho((w) => ({ ...w, [key]: e.target.value }))} {...props} />
    </div>
  );
  const first = (me?.patron?.name || '').split(' ')[0];
  const nextLabel = allSet ? 'Sign your card' : `Next: ${STEPS[firstOpen].label}`;

  /* ---------- the card: every slot, always visible ---------- */
  const slots = useMemo(() => POOL.groups.flatMap((g, gi) => Array.from({ length: g.pick }, (_, k) => ({ stepIndex: gi, group: g.name, name: picks[g.key][k] || '' }))), [picks]);
  const card = (
    <div className={'pk-card' + (status === 'submitted' ? ' signed' : '')}>
      <div className="pk-card-head">
        <div>
          <div className="pg-k">{POOL.year} &middot; Patron&rsquo;s card</div>
          <div className="pk-card-name pg-serif">{who.name.trim() || (first ? first : 'Your six')}</div>
        </div>
        <div className="pk-card-count pg-serif"><b>{count}</b><span>of {total}</span></div>
      </div>
      <ol className="pk-slots">
        {slots.map((s, i) => (
          <li key={i} className={(s.name ? 'set' : '') + (s.stepIndex === at ? ' here' : '')}>
            <button type="button" disabled={locked} onClick={() => go(s.stepIndex)} aria-label={`${s.group}: ${s.name || 'not chosen'}. Change`}>
              <span className="n pg-serif">{i + 1}</span>
              <span className="who pg-serif">{s.name ? <em key={s.name}>{s.name}</em> : <i>{s.group}</i>}</span>
              <span className="grp pg-k">{s.name ? s.group.replace('Group ', '') : ''}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="pk-ties">
        <button type="button" disabled={locked} className={(amateur ? 'set' : '') + (step.kind === 'amateur' ? ' here' : '')} onClick={() => go(POOL.groups.length)}>
          <span className="pg-k">Low amateur</span><b>{amateur || '—'}</b>
        </button>
        <button type="button" disabled={locked} className={(scoreSet ? 'set' : '') + (step.kind === 'score' ? ' here' : '')} onClick={() => go(POOL.groups.length + 1)}>
          <span className="pg-k">Winning score</span><b className={scoreSet && score < 0 ? 'pg-red' : ''}>{scoreSet ? fmtPar(score) : '—'}</b>
        </button>
      </div>
      <div className="pk-card-foot">
        {status === 'submitted'
          ? <span className={'pk-stamp' + (paid ? ' paid' : '')}>{paid ? 'Paid' : 'Awaiting payment'}</span>
          : at === (allSet ? STEPS.length - 1 : firstOpen)
            ? <div className="pk-upnow pg-k">{allSet ? 'All chosen \u00b7 add your details to submit' : `Up now \u00b7 ${STEPS[firstOpen].label}`}</div>
            : <button type="button" className="pg-btn" onClick={() => go(allSet ? STEPS.length - 1 : firstOpen)}>{nextLabel}</button>}
        {status !== 'submitted' && <p className="pg-muted">Picks count once you pay the Chairman ${POOL.entryFee} on Venmo.</p>}
      </div>
    </div>
  );

  /* ---------- the stage: one question ---------- */
  const tiles = (names, isOn, onPick, full, dense) => (
    <div className={'pk-tiles' + (full ? ' full' : '') + (dense ? ' dense' : '')}>
      {names.map((name) => {
        const on = isOn(name); const [f, l] = split(name);
        return (
          <button type="button" key={name} className={'pk-tile' + (on ? ' on' : '')} aria-pressed={on} disabled={locked} onClick={() => onPick(name)}>
            <span className="f">{f}</span><span className="l pg-serif">{l}</span><i aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );

  let body;
  if (step.kind === 'group') {
    const g = step.group; const have = picks[g.key];
    const q = plain(find.trim());
    const shown = q ? g.golfers.filter((n) => plain(n).includes(q)) : g.golfers;
    body = (
      <>
        <div className="pk-q stick">
          <div className="pg-k">{g.name} &middot; {g.golfers.length} golfers &middot; <b className={have.length === g.pick ? 'pg-green' : ''}>{have.length} of {g.pick} chosen</b></div>
          <h2 className="pg-serif">Pick {WORD[g.pick]} from {g.name}</h2>
          {g.golfers.length > LONG && (
            <div className="pk-find">
              <input type="search" aria-label={`Find a golfer in ${g.name}`} placeholder="Find a golfer" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" value={find} onChange={(e) => setFind(e.target.value)} />
              {find && <button type="button" aria-label="Clear search" onClick={() => setFind('')}>&times;</button>}
            </div>
          )}
        </div>
        {tiles(shown, (n) => have.includes(n), (n) => toggle(g, n), have.length === g.pick, g.golfers.length > 30)}
        {q && shown.length === 0 && <p className="pg-muted pk-fine">Nobody in {g.name} matches &ldquo;{find.trim()}&rdquo;.</p>}
        {POOL.fieldIsSample && <p className="pg-muted pk-fine">Last year&rsquo;s groups, shown as a stand-in. The {POOL.year} groups load when the Chairman sets them.</p>}
      </>
    );
  } else if (step.kind === 'amateur') {
    body = (
      <>
        <div className="pk-q"><div className="pg-k">Tiebreaker one</div><h2 className="pg-serif">Who will be low amateur?</h2></div>
        {tiles(POOL.amateurs, (n) => amateur === n, chooseAmateur, !!amateur)}
        {POOL.fieldIsSample && <p className="pg-muted pk-fine">{POOL.year} amateurs to be announced.</p>}
      </>
    );
  } else if (step.kind === 'score') {
    body = (
      <>
        <div className="pk-q"><div className="pg-k">Tiebreaker two</div><h2 className="pg-serif">What will the winning score be?</h2></div>
        <div className="pk-score">
          <button type="button" aria-label="Lower winning score" disabled={locked} onClick={() => setScore((s) => Math.max(POOL.winningScore.min, s - 1))}>&minus;</button>
          <output className={'pg-serif' + (score < 0 ? ' pg-red' : '')} key={score}>{fmtPar(score)}</output>
          <button type="button" aria-label="Raise winning score" disabled={locked} onClick={() => setScore((s) => Math.min(POOL.winningScore.max, s + 1))}>+</button>
        </div>
        <input className="pk-range" type="range" aria-label="Winning score to par" min={POOL.winningScore.min} max={POOL.winningScore.max} step={1} value={score} disabled={locked} onChange={(e) => setScore(Number(e.target.value))} />
        <div className="pk-range-ends pg-k"><span>{fmtPar(POOL.winningScore.min)}</span><span className="mid" style={{ left: `${(-POOL.winningScore.min / (POOL.winningScore.max - POOL.winningScore.min)) * 100}%` }}>Even</span><span>{fmtPar(POOL.winningScore.max)}</span></div>
        <button type="button" className="pg-btn pk-lock" disabled={locked} onClick={lockScore}>Lock in {fmtPar(score)}</button>
      </>
    );
  } else if (status !== 'submitted') {
    body = (
      <form onSubmit={submit} noValidate className="pk-sign">
        <div className="pk-q"><div className="pg-k">Last step</div><h2 className="pg-serif">Sign your card</h2></div>
        {!allSet && (
          <div className="pk-missing">
            <b>Not finished yet.</b>
            {STEPS.map((s, i) => (s.kind !== 'sign' && !doneOf(s) ? <button type="button" key={s.id} className="pg-green" onClick={() => go(i)}>{s.label}</button> : null))}
          </div>
        )}
        {field('pk-name', 'Full name', 'name', { autoComplete: 'name' })}
        {field('pk-mail', 'Email', 'email', { type: 'email', autoComplete: 'email', readOnly: !!signedIn })}
        {field('pk-venmo', 'Your Venmo username', 'venmo', { placeholder: '@your-venmo', autoCapitalize: 'none', spellCheck: false })}
        {field('pk-phone', 'Mobile number (optional)', 'phone', { type: 'tel', autoComplete: 'tel' })}
        <button type="submit" className="pg-btn" disabled={!allSet || !!detailTodo || status === 'saving'}>{status === 'saving' ? 'Saving…' : 'Submit my entry'}</button>
        {allSet && detailTodo && <p className="pg-muted pk-fine">{detailTodo} to submit.</p>}
        {error && <p role="alert" className="pg-red pk-fine">{error}</p>}
        {!POOL.entriesOpen && <p className="pg-muted pk-fine">Preview mode: entries are not open, so nothing is saved.</p>}
      </form>
    );
  } else {
    body = (
      <div className="pk-done">
        {paid ? (
          <>
            <div className="pk-q"><div className="pg-k">Paid and confirmed</div><h2 className="pg-serif">You&rsquo;re officially in.</h2></div>
            <p className="pg-muted">Your payment was matched to this entry. Follow your six on the leaderboard once play begins.</p>
            <Link className="pg-btn" href="/2027/leaderboard">View the leaderboard</Link>
          </>
        ) : (
          <>
            <div className="pk-q"><div className="pg-k">Entry received &middot; one step left</div><h2 className="pg-serif">Pay the Chairman to make it official.</h2></div>
            <div className="pk-note"><span className="pg-k">Your Venmo note</span><b className="pg-serif">{code}</b></div>
            <a className="pg-btn pg-pulse" href={venmoUrl} target="_blank" rel="noopener noreferrer">Pay ${POOL.entryFee} on Venmo</a>
            <p className="pg-muted">Opens Venmo to @{POOL.venmoHandle} with ${POOL.entryFee} and your note filled in. Leave the note as is so your payment matches your entry.</p>
            {!POOL.entriesOpen && <p className="pg-muted pk-fine">Preview mode: this entry was not saved.</p>}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="pk">
      {me && status === 'draft' && (
        <p className="pk-hello"><b className="pg-serif">{first ? `Welcome back, ${first}.` : 'You are signed in.'}</b>{me.history?.[0] ? ` Last time out you finished ${me.history[0].finish}${me.history[0].entries ? ` of ${me.history[0].entries}` : ''}.` : ''}</p>
      )}
      {signedIn === false && status === 'draft' && (
        <p className="pk-hello">Entered before? <a href="/2027/signin?next=/2027/enter" className="pg-green">Sign in</a> to bring back your name and Venmo.</p>
      )}

      <div className="pk-grid">
        <section className="pk-stage" ref={stage} aria-live="polite">
          <nav className="pk-rail" aria-label="Steps">
            {STEPS.map((s, i) => (
              <button type="button" key={s.id} disabled={locked && s.kind !== 'sign'} className={(i === at ? 'here' : '') + (doneOf(s) || (s.kind === 'sign' && status === 'submitted') ? ' done' : '')} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)}>
                <i /><span>{s.kind === 'group' ? s.label.replace('Group ', '') : s.kind === 'amateur' ? 'Amateur' : s.kind === 'score' ? 'Score' : 'Sign'}</span>
              </button>
            ))}
          </nav>
          <div className={'pk-body' + (hold ? ' hold' : '')} key={step.id + status}>
            {body}
            {justSet && <div className="pk-set" role="status"><span>&#10003;</span> {justSet} set</div>}
            {nudge && <div className="pk-set warn" role="alert">{nudge}</div>}
          </div>
          {status === 'draft' && step.kind !== 'sign' && (
            <div className="pk-nav">
              <button type="button" className="pg-k pg-green" disabled={at === 0} onClick={() => go(at - 1)}>&lsaquo; Back</button>
              {step.kind !== 'score' && <button type="button" className="pg-k pg-green" onClick={() => go(Math.min(at + 1, STEPS.length - 1))}>Skip ahead &rsaquo;</button>}
            </div>
          )}
        </section>
        <aside className={'pk-side' + (sheet ? ' open' : '')}>{card}</aside>
      </div>

      {/* Phones: the card lives in a tray along the bottom. */}
      <div className="pk-tray">
        <button type="button" className="pk-pips" onClick={() => setSheet((v) => !v)} aria-expanded={sheet} aria-label={`Your card: ${count} of ${total} picked. ${sheet ? 'Close' : 'Open'}`}>
          <span className="dots">{slots.map((s, i) => <i key={i} className={(s.name ? 'on' : '') + (s.stepIndex === at ? ' here' : '')} />)}<i className={'sq' + (amateur ? ' on' : '')} /><i className={'sq' + (scoreSet ? ' on' : '')} /></span>
          <span className="pg-k">{sheet ? 'Close card' : `${count} of ${total} · view card`}</span>
        </button>
        {status === 'draft' && step.kind !== 'sign' && <button type="button" className="pg-btn" onClick={next}>{allSet ? 'Sign' : 'Next'}</button>}
      </div>
      {sheet && <button type="button" className="pk-scrim" aria-label="Close card" onClick={() => setSheet(false)} />}
    </div>
  );
}
