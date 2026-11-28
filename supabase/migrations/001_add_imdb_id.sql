-- Player ke liye IMDb id (e.g. tt1375666). Supabase SQL Editor me run karo.
alter table movies add column if not exists imdb_id text;

alter table movies drop constraint if exists movies_imdb_id_format;
alter table movies add constraint movies_imdb_id_format
  check (imdb_id is null or imdb_id ~ '^tt[0-9]{6,10}$');

create index if not exists movies_imdb_id_idx on movies (imdb_id);

-- Existing movie me manually bharne ka example:
-- update movies set imdb_id = 'tt1375666' where title = 'Inception';
