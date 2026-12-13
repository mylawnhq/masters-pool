import Masthead from '@/components/pg/Masthead';
import EntryFlow from '@/components/pg/EntryFlow';
import { POOL } from '@/data/pool2027';

export default function Enter2027() {
  return (
    <div className="pg-wrap pg-wrap-enter">
      <Masthead
        current="/2027/enter"
        left={`Entries open · Picks due ${POOL.deadlineLabel}`}
        right={`$${POOL.entryFee} entry · One entry per patron`}
      />
      <EntryFlow />
    </div>
  );
}
