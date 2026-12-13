'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fmtMoney, fmtPar, ordinal, rankRows } from '@/lib/pool2027-shared';

const MINE_KEY = 'mmp2027_mine';
const lastName = (n) => n.split(' ').slice(1).join(' ') || n;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Animates a number toward `value` whenever it changes. */
function CountUp({ value, format }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reducedMotion() || from.current === value) { from.current = value; setShown(value); return; }
    const start = from.current, t0 = performance.now(), dur = 700;
    let raf;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      setShown(start + (value - start) * e);
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value]);
  return <>{format(shown)}</>;
}

function Total({ row, mode }) {
  const prev = useRef(row.total);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current !== row.total) { prev.current = row.total; setFlash(true); const t = setTimeout(() => setFlash(false), 1100); return () => clearTimeout(t); }
  }, [row.total]);
  if (mode === 'none') return null;
  return (
    <span className={'pg-total' + (flash ? ' flash' : '') + (mode === 'score' && row.total < 0 ? ' pg-red' : '')}>
      {mode === 'earnings' ? <CountUp value={row.total} format={fmtMoney} /> : fmtPar(row.total)}
    </span>
  );
}

function Picks({ picks }) {
  return picks.map((p) => (
    <div className="pg-pick" key={p.name}>
      <span className="pg-k p" style={{ letterSpacing: '.06em' }}>{p.pos || '–'}</span>
      <span className="g">{p.name}</span>
      <span className={'s' + (p.score < 0 ? ' pg-red' : '')}>{fmtPar(p.score)}</span>
      <span className="e">{p.earnings ? fmtMoney(p.earnings) : '–'}</span>
    </div>
  ));
}

export default function LeaderboardPG({ pool }) {
  const router = useRouter();
  const sample = pool.source === 'sample';
  const [rows, setRows] = useState(pool.rows);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [mineId, setMineId] = useState(null);
  const [demo, setDemo] = useState(false);

  useEffect(() => { setRows(pool.rows); }, [pool.rows]);
  useEffect(() => { try { setMineId(localStorage.getItem(MINE_KEY)); } catch {} }, []);

  // Live pools: pull fresh standings every minute. Sample pools: optional simulated scoring.
  useEffect(() => {
    if (sample) return undefined;
    const t = setInterval(() => router.refresh(), 60000);
    return () => clearInterval(t);
  }, [sample, router]);
  useEffect(() => {
    if (!demo) return undefined;
    const t = setInterval(() => {
      setRows((cur) => {
        const names = [...new Set(cur.flatMap((r) => r.picks.map((p) => p.name)))];
        const hot = names[Math.floor(Math.random() * names.length)];
        const bump = 60000 + Math.floor(Math.random() * 9) * 45000;
        return cur.map((r) => ({ ...r, picks: r.picks.map((p) => (p.name === hot ? { ...p, earnings: p.earnings + bump, score: (p.score ?? 0) - 1 } : p)) }));
      });
    }, 2400);
    return () => clearInterval(t);
  }, [demo]);

  const ranked = useMemo(() => rankRows(rows, pool.mode), [rows, pool.mode]);
  const q = query.trim().toLowerCase();
  const visible = q ? ranked.filter((r) => r.name.toLowerCase().includes(q) || r.picks.some((p) => p.name.toLowerCase().includes(q))) : ranked;
  const mine = ranked.find((r) => r.id === mineId) || null;

  // FLIP: when the order changes, slide each row from where it was to where it is.
  const els = useRef(new Map());
  const tops = useRef(new Map());
  useLayoutEffect(() => {
    const next = new Map();
    els.current.forEach((el, id) => { if (el) next.set(id, el.getBoundingClientRect().top + window.scrollY); });
    if (!reducedMotion()) {
      next.forEach((top, id) => {
        const before = tops.current.get(id);
        if (before != null && Math.abs(before - top) > 1) {
          els.current.get(id).animate(
            [{ transform: `translateY(${before - top}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }],
            { duration: 620, easing: 'cubic-bezier(.2,.7,.2,1)' }
          );
        }
      });
    }
    tops.current = next;
  }, [ranked.map((r) => r.id).join('|'), openId, q]);

  const toggleMine = (id) => {
    const next = mineId === id ? null : id;
    setMineId(next);
    try { next ? localStorage.setItem(MINE_KEY, next) : localStorage.removeItem(MINE_KEY); } catch {}
  };

  return (
    <div className="pg-board">
      <section style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px 20px', marginBottom: 14 }}>
          <h2 className="pg-h2">Pool standings</h2>
          {sample && (
            <button className="pg-chip" aria-pressed={demo} onClick={() => setDemo((d) => !d)}>
              {demo && <span className="pg-dot" />}{demo ? 'Simulating live scoring' : 'Simulate live scoring'}
            </button>
          )}
        </div>
        <label className="pg-k" htmlFor="pg-q" style={{ display: 'block', marginBottom: 6 }}>Find a patron or golfer</label>
        <input id="pg-q" className="pg-search" type="search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="pg-rows" style={{ marginTop: 16 }}>
          {visible.map((r, i) => {
            const open = openId === r.id;
            return (
              <div key={r.id} ref={(el) => { el ? els.current.set(r.id, el) : els.current.delete(r.id); }} className={'pg-row' + (r.id === mineId ? ' mine' : '')} style={{ '--i': Math.min(i, 18) }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <button className="pg-row-main" aria-expanded={open} onClick={() => setOpenId(open ? null : r.id)}>
                    <span className="pg-rank">{r.rank ?? '–'}</span>
                    <span className="pg-name">
                      <b>{r.name}</b>
                      <span>{r.picks.map((p) => lastName(p.name)).join(' · ')}</span>
                    </span>
                    <Total row={r} mode={pool.mode} />
                  </button>
                  <button className="pg-star" aria-pressed={r.id === mineId} aria-label={r.id === mineId ? `Unpin ${r.name}` : `Pin ${r.name} as my entry`} onClick={() => toggleMine(r.id)}>
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={r.id === mineId ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.800 19.600l1-5.800L3.500 9.700l5.900-.8z" /></svg>
                  </button>
                </div>
                <div className={'pg-detail' + (open ? ' open' : '')}>
                  <div><div className="pg-six"><Picks picks={r.picks} /></div></div>
                </div>
              </div>
            );
          })}
          {visible.length === 0 && <p className="pg-muted" style={{ padding: '18px 4px', margin: 0, fontSize: 14 }}>No patron or golfer matches that search.</p>}
        </div>
      </section>

      <aside style={{ display: 'flex', flexDirection: 'column', gap: 28, minWidth: 0 }}>
        <div>
          <h2 className="pg-h2" style={{ marginBottom: 14 }}>Your entry</h2>
          <div className="pg-ink" style={{ padding: '20px 18px 14px' }}>
            {mine ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, paddingBottom: 14 }}>
                  <div>
                    <div className="pg-k y">{mine.name}</div>
                    <div className="pg-serif" style={{ fontSize: 52, lineHeight: 1, fontWeight: 600, marginTop: 4, color: 'var(--green)' }}>
                      {mine.rank ? ordinal(mine.rank) : '–'} <span style={{ fontStyle: 'italic', fontWeight: 500, fontSize: 20, color: 'var(--muted)' }}>of {ranked.length}</span>
                    </div>
                  </div>
                  {pool.mode !== 'none' && (
                    <div style={{ textAlign: 'right' }}>
                      <div className="pg-k">{pool.mode === 'earnings' ? 'Earnings' : 'To par'}</div>
                      <div style={{ fontSize: 22, lineHeight: 1, fontWeight: 600, marginTop: 8, fontVariantNumeric: 'lining-nums tabular-nums' }}>
                        {pool.mode === 'earnings' ? <CountUp value={mine.total} format={fmtMoney} /> : fmtPar(mine.total)}
                      </div>
                    </div>
                  )}
                </div>
                <Picks picks={mine.picks} />
              </>
            ) : (
              <>
                <div className="pg-k y">Not pinned yet</div>
                <p className="pg-serif" style={{ margin: '6px 0 6px', fontSize: 24, lineHeight: 1.15 }}>Tap the star beside your name to pin your entry here.</p>
              </>
            )}
          </div>
        </div>
        {pool.leaders.length > 0 && (
          <div>
            <h2 className="pg-h2" style={{ fontSize: 28, marginBottom: 14 }}>Tournament leaders</h2>
            <div className="pg-rows">
              {pool.leaders.map((g) => (
                <div className="pg-pick" key={g.name} style={{ minHeight: 42, borderTop: 0, borderBottom: '1px solid var(--rule)' }}>
                  <span className="pg-k p" style={{ letterSpacing: '.06em' }}>{g.pos}</span>
                  <span className="g">{g.name}</span>
                  <span className={'s' + (g.score < 0 ? ' pg-red' : '')}>{fmtPar(g.score)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
