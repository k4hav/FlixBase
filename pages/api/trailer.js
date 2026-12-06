import { hasTraktKey, traktGet } from '../../lib/trakt';

// GET /api/trailer?imdb=tt0123456&series=1  ->  { youtubeId } (or null)
// Fills in trailers for titles that were added without one. Cached for a week.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const imdb = String(req.query.imdb || '');
  if (!/^tt\d{5,12}$/.test(imdb) || !hasTraktKey()) return res.status(200).json({ youtubeId: null });
  try {
    const kind = req.query.series ? 'shows' : 'movies';
    const j = await traktGet(`/${kind}/${imdb}`, { extended: 'full' });
    const m = String(j.trailer || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
    res.setHeader('Cache-Control', 'public, s-maxage=604800, stale-while-revalidate=2592000');
    return res.status(200).json({ youtubeId: m ? m[1] : null });
  } catch {
    return res.status(200).json({ youtubeId: null });
  }
}
