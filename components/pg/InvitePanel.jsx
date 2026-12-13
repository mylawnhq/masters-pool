'use client';
import { useEffect, useMemo, useState } from 'react';
import { buildInvite } from '@/lib/invite2027';

/** Chairman's copy-and-paste invitations: the email (with its look), the subject, a text, and the BCC list. */
export default function InvitePanel() {
  const [origin, setOrigin] = useState('');
  const [done, setDone] = useState('');
  const [emails, setEmails] = useState(null);
  useEffect(() => { setOrigin(window.location.origin); }, []);
  useEffect(() => {
    fetch('/api/2027/admin/emails').then((r) => (r.ok ? r.json() : null)).then((out) => out && setEmails(out.emails)).catch(() => {});
  }, []);
  const invite = useMemo(() => (origin ? buildInvite(origin) : null), [origin]);
  if (!invite) return null;

  const flash = (label) => { setDone(label); setTimeout(() => setDone(''), 2200); };
  const copyText = async (value, label) => { try { await navigator.clipboard.writeText(value); flash(label); } catch { flash('Copy failed. Select the text and copy it by hand.'); } };
  const copyEmail = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([invite.html], { type: 'text/html' }),
        'text/plain': new Blob([invite.text], { type: 'text/plain' }),
      })]);
      flash('Email copied. Paste it into a new Gmail message.');
    } catch { copyText(invite.text, 'Copied as plain text (this browser blocked the formatted copy).'); }
  };

  return (
    <section style={{ marginTop: 34 }}>
      <h2 className="pg-h2" style={{ fontSize: 28 }}>Invitations</h2>
      <p className="pg-muted" style={{ margin: '8px 0 16px', fontSize: 14, lineHeight: 1.5, maxWidth: 680 }}>
        Copy the email and paste it into a new Gmail message; the layout comes with it. Put the address list in BCC. Gmail allows up to 500 recipients a day.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button type="button" className="pg-btn" onClick={copyEmail}>Copy email</button>
        <button type="button" className="pg-btn ghost" onClick={() => copyText(invite.subject, 'Subject copied.')}>Copy subject</button>
        <button type="button" className="pg-btn ghost" onClick={() => copyText(invite.sms, 'Text message copied.')}>Copy text message</button>
        {emails && emails.length > 0 && (
          <button type="button" className="pg-btn ghost" onClick={() => copyText(emails.join(', '), `${emails.length} addresses copied. Paste them into BCC.`)}>Copy {emails.length} past patrons' emails</button>
        )}
      </div>
      <p role="status" className="pg-green" style={{ minHeight: 20, margin: '12px 0 0', fontSize: 14, fontWeight: 600 }}>{done}</p>
      <div className="pg-invite">
        <div>
          <div className="pg-k" style={{ marginBottom: 8 }}>Email preview</div>
          <iframe title="Invitation email preview" srcDoc={`<body style="margin:0">${invite.html}</body>`} style={{ width: '100%', height: 760, border: '1px solid var(--rule)', borderRadius: 4, background: '#f6f2e7' }} />
        </div>
        <div>
          <div className="pg-k" style={{ marginBottom: 8 }}>Subject</div>
          <p style={{ margin: '0 0 22px', fontSize: 14, lineHeight: 1.5, fontWeight: 600 }}>{invite.subject}</p>
          <div className="pg-k" style={{ marginBottom: 8 }}>Text message</div>
          <p className="pg-bubble">{invite.sms}</p>
        </div>
      </div>
    </section>
  );
}
