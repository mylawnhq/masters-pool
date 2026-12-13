import Masthead from '@/components/pg/Masthead';
import TabBar from '@/components/pg/TabBar';
import LeaderboardPG from '@/components/pg/LeaderboardPG';
import PasswordGate from '@/components/PasswordGate';
import { POOL } from '@/data/pool2027';
import { getPool2027 } from '@/lib/pool2027';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const MODE_LINE = {
  earnings: 'Ranked by combined earnings',
  score: 'Ranked by combined score to par',
  none: 'Standings begin with the first tee shot',
};

export default async function Leaderboard2027() {
  const pool = await getPool2027();
  const live = pool.source === 'live';
  const page = (
    <>
      <div className="pg-wrap">
        <Masthead
          current="/2027/leaderboard"
          left={live ? MODE_LINE[pool.mode] : 'Sample data · Entries not open yet'}
          right={`${pool.entered} ${live ? 'patrons' : 'sample patrons'} · $${POOL.entryFee} entry`}
        />
        <LeaderboardPG pool={pool} />
      </div>
      <TabBar current="/2027/leaderboard" />
    </>
  );
  // Real entries carry patrons' names, so they sit behind the same pool code as the main site.
  return live ? <PasswordGate>{page}</PasswordGate> : page;
}
