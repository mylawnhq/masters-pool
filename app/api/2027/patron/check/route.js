import { NextResponse } from 'next/server';
import { cleanEmail, patronExists } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Public: has this email played before? Answers yes or no and nothing else, so the welcome page
 * can send returning patrons to sign in and first-year patrons straight to their picks.
 */
export async function POST(request) {
  const email = cleanEmail((await request.json().catch(() => ({}))).email);
  if (!email) return NextResponse.json({ error: 'Add a valid email.' }, { status: 400 });
  try { return NextResponse.json({ known: await patronExists(email) }); } catch { return NextResponse.json({ known: false }); }
}
