import Link from 'next/link';
import { POOL } from '@/data/pool2027';

const LINKS = [
  { href: '/2027', label: 'Home' },
  { href: '/2027/leaderboard', label: 'Leaderboard' },
  { href: '/2027/enter', label: 'My entry' },
  { href: '/2027/par3', label: 'Par 3' },
  { href: '/2027/me', label: 'My page' },
];

/** Newspaper masthead. `current` is the active href; `left`/`right` fill the dateline. */
export default function Masthead({ current, left, right }) {
  return (
    <header>
      <div className="pg-rule2" />
      <div className="pg-topline">
        <div className="pg-k">{POOL.edition} · {POOL.dates}</div>
        <nav className="pg-nav" aria-label="Sections">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="pg-k" aria-current={l.href === current ? 'page' : undefined}>{l.label}</Link>
          ))}
        </nav>
        {/* Phones have no room for the full nav here (the tab bar carries it), so the account link stands alone. */}
        <Link href="/2027/me" className="pg-k pg-acct" aria-current={current === '/2027/me' ? 'page' : undefined}>My page</Link>
      </div>
      {POOL.heroImage ? (
        <div className="pg-hero pg-fade">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={POOL.heroImage} alt={POOL.heroAlt} />
          <div className="pg-glass">
            <div className="pg-serif" style={{ fontStyle: 'italic', fontSize: 26, lineHeight: 1 }}>{POOL.host}</div>
            <h1 className="pg-serif" style={{ margin: '2px 0 0', fontWeight: 600, fontSize: 'clamp(44px, 12vw, 60px)', lineHeight: 1 }}>{POOL.poolName}</h1>
          </div>
        </div>
      ) : (
        <div className="pg-title pg-fade">
          <div className="host">{POOL.host}</div>
          <h1>{POOL.poolName}</h1>
        </div>
      )}
      <div className="pg-dateline">
        <div className="pg-k">{left}</div>
        <div className="pg-k">{right}</div>
      </div>
    </header>
  );
}
