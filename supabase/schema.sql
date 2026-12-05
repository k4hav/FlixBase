-- ═══════════════════════════════════════════
--  FlixHub — Supabase Schema
--  Run this in your Supabase SQL Editor
-- ═══════════════════════════════════════════

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ── Movies Table ──────────────────────────
create table if not exists movies (
  id          uuid default gen_random_uuid() primary key,
  title       text not null,
  year        text,
  type        text default 'Movie',        -- Movie | Series | Documentary | Short Film
  language    text,
  genre       text,
  rating      text,
  poster_url  text,
  overview    text,
  imdb_id     text check (imdb_id is null or imdb_id ~ '^tt[0-9]{6,10}$'),  -- used by the player
  tmdb_id     integer,
  tmdb_type   text,                        -- 'movie' | 'tv'
  trakt_id    integer,
  runtime     integer,                     -- minutes
  trailer_url text,
  uploaded_by text,
  status      text default 'pending',      -- 'approved' rows are shown on the site
  links       jsonb default '[]'::jsonb,   -- [{label, url, color}]
  featured    boolean default false,
  created_at  timestamptz default now()
);

create unique index if not exists movies_imdb_id_unique on movies (imdb_id) where imdb_id is not null;

-- ── Row Level Security ────────────────────
alter table movies   enable row level security;

-- Public can read everything
create policy "public_read_movies"   on movies   for select using (true);

-- Public can insert
create policy "public_insert_movies"   on movies   for insert with check (true);

-- Public can update (for votes, admin edits)
create policy "public_update_movies"   on movies   for update using (true);

-- Public can delete (admin)
create policy "public_delete_movies" on movies for delete using (true);

-- ── Seed Sample Data ──────────────────────
insert into movies (title, year, type, language, genre, rating, poster_url, overview, links, featured) values
(
  'Pushpa 2: The Rule', '2024', 'Movie', 'Telugu/Hindi', 'Action',  '8.3',
  'https://image.tmdb.org/t/p/w342/eTlR0swrUJL0y6yjGWBFkOJvCMW.jpg',
  'Pushpa Raj expands his red-sandalwood smuggling empire and faces a fierce new antagonist bent on destroying everything he has built.',
  '[{"label":"JioCinema","url":"https://www.jiocinema.com","color":"#6B4DE6"},{"label":"Amazon Prime","url":"https://www.primevideo.com","color":"#00A8E1"}]',
  true
),
(
  'Stree 2', '2024', 'Movie', 'Hindi', 'Horror Comedy', '7.9',
  'https://image.tmdb.org/t/p/w342/pvBHkB2MzO0L9OwxFwcuJDfX7gL.jpg',
  'The gang of Chanderi faces a far more terrifying supernatural force than Stree — one that may require an unlikely alliance to defeat.',
  '[{"label":"Netflix","url":"https://www.netflix.com","color":"#E50914"}]',
  true
),
(
  'Mirzapur S3', '2024', 'Series', 'Hindi', 'Crime Drama', '8.1',
  'https://image.tmdb.org/t/p/w342/2sLUoMmYlEEt8cq6DQhz8oTIUcW.jpg',
  'The power struggle for control of Mirzapur reaches a boiling point as old loyalties shatter and new blood rises to claim the throne.',
  '[{"label":"Amazon Prime","url":"https://www.primevideo.com","color":"#00A8E1"}]',
  false
),
(
  'Animal', '2023', 'Movie', 'Hindi', 'Action Drama', '6.8',
  'https://image.tmdb.org/t/p/w342/oaGvjB0DvdhXhOAuEV3F9VM1xSO.jpg',
  'A son''s obsessive devotion to his father spirals into violence and vengeance as corporate conspiracies and family betrayals collide.',
  '[{"label":"Netflix","url":"https://www.netflix.com","color":"#E50914"},{"label":"JioCinema","url":"https://www.jiocinema.com","color":"#6B4DE6"}]',
  false
);
