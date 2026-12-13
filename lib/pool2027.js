import { createClient } from '@supabase/supabase-js';
import { POOL } from '@/data/pool2027';
import { posNumber } from './pool2027-shared';

const PICK_KEYS = ['group1', 'group2a', 'group2b', 'group3a', 'group3b', 'group4'];

// Clearly-labelled sample pool, used only when Supabase has no confirmed entries
// (or no keys are configured), so the pages can be previewed before entries open.
const SAMPLE_GOLFERS = {
  'Scottie Scheffler': ['T3', -9, 1190000], 'Rory McIlroy': ['1', -12, 4500000], 'Bryson DeChambeau': ['2', -10, 2430000],
  'Jon Rahm': ['T5', -7, 819000], 'Collin Morikawa': ['T5', -7, 819000], 'Tommy Fleetwood': ['T12', -4, 399000],
  'Hideki Matsuyama': ['T8', -6, 609000], 'Jordan Spieth': ['T21', -2, 168000], 'Justin Thomas': ['T15', -3, 315000],
  'Viktor Hovland': ['T12', -4, 399000], 'Cameron Young': ['T8', -6, 609000], 'Matt Fitzpatrick': ['T21', -2, 168000],
  'Shane Lowry': ['T8', -6, 609000], 'Corey Conners': ['T15', -3, 315000], 'Sungjae Im': ['T12', -4, 399000],
  'Sam Burns': ['T21', -2, 168000], 'Max Homa': ['T32', 1, 84000], 'Cameron Smith': ['T15', -3, 315000],
  'Akshay Bhatia': ['T32', 1, 84000], 'Robert MacIntyre': ['T21', -2, 168000], 'Zach Johnson': ['T32', 1, 84000],
  'Danny Willett': ['T45', 5, 35000], 'Fred Couples': ['T45', 5, 35000], 'Vijay Singh': ['48', 6, 30000],
};
const SAMPLE_ENTRIES = [
  ['Cody G.', 'Rory McIlroy', 'Collin Morikawa', 'Viktor Hovland', 'Shane Lowry', 'Sungjae Im', 'Zach Johnson'],
  ['Andrew R.', 'Rory McIlroy', 'Collin Morikawa', 'Jordan Spieth', 'Corey Conners', 'Sam Burns', 'Danny Willett'],
  ['Derek B.', 'Bryson DeChambeau', 'Hideki Matsuyama', 'Tommy Fleetwood', 'Shane Lowry', 'Cameron Smith', 'Fred Couples'],
  ['Matt S.', 'Bryson DeChambeau', 'Tommy Fleetwood', 'Justin Thomas', 'Corey Conners', 'Akshay Bhatia', 'Vijay Singh'],
  ['Jim D.', 'Bryson DeChambeau', 'Collin Morikawa', 'Cameron Young', 'Sungjae Im', 'Max Homa', 'Zach Johnson'],
  ['Nathan C.', 'Rory McIlroy', 'Cameron Young', 'Matt Fitzpatrick', 'Cameron Smith', 'Robert MacIntyre', 'Vijay Singh'],
  ['Brandon H.', 'Scottie Scheffler', 'Cameron Young', 'Matt Fitzpatrick', 'Sam Burns', 'Max Homa', 'Danny Willett'],
  ['Matt K.', 'Jon Rahm', 'Viktor Hovland', 'Jordan Spieth', 'Shane Lowry', 'Akshay Bhatia', 'Zach Johnson'],
  ['Alex M.', 'Scottie Scheffler', 'Collin Morikawa', 'Tommy Fleetwood', 'Shane Lowry', 'Corey Conners', 'Zach Johnson'],
  ['Chris P.', 'Jon Rahm', 'Hideki Matsuyama', 'Justin Thomas', 'Sungjae Im', 'Robert MacIntyre', 'Fred Couples'],
  ['Sam T.', 'Scottie Scheffler', 'Hideki Matsuyama', 'Viktor Hovland', 'Cameron Smith', 'Sam Burns', 'Danny Willett'],
  ['Luke W.', 'Bryson DeChambeau', 'Jordan Spieth', 'Matt Fitzpatrick', 'Corey Conners', 'Max Homa', 'Vijay Singh'],
];

function samplePool() {
  const rows = SAMPLE_ENTRIES.map(([name, ...golfers], i) => ({
    id: 's' + i,
    name,
    picks: golfers.map((g) => ({ name: g, pos: SAMPLE_GOLFERS[g][0], score: SAMPLE_GOLFERS[g][1], earnings: SAMPLE_GOLFERS[g][2] })),
  }));
  return { source: 'sample', mode: 'earnings', rows, leaders: leadersFrom(SAMPLE_GOLFERS), entered: rows.length, updatedAt: null };
}

function leadersFrom(map) {
  return Object.entries(map)
    .map(([name, [pos, score]]) => ({ name, pos, score }))
    .filter((g) => g.pos)
    .sort((a, b) => posNumber(a.pos) - posNumber(b.pos) || (a.score ?? 99) - (b.score ?? 99))
    .slice(0, 6);
}

/** Loads the pool for the 2027 pages: confirmed entries with each golfer's position, score and earnings. */
export async function getPool2027() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return samplePool();
  try {
    const sb = createClient(url, key);
    const [entriesRes, earnRes, boardRes] = await Promise.all([
      // Safe public view: confirmed entries, names and picks only (see the 2027 migration).
      sb.from('entries_public').select('id, name, group1, group2a, group2b, group3a, group3b, group4').eq('year', POOL.year).order('name'),
      sb.from('golfer_earnings').select('golfer_name, earnings'),
      sb.from('golfer_leaderboard').select('golfer_name, position, score_to_par, status, updated_at'),
    ]);
    const entries = entriesRes.data || [];
    if (entriesRes.error || entries.length === 0) return samplePool();

    const golfers = {};
    let updatedAt = null;
    (boardRes.data || []).forEach((r) => {
      golfers[r.golfer_name] = [r.position, r.score_to_par, 0];
      if (r.updated_at && (!updatedAt || r.updated_at > updatedAt)) updatedAt = r.updated_at;
    });
    let anyEarnings = false;
    (earnRes.data || []).forEach((r) => {
      const amt = Number(r.earnings) || 0;
      if (amt > 0) anyEarnings = true;
      golfers[r.golfer_name] = [golfers[r.golfer_name]?.[0] ?? null, golfers[r.golfer_name]?.[1] ?? null, amt];
    });

    const rows = entries.map((e) => ({
      id: String(e.id),
      name: e.name,
      picks: PICK_KEYS.map((k) => e[k]).filter(Boolean).map((g) => ({
        name: g, pos: golfers[g]?.[0] ?? null, score: golfers[g]?.[1] ?? null, earnings: golfers[g]?.[2] ?? 0,
      })),
    }));
    const mode = anyEarnings ? 'earnings' : (boardRes.data || []).length ? 'score' : 'none';
    return { source: 'live', mode, rows, leaders: leadersFrom(golfers), entered: rows.length, updatedAt };
  } catch {
    return samplePool();
  }
}
