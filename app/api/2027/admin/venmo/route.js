import { NextResponse } from 'next/server';
import { POOL } from '@/data/pool2027';
import { adminDb, isAdmin, isConfigured } from '@/lib/server/admin';
import { SAMPLE_ENTRIES } from '@/lib/server/sample2027';
import { matchPayments, parseVenmoCsv } from '@/lib/venmo';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST { csv }                      -> preview: how each payment in the statement matches.
 * POST { csv, confirm: [{ txnId, entryId }] } -> apply those payments and mark the entries paid.
 * The statement is re-read on the server both times; amounts are never taken from the browser.
 */
export async function POST(request) {
  const live = isConfigured();
  if (live && !isAdmin()) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const { csv, confirm } = await request.json().catch(() => ({}));
  if (typeof csv !== 'string' || csv.length > 5_000_000) return NextResponse.json({ error: 'Upload a Venmo statement CSV.' }, { status: 400 });

  const parsed = parseVenmoCsv(csv);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });

  let entries = SAMPLE_ENTRIES, recorded = new Set();
  const db = live ? adminDb() : null;
  if (live) {
    const [e, v] = await Promise.all([
      db.from('entries').select('id, name, payment_code, status').eq('year', POOL.year),
      db.from('venmo_payments').select('txn_id').eq('year', POOL.year),
    ]);
    if (e.error || v.error) return NextResponse.json({ error: 'Could not load entries. Has the 2027 migration been run?' }, { status: 500 });
    entries = e.data; recorded = new Set(v.data.map((r) => r.txn_id));
  }
  const results = matchPayments(parsed.payments, entries, recorded, POOL.entryFee);
  if (!Array.isArray(confirm)) return NextResponse.json({ sample: !live, results, ignored: parsed.ignored });

  // Apply. Each confirmed payment must be in this statement, not yet recorded, and point at a real entry.
  const byTxn = new Map(parsed.payments.map((p) => [p.txnId, p]));
  const ids = new Set(entries.map((x) => String(x.id)));
  const seenEntries = new Set();
  const todo = confirm.filter((c) => c && byTxn.has(String(c.txnId)) && !recorded.has(String(c.txnId)) && ids.has(String(c.entryId)) && !seenEntries.has(String(c.entryId)) && seenEntries.add(String(c.entryId)));
  if (!live) return NextResponse.json({ sample: true, applied: todo.length, saved: false });

  let applied = 0;
  for (const c of todo) {
    const p = byTxn.get(String(c.txnId));
    const ins = await db.from('venmo_payments').insert({ txn_id: p.txnId, year: POOL.year, entry_id: String(c.entryId), paid_at: p.paidAt, payer: p.payer, note: p.note, amount: p.amount });
    if (ins.error) continue; // already recorded by a parallel upload
    const up = await db.from('entries').update({ status: 'confirmed', confirmed_at: new Date().toISOString(), payment_note: `Venmo ${p.txnId} from ${p.payer}` }).eq('id', c.entryId).eq('year', POOL.year);
    if (!up.error) applied++;
  }
  return NextResponse.json({ sample: false, applied, saved: true });
}
