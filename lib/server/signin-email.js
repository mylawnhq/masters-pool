import { POOL } from '@/data/pool2027';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Where links in emails point. Never taken from the request, so a forged Host header cannot redirect a sign-in link. */
export const siteUrl = () => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/+$/, '');

export function buildSignInEmail({ code, token, minutes }) {
  const link = `${siteUrl()}/2027/signin?t=${encodeURIComponent(token)}`;
  const title = `${POOL.host} ${POOL.poolName}`;
  const serif = "Georgia, 'Times New Roman', serif", sans = 'Helvetica, Arial, sans-serif';
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f3eedf">
<div style="display:none;max-height:0;overflow:hidden">Your sign-in code is ${code}. It works for ${minutes} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eedf"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#f8f4e8;border:1px solid #d3c9ab;border-top:3px solid #0b5b3e">
<tr><td align="center" style="padding:30px 28px 6px;font-family:${serif};color:#0b5b3e">
<div style="font-style:italic;font-size:19px;line-height:1.1">${esc(POOL.host)}</div>
<div style="font-size:32px;font-weight:bold;line-height:1.1">${esc(POOL.poolName)}</div></td></tr>
<tr><td align="center" style="padding:18px 28px 0;font-family:${sans};font-size:15px;line-height:1.5;color:#1f1f1b">Here is your sign-in code.</td></tr>
<tr><td align="center" style="padding:14px 28px 4px;font-family:${serif};font-size:44px;font-weight:bold;letter-spacing:8px;color:#0b5b3e">${code}</td></tr>
<tr><td align="center" style="padding:0 28px 20px;font-family:${sans};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#5a6058">Good for ${minutes} minutes</td></tr>
<tr><td align="center" style="padding:0 28px 26px"><a href="${esc(link)}" style="display:inline-block;padding:14px 26px;background:#0b5b3e;border-radius:3px;font-family:${sans};font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#f8f4e8;text-decoration:none">Or sign in with one tap</a></td></tr>
<tr><td align="center" style="padding:16px 28px 24px;border-top:1px solid #d3c9ab;font-family:${sans};font-size:12px;line-height:1.5;color:#5a6058">If you did not ask for this, ignore it. Nobody can sign in without this code.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${title}\n\nYour sign-in code: ${code}\nGood for ${minutes} minutes.\n\nOr sign in with one tap:\n${link}\n\nIf you did not ask for this, ignore it.`;
  return { subject: `${code} is your ${title} sign-in code`, html, text };
}

/** Send through Resend. Returns true when the service accepted it. */
export async function sendSignInEmail(to, parts) {
  const msg = buildSignInEmail(parts);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || `${POOL.host} ${POOL.poolName} <chairman@mendozapool.trypatrongolf.com>`,
      to: [to], subject: msg.subject, html: msg.html, text: msg.text,
      ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
    }),
  });
  return res.ok;
}
