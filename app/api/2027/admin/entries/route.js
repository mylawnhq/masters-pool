import { NextResponse } from 'next/server';
import { POOL } from '@/data/pool2027';
import { adminDb, isAdmin, isConfigured } from '@/lib/server/admin';
import { SAMPLE_ENTRIES } from '@/lib/server/sample2027';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const COLS = 'id, name, email, phone, venmo, payment_code, status, submitted_at, confirmed_at';

export async function GET() {
  if (!isConfigured()) return NextResponse.json({ sample: true, entries: SAMPLE_ENTRIES.map((e, i) => ({ ...e, returning: i % 3 !== 0 })) });
  if (!isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const db = adminDb();
  const { data, error } = await db.from('entries').select(COLS + ', patron_id').eq('year', POOL.year).order('submitted_at', { ascending: false });
  if (error) return NextResponse.json({ error: 'Could not load entries. Has the 2027 migration been run?' }, { status: 500 });
  // Returning patron: an entry in an earlier year under the same account or email, or a past finish under the same name.
  const [{ data: past }, { data: hist }] = await Promise.all([
    db.from('entries').select('patron_id, email').lt('year', POOL.year).limit(10000),
    db.from('historical_results').select('patron_name').limit(10000),
  ]);
  const norm = (v) => String(v || '').trim().toLowerCase();
  const ids = new Set((past || []).map((r) => r.patron_id).filter(Boolean));
  const emails = new Set((past || []).map((r) => norm(r.email)).filter(Boolean));
  const names = new Set((hist || []).map((r) => norm(r.patron_name)).filter(Boolean));
  const entries = data.map(({ patron_id, ...e }) => ({ ...e, returning: ids.has(patron_id) || emails.has(norm(e.email)) || names.has(norm(e.name)) }));
  return NextResponse.json({ sample: false, entries });
}

/** Mark one entry paid or unpaid by hand. */
export async function PATCH(request) {
  if (!isConfigured()) return NextResponse.json({ saved: false });
  if (!isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const { id, paid } = await request.json().catch(() => ({}));
  if (id == null || typeof paid !== 'boolean') return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const { error } = await adminDb().from('entries')
    .update(paid ? { status: 'confirmed', confirmed_at: new Date().toISOString(), payment_note: 'Marked paid by hand' } : { status: 'pending_payment', confirmed_at: null, payment_note: null })
    .eq('id', id).eq('year', POOL.year);
  if (error) return NextResponse.json({ error: 'Could not update that entry.' }, { status: 500 });
  return NextResponse.json({ saved: true });
}
