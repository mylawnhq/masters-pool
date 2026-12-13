import crypto from 'crypto';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

const COOKIE = 'mmp_admin';
const HOURS = 12;

/** True when the server has what it needs to touch real data. Otherwise admin runs on sample data. */
export const isConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ADMIN_PASSWORD);

/** Service-role client. Server only: this key bypasses row-level security. */
export function adminDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}

const secret = () => crypto.createHash('sha256').update(`${process.env.ADMIN_PASSWORD}|${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest();
const sign = (exp) => crypto.createHmac('sha256', secret()).update(String(exp)).digest('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export function passwordOk(candidate) {
  const hash = (v) => crypto.createHash('sha256').update(String(v || '')).digest('hex');
  return same(hash(candidate), hash(process.env.ADMIN_PASSWORD));
}

export function startSession() {
  const exp = Date.now() + HOURS * 3600 * 1000;
  cookies().set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: HOURS * 3600 });
}

export function endSession() { cookies().delete(COOKIE); }

export function isAdmin() {
  if (!isConfigured()) return false;
  const [exp, sig] = String(cookies().get(COOKIE)?.value || '').split('.');
  return !!exp && !!sig && Number(exp) > Date.now() && same(sig, sign(exp));
}
