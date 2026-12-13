import './pg.css';
import { POOL } from '@/data/pool2027';
import Gate from '@/components/pg/Gate';

export const metadata = {
  title: `${POOL.host} ${POOL.poolName} — ${POOL.year}`,
  description: `Pick six golfers and follow the ${POOL.year} pool standings.`,
};

export default function Layout2027({ children }) {
  return <div className="pg"><Gate>{children}</Gate></div>;
}
