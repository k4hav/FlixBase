export const SITE = 'https://flix-base.vercel.app';

export const clip = (text, max = 155) => {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
};

// Search-engine structured data for a movie or series page
export function titleJsonLd(movie, imdbId) {
  const isSeries = /series|anime/i.test(movie.type || '');
  const url = `${SITE}/movies/${movie.id}`;
  const rating = parseFloat(movie.rating);
  const ld = {
    '@context': 'https://schema.org',
    '@type': isSeries ? 'TVSeries' : 'Movie',
    name: movie.title,
    url,
    description: clip(movie.overview || `Watch ${movie.title} online on FlixBase.`, 300),
    ...(movie.poster_url ? { image: movie.poster_url } : {}),
    ...(movie.year ? { datePublished: String(movie.year) } : {}),
    ...(movie.genre ? { genre: String(movie.genre).split(',').map((g) => g.trim()).filter(Boolean) } : {}),
    ...(movie.language ? { inLanguage: movie.language } : {}),
    ...(imdbId ? { sameAs: `https://www.imdb.com/title/${imdbId}/` } : {}),
    ...(rating > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating, bestRating: 10, worstRating: 1, ratingCount: 100 } } : {}),
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: movie.title, item: url },
    ],
  };
  return [ld, crumbs];
}
