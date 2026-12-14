// The Par 3 Challenge on its own: no access code, no pool pages and no host name, for sharing with testers.
// The same game is inside the pool at /2027/par3. The link picture is opengraph-image.jpg in this folder.
// The testers' address. The picture's link is built from this, so the pool's own address appears nowhere on the page.
const SITE = 'https://par3party-challenge.vercel.app';
const BLURB = 'Four par 3s. Pick a club, time the swing, post a score.';
export const metadata = {
  metadataBase: new URL(SITE),
  title: 'Par 3 Challenge',
  description: BLURB,
  applicationName: 'Par 3 Challenge',
  robots: { index: false, follow: false },
  openGraph: { title: 'Par 3 Challenge', description: BLURB, type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Par 3 Challenge', description: BLURB },
};
export const viewport = { themeColor: '#07382b' };

export default function Play() {
  return (
    <iframe
      src="/par3/index.html" title="Par 3 Challenge" allow="fullscreen" allowFullScreen
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100dvh', border: 0, background: '#092f25' }}
    />
  );
}
