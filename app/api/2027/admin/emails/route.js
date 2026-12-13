import { NextResponse } from 'next/server';
import { adminDb, isAdmin, isConfigured } from '@/lib/server/admin';
import { SAMPLE_ENTRIES } from '@/lib/server/sample2027';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Admin only: every distinct email that has ever entered, for pasting into BCC. */
export async function GET() {
  if (!isConfigured()) return NextResponse.json({ sample: true, emails: SAMPLE_ENTRIES.map((e) => e.email) });
  if (!isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const { data, error } = await adminDb().from('entries').select('email').not('email', 'is', null).limit(5000);
  if (error) return NextResponse.json({ error: 'Could not load emails.' }, { status: 500 });
  const emails = [...new Set(data.map((r) => String(r.email).trim().toLowerCase()).filter((e) => /^\S+@\S+\.\S+$/.test(e)))].sort();
  return NextResponse.json({ sample: false, emails });
}
