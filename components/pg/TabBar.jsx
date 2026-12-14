import Link from 'next/link';

const TABS = [
  { href: '/2027', label: 'Home' },
  { href: '/2027/leaderboard', label: 'Leaderboard' },
  { href: '/2027/enter', label: 'My entry' },
  { href: '/2027/par3', label: 'Par 3' },
];

/** Floating frosted tab bar, phones only (the masthead carries the links on wider screens). */
export default function TabBar({ current }) {
  return (
    <nav className="pg-tabs" aria-label="Sections">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === current ? 'page' : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
