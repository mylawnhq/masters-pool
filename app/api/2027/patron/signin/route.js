import { NextResponse } from 'next/server';
import { cleanEmail, emailIsOn, isSample, issueCode } from '@/lib/server/patron';
import { sendSignInEmail } from '@/lib/server/signin-email';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Public: ask for a sign-in code. The reply never says whether the address is already a patron. */
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const email = cleanEmail(body.email);
  if (!email) return NextResponse.json({ error: 'Add a valid email.' }, { status: 400 });
  // Until sign-in emails are switched on, the Chairman hands out codes from his office.
  if (!isSample() && !emailIsOn()) return NextResponse.json({ sent: false, emailOff: true });
  try {
    const issued = await issueCode(email, 'email');
    if (isSample()) return NextResponse.json({ sent: true, sampleCode: issued.code, sampleToken: issued.token });
    const ok = await sendSignInEmail(email, issued);
    if (!ok) return NextResponse.json({ error: 'The email did not send. Try again in a minute.' }, { status: 502 });
    return NextResponse.json({ sent: true });
  } catch (e) {
    if (e?.status) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: 'Sign-in is not available right now.' }, { status: 503 });
  }
}
