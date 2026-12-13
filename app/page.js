import { redirect } from 'next/navigation';

// The main address opens the current season. Last year's leaderboard lives at /2026.
export const dynamic = 'force-dynamic';

export default function Home() {
  redirect('/2027');
}
