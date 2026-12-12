// "Continue watching": the last titles this visitor pressed play on (kept in their own browser only).
const KEY = 'flixbase:recent';
const MAX = 12;

export function readRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((m) => m && m.id && m.title) : [];
  } catch { return []; }
}

function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch {} }

export function recordRecent(movie, ep) {
  if (!movie?.id) return;
  const item = {
    id: movie.id, title: movie.title, year: movie.year || null, type: movie.type || '',
    poster_url: movie.poster_url || '', ts: Date.now(),
    ...(ep && ep.season ? { season: ep.season, episode: ep.episode } : {}),
  };
  write([item, ...readRecent().filter((m) => String(m.id) !== String(movie.id))]);
}

export function removeRecent(id) {
  const list = readRecent().filter((m) => String(m.id) !== String(id));
  write(list);
  return list;
}
