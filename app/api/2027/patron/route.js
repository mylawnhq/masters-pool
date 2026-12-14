import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * The old lookup-by-email lived here. It let anyone who typed a patron's email see that patron's
 * name, Venmo username and picks, so it is closed. Signed-in patrons use /api/2027/patron/me.
 */
export async function POST() { return NextResponse.json({ known: false }); }
