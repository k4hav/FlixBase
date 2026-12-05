import { hasTraktKey, traktGet, summarize, findPoster, toRow, dbClient, rateLimited, clientIp } from '../../../lib/trakt';

// POST /api/trakt/add   { traktId: 1234, kind: 'movie' | 'show' }
// The visitor only sends an id. All details are fetched from Trakt here, so nobody can add arbitrary content.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!hasTraktKey()) return res.status(503).json({ error: 'Adding titles is not set up yet.' });

  const traktId = Number(req.body?.traktId);
  const kind = req.body?.kind;
  if (!Number.isInteger(traktId) || traktId <= 0 || !['movie', 'show'].includes(kind)) {
    return res.status(400).json({ error: 'Invalid request.' });
  }
  if (rateLimited(clientIp(req))) {
    return res.status(429).json({ error: 'You have added several titles already. Please wait a few minutes.' });
  }

  try {
    const raw = await traktGet(`/${kind === 'movie' ? 'movies' : 'shows'}/${traktId}`, { extended: 'full' });
    const s = summarize(kind, raw);
    if (!s.title || !s.imdb) return res.status(422).json({ error: 'This title has no IMDb id yet, so it cannot be added.' });

    const db = dbClient();
    const { data: found } = await db.from('movies').select('id').eq('imdb_id', s.imdb).limit(1);
    if (found && found.length) return res.status(200).json({ status: 'exists', id: found[0].id, title: s.title });

    const row = toRow(s, await findPoster(s));
    const { error } = await db.from('movies').insert([row]);
    if (error) {
      if (error.code === '23505') return res.status(200).json({ status: 'exists', title: s.title }); // unique imdb_id
      console.error('add title failed:', error.code, error.message);
      const setup = ['42501', '42703', 'PGRST204', 'PGRST301'].includes(error.code) || /permission|row-level|column/i.test(error.message || '');
      return res.status(500).json({
        error: setup
          ? 'The site is not fully set up to save titles yet. The site owner needs to finish the database setup.'
          : 'Could not save the title. Please try again.',
      });
    }
    return res.status(200).json({ status: 'added', title: s.title });
  } catch (e) {
    console.error('[trakt add]', e.status || '', e.message);
    return res.status(e.status === 404 ? 404 : 502).json({ error: 'Could not reach the movie database. Please try again.' });
  }
}
