// Server-side helpers for the "Add a title" feature (used only by pages/api/trakt/*).
// Nothing in this file is sent to the browser, so the Trakt key stays private.
import { createClient } from '@supabase/supabase-js';

const TRAKT = 'https://api.trakt.tv';

// .trim(): a space or new line pasted with the key would break the request header
export const traktKey = () => (process.env.TRAKT_CLIENT_ID || '').trim();
export const hasTraktKey = () => Boolean(traktKey());

export async function traktGet(path, params = {}) {
  const url = new URL(TRAKT + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  const res = await fetch(url.toString(), {
    headers: {
      'Content-Type': 'application/json',
      'trakt-api-version': '2',
      'trakt-api-key': traktKey(),
      'User-Agent': 'FlixBase/1.0',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const err = new Error(`Trakt responded with ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// Database client. Uses the service role key when it is set (recommended, server only),
// otherwise falls back to the public anon key (needs the grants from migration 003).
export function dbClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, { auth: { persistSession: false } });
}

const titleCase = (slug) =>
  String(slug || '').split('-').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

let langNames;
function languageName(code) {
  if (!code) return null;
  try {
    langNames = langNames || new Intl.DisplayNames(['en'], { type: 'language' });
    return langNames.of(String(code).split('-')[0]) || null;
  } catch {
    return String(code).toUpperCase();
  }
}

// Trakt "movie" / "show" object (extended=full) -> a trimmed, safe summary
export function summarize(kind, o) {
  const genres = Array.isArray(o.genres) ? o.genres : [];
  return {
    traktId: o.ids?.trakt,
    kind, // 'movie' | 'show'
    title: String(o.title || '').slice(0, 200),
    year: o.year ? String(o.year) : null,
    overview: o.overview ? String(o.overview).slice(0, 2000) : null,
    imdb: /^tt\d{6,10}$/.test(o.ids?.imdb || '') ? o.ids.imdb : null,
    tmdb: Number.isInteger(o.ids?.tmdb) && o.ids.tmdb > 0 ? o.ids.tmdb : null,
    rating: typeof o.rating === 'number' && o.rating > 0 ? o.rating.toFixed(1) : null,
    runtime: Number.isInteger(o.runtime) ? o.runtime : null,
    language: languageName(o.language || (Array.isArray(o.languages) ? o.languages[0] : null)),
    genres,
    trailer: typeof o.trailer === 'string' && o.trailer.startsWith('https://') ? o.trailer : null,
  };
}

// Movie or Series (anime is detected from the genre list)
export const typeFor = (s) => (s.kind === 'movie' ? 'Movie' : s.genres.includes('anime') ? 'Anime' : 'Series');

// Trakt has no images, so the poster comes from TMDB (if TMDB_API_KEY is set) or OMDb (if OMDB_API_KEY is set).
export async function findPoster(s) {
  const tmdbKey = process.env.TMDB_API_KEY;
  if (tmdbKey && s.tmdb) {
    try {
      const url = new URL(`https://api.themoviedb.org/3/${s.kind === 'movie' ? 'movie' : 'tv'}/${s.tmdb}`);
      const headers = { accept: 'application/json' };
      if (tmdbKey.startsWith('eyJ')) headers.Authorization = `Bearer ${tmdbKey}`;
      else url.searchParams.set('api_key', tmdbKey);
      const r = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const j = await r.json();
        if (j.poster_path) return `https://image.tmdb.org/t/p/w342${j.poster_path}`;
      }
    } catch { /* try the next source */ }
  }
  const omdbKey = process.env.OMDB_API_KEY;
  if (omdbKey && s.imdb) {
    try {
      const url = new URL('https://www.omdbapi.com/');
      url.searchParams.set('apikey', omdbKey);
      url.searchParams.set('i', s.imdb);
      const r = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
      const j = await r.json();
      if (j?.Poster && j.Poster.startsWith('https://')) return j.Poster;
    } catch { /* no poster */ }
  }
  return null;
}

// Row for the movies table. Everything comes from Trakt, never from the visitor.
export function toRow(s, poster) {
  return {
    title: s.title,
    year: s.year,
    type: typeFor(s),
    language: s.language,
    genre: s.genres.slice(0, 3).map(titleCase).join(', ') || null,
    rating: s.rating,
    poster_url: poster,
    overview: s.overview,
    imdb_id: s.imdb,
    tmdb_id: s.tmdb,
    tmdb_type: s.kind === 'movie' ? 'movie' : 'tv',
    trakt_id: s.traktId,
    runtime: s.runtime,
    trailer_url: s.trailer,
    uploaded_by: 'Community',
    links: [],
    status: 'approved',
  };
}

// Small best-effort rate limit (per server instance): max `limit` calls per `windowMs` for one IP.
const hits = new Map();
export function rateLimited(ip, limit = 6, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= limit) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

export const clientIp = (req) =>
  (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
