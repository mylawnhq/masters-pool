// Venmo statement parsing and payment-to-entry matching. Pure functions, no I/O.

/** Minimal RFC 4180 CSV parser: quoted fields, escaped quotes, newlines inside quotes. */
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = ''; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const money = (v) => {
  const t = String(v || '').replace(/[^0-9.+\-()]/g, '');
  const n = parseFloat(t.replace(/[+()\-]/g, ''));
  if (!Number.isFinite(n)) return null;
  return /^-|^\(/.test(t) ? -n : n;
};

/**
 * Reads a Venmo statement CSV. Venmo puts a few title lines above the header and has
 * changed its columns over time, so columns are found by name, not position.
 * Returns { payments, ignored } where payments are completed incoming payments.
 */
export function parseVenmoCsv(text) {
  const rows = parseCsv(text);
  const norm = (h) => String(h || '').trim().toLowerCase();
  const headerAt = rows.findIndex((r) => { const h = r.map(norm); return h.includes('id') && h.includes('datetime') && h.includes('note'); });
  if (headerAt < 0) return { payments: [], ignored: 0, error: 'This does not look like a Venmo statement. Download the CSV from Venmo on the web under Statements.' };
  const h = rows[headerAt].map(norm);
  const col = (name) => h.indexOf(name);
  const c = { id: col('id'), when: col('datetime'), type: col('type'), status: col('status'), note: col('note'), from: col('from'), to: col('to'), amount: col('amount (total)') };
  if (c.amount < 0 || c.from < 0) return { payments: [], ignored: 0, error: 'The statement is missing the From or Amount columns.' };
  const payments = []; let ignored = 0;
  rows.slice(headerAt + 1).forEach((r) => {
    const id = String(r[c.id] || '').trim();
    if (!id) return; // balance and footer lines
    const amount = money(r[c.amount]);
    const status = norm(r[c.status]);
    const type = norm(r[c.type]);
    if (amount === null || amount <= 0 || (status && status !== 'complete') || (type && type !== 'payment' && type !== 'charge')) { ignored++; return; }
    payments.push({ txnId: id, paidAt: String(r[c.when] || '').trim(), payer: String(r[c.from] || '').trim(), note: String(r[c.note] || '').trim(), amount });
  });
  return { payments, ignored };
}

const CODE_RE = /\bMP[\s\-]?([A-Z0-9]{4})\b/i;
const nameKey = (n) => String(n || '').toLowerCase().replace(/[^a-z]/g, '');

/**
 * Sorts each payment into: match (safe to confirm), review (needs a human look),
 * unmatched (no entry found) or recorded (applied in an earlier upload).
 * entries: [{ id, name, payment_code, status }]; recorded: Set of txn ids already applied.
 */
export function matchPayments(payments, entries, recorded, fee) {
  const byCode = new Map(entries.filter((e) => e.payment_code).map((e) => [e.payment_code.toUpperCase(), e]));
  const claimed = new Set();
  return payments.map((p) => {
    const base = { ...p, entryId: null, entryName: null };
    if (recorded.has(p.txnId)) return { ...base, kind: 'recorded', reason: 'Already recorded from an earlier upload' };
    const m = p.note.match(CODE_RE);
    const code = m ? 'MP-' + m[1].toUpperCase() : null;
    let entry = code ? byCode.get(code) : null;
    let viaName = false;
    if (!entry) {
      const same = entries.filter((e) => e.status !== 'confirmed' && nameKey(e.name) === nameKey(p.payer));
      if (same.length === 1) { entry = same[0]; viaName = true; }
    }
    if (!entry) return { ...base, kind: 'unmatched', reason: code ? `Code ${code} is not on any entry` : 'No code in the note and no entry under this name' };
    const linked = { ...base, entryId: String(entry.id), entryName: entry.name };
    if (entry.status === 'confirmed') return { ...linked, kind: 'review', reason: 'This entry is already marked paid (possible second payment)' };
    if (claimed.has(String(entry.id))) return { ...linked, kind: 'review', reason: 'Another payment in this file already matches this entry' };
    claimed.add(String(entry.id));
    if (viaName) return { ...linked, kind: 'review', reason: code ? `Code ${code} not found; matched by name` : 'No code in the note; matched by name' };
    if (Math.abs(p.amount - fee) > 0.005) return { ...linked, kind: 'review', reason: `Paid $${p.amount.toFixed(2)}; the entry fee is $${Number(fee).toFixed(2)}` };
    return { ...linked, kind: 'match', reason: 'Code and amount match' };
  });
}
