import { hasTraktKey, traktGet, summarize, dbClient } from '../../../lib/trakt';

// GET /api/trakt/search?q=inception
// Looks the title up on Trakt (key stays on the server) and marks the ones FlixBase already has.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasTraktKey()) return res.status(503).json({ error: 'Search is not set up yet.' });

  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q.length < 2) return res.status(400).json({ error: 'Type at least 2 characters.' });

  try {
    const raw = await traktGet('/search/movie,show', { query: q, extended: 'full', limit: 12 });
    const results = raw
      .map((r) => (r.type === 'movie' && r.movie ? summarize('movie', r.movie) : r.type === 'show' && r.show ? summarize('show', r.show) : null))
      .filter((s) => s && s.traktId && s.imdb && s.title);

    // which of these are already in the library?
    const have = {};
    if (results.length) {
      const { data } = await dbClient().from('movies').select('id, imdb_id').in('imdb_id', results.map((s) => s.imdb));
      (data || []).forEach((m) => { have[m.imdb_id] = m.id; });
    }

    res.setHeader('Cache-Control', 'private, max-age=60');
    return res.status(200).json({
      results: results.map((s) => ({
        traktId: s.traktId, kind: s.kind, title: s.title, year: s.year, rating: s.rating,
        overview: s.overview ? s.overview.slice(0, 220) : null,
        existingId: have[s.imdb] || null,
      })),
    });
  } catch (e) {
    console.error('[trakt search]', e.status || '', e.message);
    return res.status(e.status === 429 ? 429 : 502).json({ error: 'Search is busy right now. Please try again in a moment.' });
  }
}
