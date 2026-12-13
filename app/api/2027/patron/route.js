import { NextResponse } from 'next/server';
import { POOL } from '@/data/pool2027';
import { adminDb } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PICKS = ['group1', 'group2a', 'group2b', 'group3a', 'group3b', 'group4'];

/**
 * Returning-patron lookup by email. Returns only what the entry form needs to greet and pre-fill:
 * name, Venmo username, past finishes, and this year's entry if one exists. Never phone or email.
 */
export async function POST(request) {
  const { email } = await request.json().catch(() => ({}));
  const q = String(email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(q) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ known: false });
  try {
    const db = adminDb();
    const { data: rows } = await db.from('entries')
      .select(`name, venmo, year, status, payment_code, low_amateur, winning_score, ${PICKS.join(', ')}`)
      .ilike('email', q.replace(/[%_\\]/g, '\\$&')).order('year', { ascending: false }).limit(6);
    if (!rows?.length) return NextResponse.json({ known: false });
    const latest = rows[0];
    const mine = rows.find((r) => r.year === POOL.year);
    const { data: past } = await db.from('historical_results').select('year, finish, entries').ilike('patron_name', latest.name).order('year', { ascending: false }).limit(4);
    const entry = mine && {
      status: mine.status === 'confirmed' ? 'paid' : 'awaiting',
      code: mine.payment_code, amateur: mine.low_amateur, score: Number(mine.winning_score),
      picks: Object.fromEntries(POOL.groups.map((g) => [g.key, g.columns.map((c) => mine[c]).filter(Boolean)])),
    };
    return NextResponse.json({ known: true, name: latest.name, venmo: latest.venmo || '', history: past || [], entry: entry || null });
  } catch {
    return NextResponse.json({ known: false });
  }
}
