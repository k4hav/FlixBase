import { hasTraktKey, traktGet } from '../../lib/trakt';

// GET /api/series?imdb=tt0123456            -> { seasons: [{ number, episodes }] }
// GET /api/series?imdb=tt0123456&season=2   -> { episodes: [{ number, title, overview, runtime, aired, image }] }
// &tmdb=<id> (optional) adds episode stills when TMDB_API_KEY is set on the server.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasTraktKey()) return res.status(503).json({ error: 'Episode details are not set up yet.' });

  const imdb = String(req.query.imdb || '');
  if (!/^tt\d{5,12}$/.test(imdb)) return res.status(400).json({ error: 'Invalid id.' });
  const season = req.query.season ? parseInt(req.query.season, 10) : null;
  if (season !== null && !(season >= 1 && season <= 100)) return res.status(400).json({ error: 'Invalid season.' });

  try {
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

    if (season === null) {
      const raw = await traktGet(`/shows/${imdb}/seasons`, { extended: 'full' });
      const seasons = raw
        .filter((s) => s.number > 0 && (s.episode_count || s.aired_episodes))
        .map((s) => ({ number: s.number, episodes: s.aired_episodes || s.episode_count }));
      return res.status(200).json({ seasons });
    }

    const raw = await traktGet(`/shows/${imdb}/seasons/${season}/episodes`, { extended: 'full' });
    const stills = {};
    const tmdb = parseInt(req.query.tmdb, 10);
    const key = process.env.TMDB_API_KEY;
    if (key && tmdb) {
      try {
        const url = new URL(`https://api.themoviedb.org/3/tv/${tmdb}/season/${season}`);
        const headers = { accept: 'application/json' };
        if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
        else url.searchParams.set('api_key', key);
        const r = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(5000) });
        if (r.ok) (await r.json()).episodes?.forEach((e) => { if (e.still_path) stills[e.episode_number] = `https://image.tmdb.org/t/p/w300${e.still_path}`; });
      } catch { /* thumbnails are optional */ }
    }
    const episodes = raw.map((e) => ({
      number: e.number,
      title: e.title || `Episode ${e.number}`,
      overview: e.overview ? e.overview.slice(0, 280) : '',
      runtime: e.runtime || null,
      aired: e.first_aired ? e.first_aired.slice(0, 10) : null,
      image: stills[e.number] || null,
    }));
    return res.status(200).json({ episodes });
  } catch (e) {
    console.error('[series]', e.status || '', e.message);
    return res.status(e.status === 404 ? 404 : 502).json({ error: 'Could not load episode details.' });
  }
}
