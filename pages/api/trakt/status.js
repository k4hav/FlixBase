import { hasTraktKey, traktKey, traktGet, dbClient } from '../../../lib/trakt';

// GET /api/trakt/status
// Open this address on your own site to see what is wrong with the setup. It shows yes/no answers
// and Trakt's HTTP status only. It never shows a key.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const key = traktKey();
  const out = {
    TRAKT_CLIENT_ID_set: hasTraktKey(),
    TRAKT_CLIENT_ID_length: key.length,                       // a real Client ID is 64 characters
    TRAKT_CLIENT_ID_looks_valid: /^[a-f0-9]{64}$/i.test(key),
    NEXT_PUBLIC_SUPABASE_URL_set: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    SUPABASE_SERVICE_ROLE_KEY_set: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    poster_key_set: Boolean(process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_KEY || process.env.OMDB_API_KEY),
    TMDB_key_set: Boolean(process.env.TMDB_ACCESS_TOKEN || process.env.TMDB_API_KEY),
    trakt_test: null,
    database_read_test: null,
    hint: null,
  };

  // Can the server read every column the add feature writes? (a missing column means migration 003 was not run)
  try {
    const { error } = await dbClient()
      .from('movies')
      .select('id, status, imdb_id, tmdb_id, tmdb_type, trakt_id, runtime, trailer_url, uploaded_by')
      .limit(1);
    out.database_read_test = error ? `FAILED: ${error.message}` : 'OK';
  } catch (e) {
    out.database_read_test = `FAILED: ${e.message}`;
  }
  const dbHint = out.database_read_test.startsWith('FAILED')
    ? (/column .* does not exist/i.test(out.database_read_test)
        ? 'A column is missing in Supabase. Run supabase/migrations/003_add_title_from_trakt.sql in the SQL Editor.'
        : /permission denied/i.test(out.database_read_test)
          ? 'Supabase refused to read a column. Run the grant line from migration 003 in the SQL Editor.'
          : 'The database check failed. See database_read_test.')
    : null;
  if (!out.SUPABASE_SERVICE_ROLE_KEY_set) {
    out.save_note = 'No service role key: saving uses the public key, which needs insert permission. Add SUPABASE_SERVICE_ROLE_KEY in Vercel (recommended), or run the "WITHOUT a service role key" lines at the bottom of migration 003.';
  }

  if (!out.TRAKT_CLIENT_ID_set) {
    out.hint = 'TRAKT_CLIENT_ID is missing. Add it in Vercel, then redeploy.';
    return res.status(200).json(out);
  }
  if (!out.TRAKT_CLIENT_ID_looks_valid) {
    out.hint = 'The value does not look like a Trakt Client ID (64 letters and numbers). Copy the Client ID, not the Client Secret, with no spaces or quotes.';
  }

  try {
    const r = await traktGet('/search/movie', { query: 'inception', limit: 1 });
    out.trakt_test = `OK (${Array.isArray(r) ? r.length : 0} result)`;
    if (!out.hint) out.hint = dbHint || 'Trakt works and the database columns are readable. If saving still fails, check the Vercel function logs for "add title failed".';
  } catch (e) {
    out.trakt_test = e.status ? `Trakt answered HTTP ${e.status}` : `Could not reach Trakt: ${e.message}`;
    if (e.status === 401 || e.status === 403) out.hint = 'Trakt rejected the key. Use the Client ID of your Trakt app (not the Client Secret) and redeploy.';
    else if (e.status === 429) out.hint = 'Trakt is rate limiting. Wait a minute and try again.';
    else if (!e.status && !out.hint) out.hint = 'The server could not connect to Trakt. Try again; if it keeps failing, check the Vercel function logs.';
  }
  return res.status(200).json(out);
}
