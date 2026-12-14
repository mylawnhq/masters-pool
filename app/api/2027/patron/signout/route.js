import { NextResponse } from 'next/server';
import { endSession } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() { endSession(); return NextResponse.json({ ok: true }); }
