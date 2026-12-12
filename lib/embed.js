// ─────────────────────────────────────────────────────────────
//  Embed servers (4 tak) + URL builder
//
//  Set these in Vercel / .env.local (any server left empty is skipped):
//
//    NEXT_PUBLIC_EMBED_1_NAME=Server 1                  (optional label)
//    NEXT_PUBLIC_EMBED_1_MOVIE_URL=https://example.com/embed/movie/{id}
//    NEXT_PUBLIC_EMBED_1_TV_URL=https://example.mov/embed/tv/{id}/{season}/{ep}
//    ... the same three variables for servers 2, 3 and 4
//
//  Placeholders (a server can use either id, or both):
//    {id} or {imdbId}   IMDb id   (tt1234567)
//    {tmdbId}           TMDB id   (numeric, e.g. 27205)
//    {season}           season number
//    {ep} or {episode}  episode number
//  Optional:     {lang} = hi/en/ta..., {autoplay} = 1/0   (only if the provider supports them)
//
//  A server whose URL needs an id that a title does not have is skipped for that title.
//
//  The older NEXT_PUBLIC_EMBED_MOVIE_URL / NEXT_PUBLIC_EMBED_TV_URL still work (they become Server 1).
// ─────────────────────────────────────────────────────────────

export const IMDB_RE = /^tt\d{6,10}$/;

export const isValidImdbId = (v) => IMDB_RE.test((v ?? '').toString().trim());

export const isValidTmdbId = (v) => /^\d{1,9}$/.test((v ?? '').toString().trim()) && Number(v) > 0;

const PLACEHOLDERS = /\{(id|imdbId|tmdbId|season|ep|episode|lang|autoplay)\}/g;
const needsImdb = (tpl) => /\{(id|imdbId)\}/.test(tpl);
const needsTmdb = (tpl) => /\{tmdbId\}/.test(tpl);

// Series / Anime => TV template, baaki sab => movie template
export const isSeriesType = (type) => type === 'Series' || type === 'Anime';

export const LANGUAGES = [
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'bn', label: 'Bengali' },
  { code: 'mr', label: 'Marathi' },
  { code: 'pa', label: 'Punjabi' },
];

// NEXT_PUBLIC_* variables must be accessed literally, otherwise they are not inlined at build time
const RAW = [
  {
    name: process.env.NEXT_PUBLIC_EMBED_1_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_1_MOVIE_URL || process.env.NEXT_PUBLIC_EMBED_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_1_TV_URL || process.env.NEXT_PUBLIC_EMBED_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_2_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_2_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_2_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_3_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_3_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_3_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_4_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_4_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_4_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_5_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_5_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_5_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_6_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_6_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_6_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_7_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_7_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_7_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_8_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_8_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_8_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_9_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_9_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_9_TV_URL,
  },
  {
    name: process.env.NEXT_PUBLIC_EMBED_10_NAME,
    movie: process.env.NEXT_PUBLIC_EMBED_10_MOVIE_URL,
    tv: process.env.NEXT_PUBLIC_EMBED_10_TV_URL,
  },
];

export const MAX_SERVERS = RAW.length; // 10

// Servers you want to mark "Ad-free": set NEXT_PUBLIC_ADFREE_SERVERS=3 (or 3,5,7) in Vercel. Empty = none.
const ADFREE = new Set(
  String(process.env.NEXT_PUBLIC_ADFREE_SERVERS || '').split(',').map((x) => parseInt(x, 10)).filter(Number.isFinite)
);

// Only https templates are allowed (javascript:, http: etc. are rejected)
const isSafeTemplate = (tpl) => {
  if (!tpl) return false;
  try {
    return new URL(tpl.replace(PLACEHOLDERS, '1')).protocol === 'https:';
  } catch {
    return false;
  }
};

// Servers configured for this type (movie/tv): [{ n, name, template }].
// Pass { imdbId, tmdbId } to keep only the servers that can actually build a URL for this title.
export function getServers(isSeries, ids) {
  const all = RAW.map((s, i) => ({
    n: i + 1,
    name: (s.name || '').trim() || `Server ${i + 1}`,
    template: ((isSeries ? s.tv : s.movie) || '').trim(),
    adFree: ADFREE.has(i + 1),
  })).filter((s) => isSafeTemplate(s.template));

  if (!ids) return all;
  return all.filter(
    (s) =>
      (!needsImdb(s.template) || isValidImdbId(ids.imdbId)) &&
      (!needsTmdb(s.template) || isValidTmdbId(ids.tmdbId))
  );
}

export const isEmbedConfigured = (isSeries, ids) => getServers(isSeries, ids).length > 0;

// Does any configured server use the TMDB id? (Used to skip the TMDB lookup when it is not needed.)
export const needsTmdbId = (isSeries) => getServers(isSeries).some((s) => needsTmdb(s.template));

// Does any server's template contain {lang} / {autoplay}?
export const templateSupports = (servers, key) => servers.some((s) => s.template.includes(`{${key}}`));

const clampNum = (n) => {
  const v = parseInt(n, 10);
  return Number.isFinite(v) ? Math.min(Math.max(v, 1), 999) : 1;
};

export function buildEmbedUrl(
  template,
  { imdbId, tmdbId, season = 1, episode = 1, lang = 'en', autoplay = true } = {}
) {
  if (!isSafeTemplate(template)) return null;
  if (needsImdb(template) && !isValidImdbId(imdbId)) return null;
  if (needsTmdb(template) && !isValidTmdbId(tmdbId)) return null;

  const values = {
    id: encodeURIComponent((imdbId ?? '').toString().trim()),
    imdbId: encodeURIComponent((imdbId ?? '').toString().trim()),
    tmdbId: encodeURIComponent((tmdbId ?? '').toString().trim()),
    season: clampNum(season),
    ep: clampNum(episode),
    episode: clampNum(episode),
    lang: encodeURIComponent(lang),
    autoplay: autoplay ? '1' : '0',
  };
  return template.replace(PLACEHOLDERS, (_, key) => values[key]);
}

// If the DB has no imdb_id, look it up on OMDb by title + year (server-side, in getStaticProps).
// Only runs when the OMDB_API_KEY env var is set. It is a title match, so it can pick the wrong
// title; the most reliable fix is to fill the imdb_id column in the database.
export async function resolveImdbId(movie) {
  if (movie?.imdb_id && isValidImdbId(movie.imdb_id)) return movie.imdb_id.trim();

  const key = process.env.OMDB_API_KEY;
  if (!key || !movie?.title) return null;

  try {
    const url = new URL('https://www.omdbapi.com/');
    url.searchParams.set('apikey', key);
    url.searchParams.set('t', movie.title);
    if (movie.year) url.searchParams.set('y', String(movie.year).slice(0, 4));
    url.searchParams.set('type', isSeriesType(movie.type) ? 'series' : 'movie');

    const res = await fetch(url.toString());
    const data = await res.json();
    return data?.imdbID && isValidImdbId(data.imdbID) ? data.imdbID : null;
  } catch {
    return null;
  }
}

// TMDB id for a title (server-side, in getStaticProps). Order of preference:
//   1. the tmdb_id column in the database, if you filled it
//   2. a TMDB lookup by IMDb id, if the TMDB_API_KEY env var is set (never exposed to the browser)
// Returns null if neither works; servers that need a TMDB id are then skipped for that title.
export async function resolveTmdbId(movie, imdbId) {
  if (isValidTmdbId(movie?.tmdb_id)) return Number(movie.tmdb_id);

  const key = process.env.TMDB_API_KEY;
  if (!key || !isValidImdbId(imdbId)) return null;

  try {
    const url = new URL(`https://api.themoviedb.org/3/find/${encodeURIComponent(imdbId.trim())}`);
    url.searchParams.set('external_source', 'imdb_id');
    const headers = { accept: 'application/json' };
    // Works with either the v4 "Read Access Token" (eyJ...) or the v3 "API Key"
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    else url.searchParams.set('api_key', key);

    const res = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    const hit = isSeriesType(movie?.type) ? data?.tv_results?.[0] : data?.movie_results?.[0];
    return hit && isValidTmdbId(hit.id) ? Number(hit.id) : null;
  } catch {
    return null;
  }
}
