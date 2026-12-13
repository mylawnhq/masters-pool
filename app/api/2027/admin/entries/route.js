import { NextResponse } from 'next/server';
import { POOL } from '@/data/pool2027';
import { adminDb, isAdmin, isConfigured } from '@/lib/server/admin';
import { SAMPLE_ENTRIES } from '@/lib/server/sample2027';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const COLS = 'id, name, email, phone, venmo, payment_code, status, submitted_at, confirmed_at';

export async function GET() {
  if (!isConfigured()) return NextResponse.json({ sample: true, entries: SAMPLE_ENTRIES });
  if (!isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const { data, error } = await adminDb().from('entries').select(COLS).eq('year', POOL.year).order('submitted_at', { ascending: false });
  if (error) return NextResponse.json({ error: 'Could not load entries. Has the 2027 migration been run?' }, { status: 500 });
  return NextResponse.json({ sample: false, entries: data });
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
