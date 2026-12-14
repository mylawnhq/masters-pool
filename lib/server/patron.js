import crypto from 'crypto';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import { POOL } from '@/data/pool2027';

const COOKIE = 'mmp_patron';
const DAYS = 180;
const CODE_MINUTES = 15;
const ADMIN_CODE_HOURS = 24;
const MAX_TRIES = 5;
const PICKS = ['group1', 'group2a', 'group2b', 'group3a', 'group3b', 'group4'];

/** With no database key (local preview only) accounts run in memory and the code is shown on screen. */
export const isSample = () => !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const emailIsOn = () => !!process.env.RESEND_API_KEY;
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

export const cleanEmail = (v) => { const e = String(v ?? '').trim().toLowerCase().slice(0, 120); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
const secret = () => crypto.createHash('sha256').update(`patron|${process.env.SUPABASE_SERVICE_ROLE_KEY || 'local-preview'}`).digest();
const hmac = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');
const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hashCode = (email, code) => sha(`${email}|${code}|${secret().toString('hex')}`);

/* ---------- session: a signed cookie, nothing stored on the server ---------- */

export function startSession(patron) {
  const body = Buffer.from(JSON.stringify({ id: patron.id, email: patron.email, exp: Date.now() + DAYS * 864e5 })).toString('base64url');
  cookies().set(COOKIE, `${body}.${hmac(body)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
}
export function endSession() { cookies().delete(COOKIE); }

/** The signed-in patron as `{ id, email }`, or null. Trust this, never an id sent by the browser. */
export function currentPatron() {
  const [body, sig] = String(cookies().get(COOKIE)?.value || '').split('.');
  if (!body || !sig || !same(sig, hmac(body))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString());
    return s.exp > Date.now() && s.id && s.email ? { id: s.id, email: s.email } : null;
  } catch { return null; }
}

/* ---------- storage: the database, or memory in local preview ---------- */

const mem = () => (globalThis.__mmpPatrons ||= { patrons: new Map(), codes: [] });

async function recentCodes(email, sinceMs) {
  if (isSample()) return mem().codes.filter((c) => c.email === email && c.created_at > Date.now() - sinceMs).length;
  const { count, error } = await db().from('patron_signin_codes').select('id', { count: 'exact', head: true }).eq('email', email).gte('created_at', new Date(Date.now() - sinceMs).toISOString());
  if (error) throw error;
  return count || 0;
}

/**
 * Make a one-time code (and, for email, a link token). Only hashes are stored.
 * Throws `{ status, message }` when the address has asked too often.
 */
export async function issueCode(email, issuedBy = 'email') {
  if (issuedBy === 'email' && await recentCodes(email, 15 * 60e3) >= 3) throw { status: 429, message: 'Too many codes requested. Wait a few minutes and try again.' };
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
  const token = issuedBy === 'email' ? crypto.randomBytes(32).toString('base64url') : null;
  const minutes = issuedBy === 'admin' ? ADMIN_CODE_HOURS * 60 : CODE_MINUTES;
  const row = { email, code_hash: hashCode(email, code), token_hash: token && sha(token), issued_by: issuedBy, expires_at: new Date(Date.now() + minutes * 60e3).toISOString() };
  if (isSample()) mem().codes.push({ ...row, id: mem().codes.length + 1, attempts: 0, used_at: null, created_at: Date.now() });
  else { const { error } = await db().from('patron_signin_codes').insert(row); if (error) throw error; }
  return { code, token, minutes };
}

async function loadCodes(filter) {
  if (isSample()) return mem().codes.filter((c) => !c.used_at && new Date(c.expires_at) > new Date() && Object.entries(filter).every(([k, v]) => c[k] === v)).sort((a, b) => b.id - a.id).slice(0, 5);
  let q = db().from('patron_signin_codes').select('id, email, code_hash, attempts').is('used_at', null).gt('expires_at', new Date().toISOString());
  for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
  const { data, error } = await q.order('id', { ascending: false }).limit(5);
  if (error) throw error;
  return data || [];
}
async function touchCode(id, patch) {
  if (isSample()) { Object.assign(mem().codes.find((c) => c.id === id) || {}, patch); return; }
  await db().from('patron_signin_codes').update(patch).eq('id', id);
}

/** Check a typed code or a link token. Returns the patron's email when it is good, else null. */
export async function redeem({ email, code, token }) {
  if (token) {
    const [row] = await loadCodes({ token_hash: sha(String(token)) });
    if (!row) return null;
    await touchCode(row.id, { used_at: new Date().toISOString() });
    return row.email;
  }
  const rows = await loadCodes({ email });
  const live = rows.filter((r) => r.attempts < MAX_TRIES);
  if (!live.length) return null;
  const hit = live.find((r) => same(r.code_hash, hashCode(email, String(code || '').replace(/\D/g, ''))));
  if (!hit) { await Promise.all(live.map((r) => touchCode(r.id, { attempts: r.attempts + 1 }))); return null; }
  await touchCode(hit.id, { used_at: new Date().toISOString() });
  return email;
}

/**
 * Find or create the patron for an email. `details` fill blanks only, so a patron's saved
 * name and Venmo are never overwritten by a form. `verified` marks that they proved the address.
 */
export async function ensurePatron(email, details = {}, verified = false) {
  const now = new Date().toISOString();
  const fill = (p) => Object.fromEntries(['name', 'venmo', 'phone'].filter((k) => !p[k] && details[k]).map((k) => [k, details[k]]));
  if (isSample()) {
    const m = mem().patrons;
    const p = m.get(email) || { id: crypto.randomUUID(), email, name: null, venmo: null, phone: null };
    Object.assign(p, fill(p), verified ? { verified_at: p.verified_at || now, last_seen_at: now } : {});
    m.set(email, p);
    return p;
  }
  const d = db();
  let { data: p, error } = await d.from('patrons').select('*').eq('email', email).maybeSingle();
  if (error) throw error;
  if (!p) {
    ({ data: p, error } = await d.from('patrons').upsert({ email }, { onConflict: 'email' }).select('*').single());
    if (error) throw error;
  }
  if (!p.name || !p.venmo) {
    const { data: last } = await d.from('entries').select('name, venmo, phone').ilike('email', email.replace(/[%_\\]/g, '\\$&')).order('year', { ascending: false }).limit(1).maybeSingle();
    if (last) details = { ...last, ...Object.fromEntries(Object.entries(details).filter(([, v]) => v)) };
  }
  const patch = { ...fill(p), ...(verified ? { verified_at: p.verified_at || now, last_seen_at: now } : {}) };
  if (Object.keys(patch).length) {
    const { data, error: e2 } = await d.from('patrons').update(patch).eq('id', p.id).select('*').single();
    if (e2) throw e2;
    p = data;
  }
  if (verified) await d.from('entries').update({ patron_id: p.id }).is('patron_id', null).ilike('email', email.replace(/[%_\\]/g, '\\$&'));
  return p;
}

/** True when this email already has a patron record (anyone who has entered before). */
export async function patronExists(email) {
  if (isSample()) return mem().patrons.has(email);
  const { count, error } = await db().from('patrons').select('id', { count: 'exact', head: true }).eq('email', email);
  if (error) throw error;
  return (count || 0) > 0;
}

export async function updatePatron(id, email, patch) {
  if (isSample()) { const p = mem().patrons.get(email); if (p) Object.assign(p, patch); return p; }
  const { data, error } = await db().from('patrons').update(patch).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

/** Everything the patron's own page shows. Only ever called for the signed-in patron. */
export async function patronProfile(session) {
  if (isSample()) {
    const p = mem().patrons.get(session.email);
    return p && { patron: publicPatron(p), years: [], history: [], entry: null };
  }
  const d = db();
  const { data: p } = await d.from('patrons').select('*').eq('id', session.id).maybeSingle();
  if (!p) return null;
  const { data: rows } = await d.from('entries').select(`name, year, status, payment_code, low_amateur, winning_score, ${PICKS.join(', ')}`).eq('patron_id', p.id).order('year', { ascending: false }).limit(20);
  const names = [...new Set([p.name, ...(rows || []).map((r) => r.name)].filter(Boolean))];
  let history = [];
  if (names.length) {
    const { data } = await d.from('historical_results').select('year, finish, entries').in('patron_name', names).order('year', { ascending: false }).limit(12);
    history = data || [];
  }
  const mine = (rows || []).find((r) => r.year === POOL.year);
  const entry = mine ? {
    status: mine.status === 'confirmed' ? 'paid' : 'awaiting', code: mine.payment_code, amateur: mine.low_amateur, score: Number(mine.winning_score),
    picks: Object.fromEntries(POOL.groups.map((g) => [g.key, g.columns.map((c) => mine[c]).filter(Boolean)])),
  } : null;
  const years = [...new Set([...(rows || []).map((r) => r.year), ...history.map((h) => h.year)])].sort((a, b) => b - a);
  return { patron: publicPatron(p), years, history, entry };
}

const publicPatron = (p) => ({ name: p.name || '', email: p.email, venmo: p.venmo || '', phone: p.phone || '' });
