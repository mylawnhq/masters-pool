// Pure helpers shared by the server loader and the client leaderboard.

export const fmtMoney = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');

export const fmtPar = (n) => {
  if (n == null) return '–';
  if (n === 0) return 'E';
  return (n > 0 ? '+' : '−') + Math.abs(n);
};

export const posNumber = (pos) => {
  const n = parseInt(String(pos || '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) ? n : 999;
};

/**
 * Rank rows. mode 'earnings': highest combined earnings first.
 * mode 'score': lowest combined score to par first. Otherwise A-Z.
 * Returns new row objects with `total` and a display `rank` (ties share a rank).
 */
export function rankRows(rows, mode) {
  const withTotals = rows.map((r) => ({
    ...r,
    total: mode === 'earnings'
      ? r.picks.reduce((s, p) => s + (p.earnings || 0), 0)
      : mode === 'score'
        ? r.picks.reduce((s, p) => s + (p.score ?? 0), 0)
        : 0,
  }));
  withTotals.sort((a, b) => {
    if (mode === 'earnings' && b.total !== a.total) return b.total - a.total;
    if (mode === 'score' && a.total !== b.total) return a.total - b.total;
    return a.name.localeCompare(b.name);
  });
  let last = null, lastRank = 0;
  return withTotals.map((r, i) => {
    const tied = mode !== 'none' && last !== null && r.total === last;
    const rank = mode === 'none' ? null : tied ? lastRank : i + 1;
    last = r.total; lastRank = rank;
    return { ...r, rank };
  });
}

export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
