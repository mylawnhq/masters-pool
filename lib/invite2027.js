import { POOL } from '@/data/pool2027';

// Invitation copy for the Chairman to paste into Gmail and Messages. Built from the pool settings
// so the dates, fee and code are always current. Email-safe HTML: tables, inline styles, web-safe fonts.

const G = '#0b5b3e', INK = '#1f1f1b', MUTED = '#5a6058', PAPER = '#f6f2e7', RULE = '#e0d8c2';
const serif = "Georgia, 'Times New Roman', serif";
const sans = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export function buildInvite(origin) {
  const url = `${origin}/2027`;
  const subject = `${POOL.host.toUpperCase()} ${POOL.year} MASTERS POOL: Sign-ups are now live`;
  const sms = `${POOL.host} ${POOL.year} Masters Pool is open. Pick six golfers, $${POOL.entryFee} entry, picks and payment due ${POOL.deadlineLabel}. Enter here: ${url} (access code: ${POOL.accessCode})`;
  const text = [
    'Hello Patrons,', '',
    `${POOL.edition} is ${POOL.dates}, and the pool is open.`, '',
    `Make your picks: ${url}`, `Access code: ${POOL.accessCode}`, '',
    `Entry is $${POOL.entryFee}, paid on Venmo to @${POOL.venmoHandle}. Picks and payment are due ${POOL.deadlineLabel}. One entry per patron.`, '',
    'Pick six golfers across four groups. The patron whose six earn the most on Sunday wins.', '',
    'Good luck and happy Masters week,', 'The Chairman',
  ].join('\n');
  const cell = (n, label) => `<td width="33%" align="center" style="padding:14px 4px;font-family:${serif};font-size:26px;font-weight:bold;color:${G};">${n}<div style="font-family:${sans};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${MUTED};padding-top:6px;">${label}</div></td>`;
  const step = (k, title, body) => `<tr><td style="padding:16px 0 0;border-top:1px solid ${G};"><div style="font-family:${sans};font-size:10px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${MUTED};">${k}</div><div style="font-family:${serif};font-size:22px;font-weight:bold;color:${G};padding:2px 0 4px;">${title}</div><div style="font-family:${sans};font-size:14px;line-height:22px;color:${INK};padding-bottom:16px;">${body}</div></td></tr>`;
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};"><tr><td align="center" style="padding:28px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
<tr><td style="border-top:1px solid ${G};border-bottom:1px solid ${G};height:3px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td align="center" style="padding:22px 0 0;font-family:${sans};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${MUTED};">${POOL.edition} &middot; ${POOL.dates}</td></tr>
<tr><td align="center" style="padding:18px 0 0;font-family:${serif};font-style:italic;font-size:26px;color:${G};">${POOL.host}</td></tr>
<tr><td align="center" style="padding:0 0 22px;font-family:${serif};font-size:52px;line-height:56px;font-weight:bold;color:${G};">${POOL.poolName}</td></tr>
<tr><td style="border-top:1px solid ${G};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr>
<tr><td style="padding:26px 0 0;font-family:${sans};font-size:16px;line-height:26px;color:${INK};">Hello Patrons,<br><br>Sign-ups are now live. Pick six golfers across four groups. The patron whose six earn the most on Sunday wins.</td></tr>
<tr><td align="center" style="padding:26px 0 8px;"><a href="${url}" style="display:inline-block;background:${G};color:#ffffff;font-family:${sans};font-size:14px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;text-decoration:none;padding:17px 34px;border-radius:4px;">Make my picks</a></td></tr>
<tr><td align="center" style="padding:6px 0 26px;font-family:${sans};font-size:14px;color:${MUTED};">Access code: <b style="color:${INK};letter-spacing:1px;">${POOL.accessCode}</b></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${G};border-bottom:1px solid ${RULE};"><tr>${cell('$' + POOL.entryFee, 'Entry')}${cell(POOL.deadlineShort, 'Picks due')}${cell('6', 'Golfers')}</tr></table></td></tr>
<tr><td style="padding:26px 0 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${step('One', 'Pick your six', 'One golfer from Group 1, two from Group 2, two from Group 3 and one from Group 4, plus two tiebreakers.')}
${step('Two', 'Pay the Chairman', `Your picks are not valid until paid. The site opens Venmo to @${POOL.venmoHandle} with $${POOL.entryFee} and your note filled in.`)}
${step('Three', 'Follow it on Sunday', 'The leaderboard ranks every patron by the combined earnings of their six golfers.')}
</table></td></tr>
<tr><td style="padding:8px 0 0;border-top:1px solid ${RULE};font-family:${sans};font-size:13px;line-height:21px;color:${MUTED};"><br>Picks and payment are due ${POOL.deadlineLabel}. One entry per patron. Send this to friends and family who want in.<br><br>Good luck and happy Masters week,<br><span style="font-family:${serif};font-style:italic;font-size:18px;color:${G};">The Chairman</span></td></tr>
</table></td></tr></table>`;
  return { subject, html, text, sms, url };
}
