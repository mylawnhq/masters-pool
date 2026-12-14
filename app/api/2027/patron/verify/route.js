import { NextResponse } from 'next/server';
import { cleanEmail, ensurePatron, redeem, startSession } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Public: trade a typed code (with its email) or an emailed link token for a signed-in session. */
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const token = typeof body.token === 'string' ? body.token.slice(0, 200) : '';
  const email = cleanEmail(body.email);
  const code = String(body.code || '').replace(/\D/g, '').slice(0, 6);
  if (!token && (!email || code.length !== 6)) return NextResponse.json({ error: 'Enter the 6-digit code.' }, { status: 400 });
  try {
    const who = await redeem(token ? { token } : { email, code });
    if (!who) return NextResponse.json({ error: token ? 'That link has expired or was already used. Ask for a new code.' : 'That code is not right, or it has expired.' }, { status: 401 });
    const patron = await ensurePatron(who, {}, true);
    startSession(patron);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Sign-in is not available right now.' }, { status: 503 });
  }
}
