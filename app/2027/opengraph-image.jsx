import { readFile } from 'fs/promises';
import path from 'path';
import { ImageResponse } from 'next/og';
import { POOL } from '@/data/pool2027';

// The picture shown in the link preview when the pool link is texted or shared.
export const runtime = 'nodejs';
export const alt = `${POOL.host} ${POOL.poolName} ${POOL.year}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const dir = path.join(process.cwd(), '.fonts');
  const [regular, italic] = await Promise.all([
    readFile(path.join(dir, 'LibreBaskerville-Regular.ttf')),
    readFile(path.join(dir, 'LibreBaskerville-Italic.ttf')),
  ]);
  const G = '#0b5b3e';
  const rule = { width: 1040, height: 6, borderTop: `2px solid ${G}`, borderBottom: `2px solid ${G}`, display: 'flex' };
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(180deg, #fbf8ef, #ece5d0)', fontFamily: 'Baskerville', color: G }}>
        <div style={rule} />
        <div style={{ display: 'flex', marginTop: 44, fontSize: 26, letterSpacing: 6, color: '#5a6058' }}>{`${POOL.edition.toUpperCase()}  ·  ${POOL.dates.toUpperCase()}`}</div>
        <div style={{ display: 'flex', marginTop: 36, fontSize: 64, fontStyle: 'italic' }}>{POOL.host}</div>
        <div style={{ display: 'flex', marginTop: 4, fontSize: 150, lineHeight: 1 }}>{POOL.poolName}</div>
        <div style={{ display: 'flex', width: 80, height: 6, background: '#f3d64b', marginTop: 40 }} />
        <div style={{ display: 'flex', marginTop: 36, marginBottom: 44, fontSize: 34, fontStyle: 'italic', color: '#1f1f1b' }}>Six golfers. Four groups. Most earnings wins.</div>
        <div style={rule} />
      </div>
    ),
    { ...size, fonts: [{ name: 'Baskerville', data: regular, style: 'normal', weight: 400 }, { name: 'Baskerville', data: italic, style: 'italic', weight: 400 }] }
  );
}
