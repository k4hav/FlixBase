// One TMDB client for the whole site (server only; the key never reaches the browser).
//
// Env: TMDB_ACCESS_TOKEN (the long "API Read Access Token", starts with eyJ) is preferred.
//      TMDB_API_KEY also works and may hold either the short v3 key or the long token.
//
// Why it is efficient:
//  - ONE request returns the details, cast, crew, videos, images, ids, ratings and recommendations
//    (TMDB's append_to_response), instead of one request per section.
//  - Results are cached in memory (and Vercel's CDN caches the API route), and identical requests
//    that arrive at the same time share one call.
//  - A timeout and one retry on 429/5xx, and a failure always returns null so the page still renders.

const BASE = process.env.TMDB_API_BASE || 'https://api.themoviedb.org/3'; // override only for tests
export const IMG = 'https://image.tmdb.org/t/p';

function auth() {
  const token = (process.env.TMDB_ACCESS_TOKEN || '').trim();
  const key = (process.env.TMDB_API_KEY || '').trim();
  const bearer = token || (key.startsWith('eyJ') ? key : '');
  return { bearer, apiKey: bearer ? '' : key };
}

export const hasTmdb = () => { const a = auth(); return Boolean(a.bearer || a.apiKey); };

const cache = new Map();   // url -> { exp, data }
const inflight = new Map(); // url -> Promise
const MAX_CACHE = 400;

export async function tmdbGet(path, params = {}, { ttl = 3600, timeout = 7000 } = {}) {
  const a = auth();
  if (!a.bearer && !a.apiKey) return null;

  const url = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && url.searchParams.set(k, String(v)));
  if (a.apiKey) url.searchParams.set('api_key', a.apiKey);
  const id = url.pathname + url.search.replace(/api_key=[^&]*&?/, '');

  const hit = cache.get(id);
  if (hit && hit.exp > Date.now()) return hit.data;
  if (inflight.has(id)) return inflight.get(id);

  const run = (async () => {
    const headers = { accept: 'application/json', ...(a.bearer ? { Authorization: `Bearer ${a.bearer}` } : {}) };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const r = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(timeout) });
        if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 400 * (attempt + 1))); continue; }
        if (!r.ok) return null;
        const data = await r.json();
        if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
        cache.set(id, { exp: Date.now() + ttl * 1000, data });
        return data;
      } catch { /* retry once */ }
    }
    return null;
  })().finally(() => inflight.delete(id));

  inflight.set(id, run);
  return run;
}

export const imgUrl = (path, size = 'w342') => (path ? `${IMG}/${size}${path}` : null);

// IMDb id -> TMDB id for the given kind ('movie' | 'tv')
export async function tmdbFindByImdb(imdbId, kind) {
  const j = await tmdbGet(`/find/${encodeURIComponent(imdbId)}`, { external_source: 'imdb_id' }, { ttl: 86400 });
  const list = kind === 'tv' ? j?.tv_results : j?.movie_results;
  return list?.[0]?.id || null;
}

const APPEND = 'credits,videos,images,external_ids,recommendations,keywords,release_dates,content_ratings,watch/providers';

function certification(j, kind) {
  try {
    if (kind === 'tv') {
      const r = j.content_ratings?.results || [];
      return (r.find((x) => x.iso_3166_1 === 'IN') || r.find((x) => x.iso_3166_1 === 'US'))?.rating || null;
    }
    const r = j.release_dates?.results || [];
    const pick = (c) => r.find((x) => x.iso_3166_1 === c)?.release_dates?.find((d) => d.certification)?.certification;
    return pick('IN') || pick('US') || null;
  } catch { return null; }
}

// Everything the site can show about a title, in one compact object. Returns null if TMDB is not set up or fails.
export async function tmdbDetails(kind, tmdbId) {
  if (!hasTmdb() || !tmdbId || (kind !== 'movie' && kind !== 'tv')) return null;
  const j = await tmdbGet(`/${kind}/${tmdbId}`, { append_to_response: APPEND, include_image_language: 'en,null' }, { ttl: 21600 });
  if (!j || !j.id) return null;

  const crew = j.credits?.crew || [];
  const yt = (j.videos?.results || []).filter((v) => v.site === 'YouTube');
  const trailer = yt.find((v) => v.type === 'Trailer' && v.official) || yt.find((v) => v.type === 'Trailer') || yt.find((v) => v.type === 'Teaser') || null;
  const providers = j['watch/providers']?.results?.IN || j['watch/providers']?.results?.US || null;

  return {
    id: j.id,
    kind,
    title: j.title || j.name || '',
    originalTitle: j.original_title || j.original_name || '',
    tagline: j.tagline || '',
    overview: j.overview || '',
    status: j.status || '',
    releaseDate: j.release_date || j.first_air_date || '',
    runtime: j.runtime || (Array.isArray(j.episode_run_time) ? j.episode_run_time[0] : null) || null,
    rating: j.vote_average ? Math.round(j.vote_average * 10) / 10 : null,
    votes: j.vote_count || 0,
    certification: certification(j, kind),
    genres: (j.genres || []).map((g) => g.name),
    languages: (j.spoken_languages || []).map((l) => l.english_name).filter(Boolean),
    countries: (j.production_countries || []).map((c) => c.name),
    companies: (j.production_companies || []).slice(0, 6).map((c) => c.name),
    keywords: (j.keywords?.keywords || j.keywords?.results || []).slice(0, 10).map((k) => k.name),
    imdbId: j.external_ids?.imdb_id || j.imdb_id || null,
    seasons: kind === 'tv' ? (j.number_of_seasons || null) : null,
    episodes: kind === 'tv' ? (j.number_of_episodes || null) : null,
    creators: kind === 'tv' ? (j.created_by || []).map((c) => c.name) : [],
    directors: crew.filter((c) => c.job === 'Director').map((c) => c.name).slice(0, 3),
    writers: crew.filter((c) => ['Writer', 'Screenplay', 'Story'].includes(c.job)).map((c) => c.name).filter((n, i, a) => a.indexOf(n) === i).slice(0, 3),
    cast: (j.credits?.cast || []).slice(0, 14).map((c) => ({ name: c.name, character: c.character || '', photo: imgUrl(c.profile_path, 'w185') })),
    poster: imgUrl(j.poster_path, 'w500'),
    backdrop: imgUrl(j.backdrop_path, 'w1280'),
    backdrops: (j.images?.backdrops || []).slice(0, 8).map((b) => imgUrl(b.file_path, 'w780')),
    trailerYoutubeId: trailer?.key || null,
    providers: providers ? {
      stream: (providers.flatrate || []).map((p) => p.provider_name),
      rent: (providers.rent || []).map((p) => p.provider_name),
      buy: (providers.buy || []).map((p) => p.provider_name),
    } : null,
    recommendations: (j.recommendations?.results || []).filter((r) => r.poster_path).slice(0, 12)
      .map((r) => ({ id: r.id, title: r.title || r.name, year: (r.release_date || r.first_air_date || '').slice(0, 4), poster: imgUrl(r.poster_path, 'w342') })),
  };
}
