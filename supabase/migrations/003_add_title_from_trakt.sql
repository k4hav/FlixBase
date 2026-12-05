-- ─────────────────────────────────────────────────────────────
--  003: "Add a movie or series" (Trakt search, no admin approval)
--  Run this once in Supabase → SQL Editor.
-- ─────────────────────────────────────────────────────────────

-- 1. Columns the feature fills (each is skipped if it already exists)
alter table public.movies add column if not exists status       text default 'pending';
alter table public.movies add column if not exists imdb_id      text;
alter table public.movies add column if not exists tmdb_id      integer;
alter table public.movies add column if not exists tmdb_type    text;       -- 'movie' or 'tv'
alter table public.movies add column if not exists trakt_id     integer;
alter table public.movies add column if not exists runtime      integer;    -- minutes
alter table public.movies add column if not exists trailer_url  text;
alter table public.movies add column if not exists uploaded_by  text;

-- 2. The same title can only exist once. Skipped (with a notice) if duplicates already exist.
do $$
begin
  if exists (select 1 from public.movies where imdb_id is not null group by imdb_id having count(*) > 1) then
    raise notice 'Duplicate imdb_id values exist, so the unique index was skipped. Remove the duplicates and run this file again.';
  else
    create unique index if not exists movies_imdb_id_unique on public.movies (imdb_id) where imdb_id is not null;
  end if;
end $$;

-- 3. The site must be able to read the new columns (your table uses column-level permissions)
grant select (status, imdb_id, tmdb_id, tmdb_type, trakt_id, runtime, trailer_url, uploaded_by) on public.movies to anon;

-- ─────────────────────────────────────────────────────────────
--  Which key does the server use to save a title?
--
--  RECOMMENDED: add SUPABASE_SERVICE_ROLE_KEY in Vercel (never with NEXT_PUBLIC_).
--  Then the server saves titles itself, and you can stop the public from writing to the table
--  directly by removing the anon insert rights below. Run these two lines after you set the key:
--
--    drop policy if exists "public_insert_movies" on public.movies;
--    revoke insert on public.movies from anon;
--
--  WITHOUT a service role key (works, but less safe): the server uses the public anon key, which
--  then needs permission to insert. Uncomment and run:
--
--    create policy "public_insert_movies" on public.movies for insert with check (true);
--    grant insert (title, year, type, language, genre, rating, poster_url, overview, imdb_id,
--                  tmdb_id, tmdb_type, trakt_id, runtime, trailer_url, uploaded_by, links, status)
--      on public.movies to anon;
-- ─────────────────────────────────────────────────────────────
