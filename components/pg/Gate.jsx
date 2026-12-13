'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { POOL } from '@/data/pool2027';

const KEY = 'mmp2027_unlocked';

/** Access-code screen in front of every /2027 page. Same idea as last year's pool code. */
export default function Gate({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState('checking');
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let ok = false;
    try { ok = localStorage.getItem(KEY) === '1'; } catch {}
    setState(ok ? 'open' : 'locked');
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (value.trim().toLowerCase() !== POOL.accessCode.toLowerCase()) { setError(true); return; }
    try { localStorage.setItem(KEY, '1'); } catch {}
    setState('open');
    // On a wide screen the picks page is the natural next stop; phones see the welcome page first.
    if (pathname === '/2027' && window.innerWidth >= 980) router.push('/2027/enter');
  };

  if (state === 'open') return children;
  if (state === 'checking') return <div style={{ minHeight: '100dvh' }} />;
  return (
    <main className="pg-wrap pg-gate">
      <div className="pg-rule2" />
      <div className="pg-k" style={{ textAlign: 'center', marginTop: 22 }}>{POOL.edition} · {POOL.dates}</div>
      <div className="pg-title pg-fade">
        <div className="host">{POOL.host}</div>
        <h1>{POOL.poolName}</h1>
      </div>
      <div className="pg-rule2" />
      <form onSubmit={submit} className="pg-fade" style={{ '--i': 1, marginTop: 34 }}>
        <p className="pg-serif pg-muted" style={{ margin: '0 0 22px', textAlign: 'center', fontStyle: 'italic', fontSize: 24, lineHeight: 1.15 }}>
          Patrons only. Enter the access code from your invitation.
        </p>
        <div className="pg-field">
          <label className="pg-k" htmlFor="pg-code">Access code</label>
          <input id="pg-code" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} value={value}
            aria-invalid={error} aria-describedby={error ? 'pg-code-err' : undefined}
            onChange={(e) => { setValue(e.target.value); setError(false); }} />
        </div>
        {error && <p id="pg-code-err" role="alert" className="pg-red" style={{ margin: '10px 0 0', fontSize: 14 }}>That code doesn't match. Check the invitation from the Chairman.</p>}
        <button type="submit" className="pg-btn" style={{ width: '100%', marginTop: 16 }}>Enter</button>
      </form>
    </main>
  );
}
