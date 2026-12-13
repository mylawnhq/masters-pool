import Link from 'next/link';
import Masthead from '@/components/pg/Masthead';
import TabBar from '@/components/pg/TabBar';
import { POOL } from '@/data/pool2027';
import { getPool2027 } from '@/lib/pool2027';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function Welcome2027() {
  const pool = await getPool2027();
  const live = pool.source === 'live';
  return (
    <>
      <div className="pg-wrap">
        <Masthead
          current="/2027"
          left={`Entries open · Picks due ${POOL.deadlineLabel}`}
          right={POOL.place}
        />

        <section className="pg-fade" style={{ '--i': 1, textAlign: 'center', padding: '34px 0 30px' }}>
          <p className="pg-serif pg-muted" style={{ margin: 0, fontStyle: 'italic', fontSize: 'clamp(22px, 5.5vw, 30px)', lineHeight: 1.15 }}>
            Six golfers. Four groups. Most earnings wins.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 24 }}>
            <Link href="/enter" className="pg-btn">Make my picks</Link>
            <Link href="/2027/leaderboard" className="pg-btn ghost">View the leaderboard</Link>
          </div>
        </section>

        <div className="pg-facts pg-fade" style={{ '--i': 2 }}>
          <div>
            <div className="n">{live ? pool.entered : '—'}</div>
            <div className="pg-k" style={{ marginTop: 6 }}>Entered</div>
          </div>
          <div>
            <div className="n">${POOL.entryFee}</div>
            <div className="pg-k" style={{ marginTop: 6 }}>Entry</div>
          </div>
          <div>
            <div className="n">{POOL.deadlineShort}</div>
            <div className="pg-k" style={{ marginTop: 6 }}>Picks due</div>
          </div>
        </div>

        <section className="pg-cols pg-fade" style={{ '--i': 3, marginTop: 36 }}>
          <div>
            <div className="pg-k">One</div>
            <h3>Pick your six</h3>
            <p>One golfer from Group 1, two from Group 2, two from Group 3 and one from Group 4. Add your two tiebreakers: low amateur and the winning score.</p>
          </div>
          <div>
            <div className="pg-k">Two</div>
            <h3>Pay the Chairman</h3>
            <p>Your picks are not valid until paid. Send ${POOL.entryFee} on Venmo to @{POOL.venmoHandle} with the note already filled in. One entry per patron.</p>
          </div>
          <div>
            <div className="pg-k">Three</div>
            <h3>Follow it on Sunday</h3>
            <p>The leaderboard ranks every patron by the combined earnings of their six golfers and updates as the tournament is played.</p>
          </div>
        </section>
      </div>
      <TabBar current="/2027" />
    </>
  );
}
