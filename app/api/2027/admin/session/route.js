import { NextResponse } from 'next/server';
import { endSession, isAdmin, isConfigured, passwordOk, startSession } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ configured: isConfigured(), admin: isAdmin() });
}

export async function POST(request) {
  if (!isConfigured()) return NextResponse.json({ error: 'Admin is not set up.' }, { status: 503 });
  const { password } = await request.json().catch(() => ({}));
  await new Promise((r) => setTimeout(r, 400)); // slow down guessing
  if (!passwordOk(password)) return NextResponse.json({ error: 'That password is not right.' }, { status: 401 });
  startSession();
  return NextResponse.json({ admin: true });
}

export async function DELETE() {
  endSession();
  return NextResponse.json({ admin: false });
}
