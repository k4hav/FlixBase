// ─────────────────────────────────────────────────────────────
//  Embed URL helper
//  Provider ka URL code me hardcode nahi hai — .env.local me set hota hai:
//
//    NEXT_PUBLIC_EMBED_MOVIE_URL=https://example.com/embed/movie/{id}
//    NEXT_PUBLIC_EMBED_TV_URL=https://example.mov/embed/tv/{id}/{season}/{ep}
//
//  Placeholders: {id} = IMDb id (tt1234567), {season}, {ep}
// ─────────────────────────────────────────────────────────────

export const IMDB_RE = /^tt\d{6,10}$/;

export const isValidImdbId = (v) => IMDB_RE.test((v ?? '').toString().trim());

// NEXT_PUBLIC_* ko literally access karna zaroori hai warna build me inline nahi hota
const TEMPLATES = {
  movie: process.env.NEXT_PUBLIC_EMBED_MOVIE_URL || '',
  tv: process.env.NEXT_PUBLIC_EMBED_TV_URL || '',
};

// Sirf https template allow (javascript:, http: etc. block)
const isSafeTemplate = (tpl) => {
  if (!tpl) return false;
  try {
    return new URL(tpl.replace(/\{(id|season|ep)\}/g, '1')).protocol === 'https:';
  } catch {
    return false;
  }
};

export const isEmbedConfigured = (isSeries) =>
  isSafeTemplate(isSeries ? TEMPLATES.tv : TEMPLATES.movie);

const clampNum = (n) => {
  const v = parseInt(n, 10);
  return Number.isFinite(v) ? Math.min(Math.max(v, 1), 999) : 1;
};

// Series / Anime => TV template, baaki sab => movie template
export const isSeriesType = (type) => type === 'Series' || type === 'Anime';

export function getEmbedUrl({ imdbId, isSeries = false, season = 1, episode = 1 }) {
  if (!isValidImdbId(imdbId)) return null;
  const tpl = isSeries ? TEMPLATES.tv : TEMPLATES.movie;
  if (!isSafeTemplate(tpl)) return null;

  return tpl
    .replace(/\{id\}/g, encodeURIComponent(imdbId.trim()))
    .replace(/\{season\}/g, clampNum(season))
    .replace(/\{ep\}/g, clampNum(episode));
}

// DB me imdb_id nahi hai to OMDb se title+year se dhoondho (server-side, getStaticProps me).
// OMDB_API_KEY env set ho tabhi chalega. Title-match hai, isliye galat match ho sakta hai —
// best hai ki imdb_id column DB me bhar do.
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
