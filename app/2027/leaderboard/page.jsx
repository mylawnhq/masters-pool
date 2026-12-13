import Masthead from '@/components/pg/Masthead';
import TabBar from '@/components/pg/TabBar';
import LeaderboardPG from '@/components/pg/LeaderboardPG';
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
  // The access-code gate in the /2027 layout covers this page, so patrons' names stay behind it.
  return (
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
}
