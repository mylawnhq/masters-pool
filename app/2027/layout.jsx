import './pg.css';
import { POOL } from '@/data/pool2027';
import Gate from '@/components/pg/Gate';

const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://mendozas-masters-pool.vercel.app';
// Plain words only: Messages was showing just "2027" when the title had a dash in it.
const TITLE = `${POOL.host} ${POOL.poolName} ${POOL.year}`;
const BLURB = `Pick six golfers. $${POOL.entryFee} entry. Picks due ${POOL.deadlineLabel}.`;

// The title, blurb and picture here are what shows when the link is texted or posted.
export const metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: `Pick six golfers and follow the ${POOL.year} pool standings.`,
  openGraph: { title: TITLE, description: BLURB, type: 'website', siteName: `${POOL.host} ${POOL.poolName}` },
  twitter: { card: 'summary_large_image', title: TITLE, description: BLURB },
};

export default function Layout2027({ children }) {
  return <div className="pg"><Gate>{children}</Gate></div>;
}
