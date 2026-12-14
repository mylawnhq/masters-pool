import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/server/admin';
import { cleanEmail, isSample, issueCode } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Admin only: make a one-time sign-in code for a patron who cannot get the email. Good for 24 hours. */
export async function POST(request) {
  if (!isSample() && !isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const email = cleanEmail((await request.json().catch(() => ({}))).email);
  if (!email) return NextResponse.json({ error: 'Add the patron’s email.' }, { status: 400 });
  try {
    const { code, minutes } = await issueCode(email, 'admin');
    return NextResponse.json({ email, code, hours: minutes / 60 });
  } catch {
    return NextResponse.json({ error: 'Could not make a code. Has the patron accounts SQL been run?' }, { status: 500 });
  }
}
