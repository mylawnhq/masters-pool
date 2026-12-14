import Masthead from '@/components/pg/Masthead';
import PickFlow from '@/components/pg/PickFlow';
import { POOL } from '@/data/pool2027';

export const metadata = { title: `Make your picks · ${POOL.host} ${POOL.poolName} ${POOL.year}` };

/** Prototype of the new picks experience. The current one stays at /2027/enter until this is approved. */
export default function Picks2027() {
  return (
    <div className="pg-wrap pk-wrap">
      <Masthead current="/2027/enter" left={`Entries open · Picks due ${POOL.deadlineLabel}`} right={`$${POOL.entryFee} entry · One entry per patron`} />
      <PickFlow />
    </div>
  );
}
