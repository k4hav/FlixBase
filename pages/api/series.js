import { hasTraktKey, traktGet } from '../../lib/trakt';

// GET /api/series?imdb=tt0123456            -> { seasons: [{ number, episodes }] }
// GET /api/series?imdb=tt0123456&season=2   -> { episodes: [{ number, title, overview, runtime, aired, image }] }
// &tmdb=<id> (optional) adds episode stills when TMDB_API_KEY is set on the server.
// Streaming servers number seasons the way TMDB does, and Trakt sometimes groups a show differently
// (Money Heist has 3 seasons on Trakt, 5 on TMDB). So TMDB is used first when TMDB_API_KEY is set; Trakt is the fallback.
async function tmdbGet(path, params = {}) {
  const key = (process.env.TMDB_API_KEY || '').trim();
  if (!key) return null;
  const url = new URL('https://api.themoviedb.org/3' + path);
  const headers = { accept: 'application/json' };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set('api_key', key);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const r = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  return r.json();
}

async function tmdbShowId(imdb, given) {
  if (given) return given;
  const j = await tmdbGet(`/find/${imdb}`, { external_source: 'imdb_id' });
  return j?.tv_results?.[0]?.id || null;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasTraktKey() && !process.env.TMDB_API_KEY) return res.status(503).json({ error: 'Episode details are not set up yet.' });

  const imdb = String(req.query.imdb || '');
  if (!/^tt\d{5,12}$/.test(imdb)) return res.status(400).json({ error: 'Invalid id.' });
  const season = req.query.season ? parseInt(req.query.season, 10) : null;
  if (season !== null && !(season >= 1 && season <= 100)) return res.status(400).json({ error: 'Invalid season.' });

  try {
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

    // 1) TMDB (matches the player's numbering)
    try {
      const tid = await tmdbShowId(imdb, parseInt(req.query.tmdb, 10) || null);
      if (tid) {
        if (season === null) {
          const j = await tmdbGet(`/tv/${tid}`);
          const seasons = (j?.seasons || []).filter((x) => x.season_number > 0 && x.episode_count > 0)
            .map((x) => ({ number: x.season_number, episodes: x.episode_count }));
          if (seasons.length) return res.status(200).json({ seasons });
        } else {
          const j = await tmdbGet(`/tv/${tid}/season/${season}`);
          if (j?.episodes?.length) {
            return res.status(200).json({
              episodes: j.episodes.map((e) => ({
                number: e.episode_number,
                title: e.name || `Episode ${e.episode_number}`,
                overview: e.overview ? e.overview.slice(0, 280) : '',
                runtime: e.runtime || null,
                aired: e.air_date || null,
                image: e.still_path ? `https://image.tmdb.org/t/p/w300${e.still_path}` : null,
              })),
            });
          }
        }
      }
    } catch { /* fall back to Trakt */ }

    // 2) Trakt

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
