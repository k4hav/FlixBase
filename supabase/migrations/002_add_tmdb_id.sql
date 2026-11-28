-- Optional TMDB id, used by servers whose URL contains {tmdbId}.
-- If a row is left empty, the site can look the id up from the IMDb id automatically
-- (only when the TMDB_API_KEY env var is set on Vercel). Run this in the Supabase SQL Editor.
alter table movies add column if not exists tmdb_id integer;

alter table movies drop constraint if exists movies_tmdb_id_positive;
alter table movies add constraint movies_tmdb_id_positive
  check (tmdb_id is null or tmdb_id > 0);

create index if not exists movies_tmdb_id_idx on movies (tmdb_id);

-- Your table uses column-level permissions for the anon role, so a new column needs its own grant,
-- otherwise the site gets "permission denied for table movies". Read access only; the public
-- submit form never writes this column.
grant select (tmdb_id) on public.movies to anon;

-- Example: fill the id for an existing movie manually (Inception = 27205):
-- update movies set tmdb_id = 27205 where imdb_id = 'tt1375666';
