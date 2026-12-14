import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { POOL } from '@/data/pool2027';
import { adminDb } from '@/lib/server/admin';
import { currentPatron, ensurePatron } from '@/lib/server/patron';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => 'MP-' + Array.from(crypto.randomBytes(4), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
const bad = (message, status = 400) => NextResponse.json({ error: message }, { status });
const text = (v, max) => String(v ?? '').trim().slice(0, max);

/** Public: submit one entry. Everything is checked here; the browser is never trusted. */
export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return bad('Bad request.'); }

  const name = text(body.name, 80), email = text(body.email, 120).toLowerCase(), phone = text(body.phone, 30);
  const venmo = text(body.venmo, 60).replace(/^@+/, '');
  if (!name) return bad('Add your full name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return bad('Add a valid email.');
  if (!venmo) return bad('Add your Venmo username.');

  const row = {};
  for (const g of POOL.groups) {
    const chosen = Array.isArray(body.picks?.[g.key]) ? body.picks[g.key] : [];
    if (chosen.length !== g.pick || new Set(chosen).size !== g.pick || chosen.some((n) => !g.golfers.includes(n))) return bad(`Choose ${g.pick} in ${g.name}.`);
    g.columns.forEach((col, i) => { row[col] = chosen[i]; });
  }
  if (!POOL.amateurs.includes(body.amateur)) return bad('Pick your low amateur.');
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < POOL.winningScore.min || score > POOL.winningScore.max) return bad('Pick a winning score.');

  // Preview mode: the form works end to end but nothing is stored.
  if (!POOL.entriesOpen) return NextResponse.json({ code: newCode(), saved: false });

  if (Date.now() > new Date(POOL.deadline).getTime()) return bad('Entries are closed.', 403);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return bad('Entries are not set up yet. Tell the Chairman.', 503);

  // Tie the entry to a patron record. A signed-in patron's entry always goes under their own account email.
  const session = currentPatron();
  const owner = session?.email || email;
  let patronId = null;
  try { patronId = (await ensurePatron(owner, { name, venmo: '@' + venmo, phone }, false)).id; } catch { /* accounts not set up yet: the entry still saves */ }

  const db = adminDb();
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    const { error } = await db.from('entries').insert({
      ...row, name, email: owner, phone: phone || null, ...(patronId ? { patron_id: patronId } : {}), venmo: '@' + venmo, low_amateur: body.amateur, winning_score: String(score),
      status: 'pending_payment', submitted_at: new Date().toISOString(), year: POOL.year, payment_code: code,
    });
    if (!error) return NextResponse.json({ code, saved: true });
    if (error.code === '23505' && /email/i.test(error.message || '')) return bad('There is already an entry under this email. One entry per patron.', 409);
    if (error.code !== '23505') return bad('Your entry did not save. Try again.', 500);
  }
  return bad('Your entry did not save. Try again.', 500);
}
