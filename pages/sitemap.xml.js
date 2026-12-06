import { supabase } from '../lib/supabase';
import { SITE, movieUrl } from '../lib/seo';

const STATIC = [
  ['/', 'daily', '1.0'],
  ['/games', 'daily', '0.8'],
  ['/live', 'daily', '0.6'],
  ['/collection', 'monthly', '0.3'],
  ['/contact', 'monthly', '0.3'],
  ['/support', 'monthly', '0.3'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Built from the database on request, so every new title is listed automatically.
export async function getServerSideProps({ res }) {
  let movies = [];
  let games = [];
  try {
    const m = await supabase.from('movies').select('id, title, year, created_at').eq('status', 'approved').order('created_at', { ascending: false }).limit(5000);
    movies = m.data || [];
  } catch {}
  try {
    const g = await supabase.from('games').select('id, created_at').limit(2000);
    games = g.data || [];
  } catch {}

  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
  const url = (loc, freq, pri, last) =>
    `  <url><loc>${esc(SITE + loc)}</loc>${last ? `<lastmod>${last}</lastmod>` : ''}<changefreq>${freq}</changefreq><priority>${pri}</priority></url>`;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${STATIC.map(([l, f, p]) => url(l, f, p)).join('\n')}
${movies.map((m) => url(movieUrl(m), 'weekly', '0.8', day(m.created_at))).join('\n')}
${games.map((g) => url(`/games/${g.id}`, 'weekly', '0.5', day(g.created_at))).join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Sitemap() { return null; }
