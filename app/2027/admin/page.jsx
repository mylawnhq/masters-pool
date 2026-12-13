import Masthead from '@/components/pg/Masthead';
import AdminPG from '@/components/pg/AdminPG';
import { POOL } from '@/data/pool2027';
import { isConfigured } from '@/lib/server/admin';
import { SAMPLE_CSV } from '@/lib/server/sample2027';

export const dynamic = 'force-dynamic';

export default function Admin2027() {
  return (
    <div className="pg-wrap">
      <Masthead current="/2027/admin" left="Commissioner tools" right={`$${POOL.entryFee} entry · Venmo @${POOL.venmoHandle}`} />
      {/* The sample statement is only sent to the browser when there is no real data to protect. */}
      <AdminPG sampleCsv={isConfigured() ? '' : SAMPLE_CSV} />
    </div>
  );
}
