import Masthead from '@/components/pg/Masthead';
import TabBar from '@/components/pg/TabBar';
import PatronCard from '@/components/pg/PatronCard';
import { POOL } from '@/data/pool2027';

export const metadata = { title: `My page · ${POOL.host} ${POOL.poolName} ${POOL.year}` };

export default function MePage() {
  return (
    <>
      <div className="pg-wrap pg-compact">
        <Masthead current="/2027/me" left="Your page" right={`Picks due ${POOL.deadlineShort}`} />
        <PatronCard />
      </div>
      <TabBar current="/2027/me" />
    </>
  );
}
