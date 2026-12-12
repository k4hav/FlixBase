import { hasTmdb, tmdbDetails, tmdbFindByImdb } from '../../../lib/tmdb';

// GET /api/tmdb?imdb=tt1160419&type=movie   (or tv)
// GET /api/tmdb?id=693134&type=movie
// Everything TMDB knows about a title in one response: details, cast, crew, trailer, images,
// ratings, where to stream, and recommendations. Cached for 6 hours.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasTmdb()) return res.status(503).json({ error: 'TMDB is not set up. Add TMDB_ACCESS_TOKEN.' });

  const kind = req.query.type === 'tv' ? 'tv' : 'movie';
  let id = parseInt(req.query.id, 10) || null;
  const imdb = String(req.query.imdb || '');
  if (!id) {
    if (!/^tt\d{5,12}$/.test(imdb)) return res.status(400).json({ error: 'Send ?imdb=tt... or ?id=...' });
    id = await tmdbFindByImdb(imdb, kind);
    if (!id) return res.status(404).json({ error: 'Not found on TMDB.' });
  }
  const data = await tmdbDetails(kind, id);
  if (!data) return res.status(502).json({ error: 'TMDB did not answer.' });
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  return res.status(200).json(data);
}
