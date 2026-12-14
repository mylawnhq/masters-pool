import Link from 'next/link';
import { POOL } from '@/data/pool2027';

// What shows when the game's link is texted or posted. The picture is opengraph-image.jpg in this folder.
const BLURB = 'Four par 3s. Pick a club, time the swing, post a score.';
export const metadata = {
  title: 'Par 3 Challenge',
  description: BLURB,
  // No host name on the game's link card for now: it is being shared with testers outside the pool.
  openGraph: { title: 'Par 3 Challenge', description: BLURB, type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Par 3 Challenge', description: BLURB },
};

/**
 * The Par 3 Challenge, a self-contained game served from /public/par3 and shown in a frame.
 * The game keeps its own dark look; the pool supplies only the strip along the top to get back.
 * Practice rounds only for now: ranked rounds need patron sign-in and the /api/par3 scoring route.
 */
export default function Par3() {
  return (
    <div className="pg-par3">
      <div className="pg-par3-bar">
        <Link href="/2027" className="pg-k">&lsaquo; Back to the pool</Link>
        <span className="pg-k">Practice rounds &middot; ranked play opens Masters week</span>
      </div>
      <iframe src="/par3/index.html" title="Par 3 Challenge" allow="fullscreen" allowFullScreen />
    </div>
  );
}
