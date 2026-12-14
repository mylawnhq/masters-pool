import { NextResponse } from 'next/server';
import { currentPatron, endSession, patronProfile, updatePatron } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const text = (v, max) => String(v ?? '').trim().slice(0, max);

/** The signed-in patron's own details, history and this year's entry. Nobody else's. */
export async function GET() {
  const session = currentPatron();
  if (!session) return NextResponse.json({ signedIn: false });
  try {
    const profile = await patronProfile(session);
    if (!profile) { endSession(); return NextResponse.json({ signedIn: false }); }
    return NextResponse.json({ signedIn: true, ...profile });
  } catch {
    return NextResponse.json({ signedIn: false });
  }
}

/** Update the signed-in patron's own name, Venmo username or phone. */
export async function PATCH(request) {
  const session = currentPatron();
  if (!session) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = text(body.name, 80), venmo = text(body.venmo, 60).replace(/^@+/, ''), phone = text(body.phone, 30);
  if (!name) return NextResponse.json({ error: 'Add your full name.' }, { status: 400 });
  try {
    const p = await updatePatron(session.id, session.email, { name, venmo: venmo ? '@' + venmo : null, phone: phone || null });
    return NextResponse.json({ ok: true, patron: { name: p.name || '', email: p.email, venmo: p.venmo || '', phone: p.phone || '' } });
  } catch {
    return NextResponse.json({ error: 'That did not save. Try again.' }, { status: 500 });
  }
}
