'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** Strip above the game. A signed-in patron goes back to their own page, everyone else to the pool's front page. */
export default function Par3Bar() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { fetch('/api/2027/patron/me').then((r) => r.json()).then((o) => setSignedIn(!!o.signedIn)).catch(() => {}); }, []);
  return (
    <div className="pg-par3-bar">
      <Link href={signedIn ? '/2027/me' : '/2027'} className="pg-k">&lsaquo; {signedIn ? 'Back to my page' : 'Back to the pool'}</Link>
      <span className="pg-k">Practice rounds &middot; ranked play opens Masters week</span>
    </div>
  );
}
