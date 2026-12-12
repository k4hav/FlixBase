<div align="center">

<img src="docs/banner.svg" alt="FlixBase" width="100%" />

<br />

[![Live](https://img.shields.io/badge/Live-flix--base.vercel.app-e50914?style=for-the-badge&labelColor=0d0d0f)](https://flix-base.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-e50914?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=0d0d0f)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Database-e50914?style=for-the-badge&logo=supabase&logoColor=white&labelColor=0d0d0f)](https://supabase.com)
[![License](https://img.shields.io/badge/License-Apache%202.0-e50914?style=for-the-badge&labelColor=0d0d0f)](LICENSE)

**A free movie and series hub with a Netflix-style home page, a built-in player and no login.**

</div>

<br />

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="Home page with a trailer playing behind the title" /></td>
    <td width="50%"><img src="docs/screenshots/library.png" alt="Library grid with filters" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Home</b> — a muted trailer plays behind each slide</sub></td>
    <td align="center"><sub><b>Library</b> — search, filters and poster cards</sub></td>
  </tr>
</table>

---

## What is FlixBase?

FlixBase is a movie and series library you host yourself. Titles live in a Supabase table. The site reads them, shows a billboard with trailers, and plays each title in a built-in player that has up to ten servers and switches by itself when one fails.

Visitors can also add a missing title in one click. They search the Trakt database, press **Add**, and it is live. Nothing to approve.

---

## Features

| | Feature | What it does |
|---|---------|--------------|
| 🎞️ | **Billboard with trailers** | Seven rotating slides. A muted YouTube trailer plays behind the title, and the next one is already loading. |
| ▶️ | **Built-in player** | Up to 10 servers. Checks each one, moves on if it is down or slow, and remembers your choice. |
| 📺 | **Real seasons and episodes** | Only the seasons and episodes that exist. Each episode shows its picture, runtime, air date and summary. |
| ➕ | **Add a title yourself** | Search Trakt, click Add. The server saves the details, so nobody can add custom text or links. |
| 🔖 | **My List** | Save titles in your own browser. No account. |
| 🔎 | **Search and filters** | Search by name, then filter by type, language and genre. |
| 🎯 | **More like this** | Related titles on every page, ranked by shared genres and type. |
| 🔗 | **Clean links and SEO** | Links like `/movies/dune-part-two-2024--42`, a sitemap, canonical tags, social previews and structured data. |
| 🚫 | **No ads, no popups** | Nothing is injected into the pages. |
| 📱 | **Works on phones** | The layout, the trailer and the player all work on a phone. |

---

## How it works

Each diagram is animated. The moving dots show data travelling between the parts.

### 1. The big picture

<div align="center">
<img src="docs/flow-architecture.svg" alt="Architecture: visitor, Next.js on Vercel, Supabase, Trakt, TMDB and embed servers" width="100%" />
</div>

The browser asks Next.js for a page. Next.js reads titles from Supabase and builds the page ahead of time, then refreshes it every 60 seconds. Secret keys (Trakt, TMDB, the Supabase service key) only exist on the server. The player and the trailer load straight from their own servers, so the video never passes through the site.

### 2. The player and failover

<div align="center">
<img src="docs/flow-player.svg" alt="Player trying server 1, then server 2 when server 1 is down" width="100%" />
</div>

Press play and the player tries Server 1. If it does not answer, or the page takes too long, it moves to Server 2, then 3, then 4 and so on, and tells you. If you click a server yourself, it is never skipped automatically.

### 3. Adding a missing title

<div align="center">
<img src="docs/flow-add-title.svg" alt="Add flow: search Trakt, click Add, the server re-fetches and saves" width="100%" />
</div>

The visitor only sends a Trakt id. The server fetches every detail from Trakt itself, skips a title that already exists, looks up a poster and saves the row. Each visitor can add 6 titles per 10 minutes.

### 4. Seasons and episodes

<div align="center">
<img src="docs/flow-series.svg" alt="Series flow: /api/series, TMDB first, Trakt as fallback" width="100%" />
</div>

Streaming servers number seasons the TMDB way, so TMDB is asked first. Trakt is only the fallback. This keeps the season list in step with what the player can actually play.

### 5. The home billboard

<div align="center">
<img src="docs/flow-hero.svg" alt="Billboard flow: pick 7 titles, find trailer, play muted, preload next" width="100%" />
</div>

Slides are picked in this order: titles marked `featured`, then titles with a saved `trailer_url`, then the newest titles with a poster. A trailer slide stays 30 seconds. A slide without a trailer stays 6 seconds.

---

## Tech stack

| Part | Tool |
|------|------|
| Framework | Next.js (pages router), React 18 |
| Styling | Tailwind CSS 3, Framer Motion, Lucide icons |
| Database | Supabase (Postgres) with row level security |
| Data sources | Trakt, TMDB, OMDb |
| Hosting | Vercel |
| Analytics | Vercel Analytics |

---

## Project structure

```
flixbase/
├── components/
│   ├── VideoPlayer.jsx       ← 4 servers, failover, season/episode controls
│   ├── EpisodeList.jsx       ← season tabs and episode cards
│   ├── HeroTrailer.jsx       ← muted YouTube trailer behind the billboard
│   ├── AddTitleModal.jsx     ← Trakt search and Add
│   ├── MovieCard.jsx         ← poster card with My List button
│   ├── Navbar.jsx            ← wordmark, tabs, My List
│   └── SearchBar.jsx
├── hooks/
│   └── useCollection.js      ← My List (browser storage)
├── lib/
│   ├── supabase.js           ← database functions
│   ├── embed.js              ← server list, id placeholders, URL builder
│   ├── trakt.js              ← Trakt client and rate limit
│   └── seo.js                ← slugs, site URL, structured data
├── pages/
│   ├── index.jsx             ← billboard, search, library grid
│   ├── movies/[id].jsx       ← player, details, episodes, more like this
│   ├── collection.jsx        ← My List
│   ├── games.jsx, games/     ← games
│   ├── live.jsx, contact.jsx, support.jsx, submit-game.jsx
│   ├── sitemap.xml.js        ← generated sitemap
│   └── api/
│       ├── series.js         ← seasons and episodes
│       ├── trailer.js        ← trailer lookup
│       └── trakt/            ← search.js, add.js, status.js
├── supabase/
│   ├── schema.sql            ← run first on a new project
│   └── migrations/           ← run these on an existing project
├── public/                   ← favicon, og-image.jpg, robots.txt
└── docs/                     ← README images and animated diagrams
```

---

## Quick setup

### 1. Clone

```bash
git clone https://github.com/k4hav/FlixBase.git
cd FlixBase
npm install
```

### 2. Create the database

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste `supabase/schema.sql` and run it.
3. Open **Settings → API** and copy the **Project URL** and the **anon public key**.

Already have a `movies` table? Run the files in `supabase/migrations/` in order instead (`001`, `002`, `003`).

### 3. Add your keys

```bash
cp .env.local.example .env.local
```

Fill in `.env.local`. The full list is in the next section.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment variables

Variables that start with `NEXT_PUBLIC_` are built into the site and visible to everyone. Everything else stays on the server. **Never** put a secret key behind `NEXT_PUBLIC_`.

| Variable | Needed | Purpose |
|----------|--------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public key for reading titles |
| `TRAKT_CLIENT_ID` | For Add and trailers | Searches Trakt. Free at [trakt.tv/oauth/applications/new](https://trakt.tv/oauth/applications/new) |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Lets the server save added titles safely |
| `TMDB_ACCESS_TOKEN` | Recommended | TMDB "API Read Access Token" (starts with `eyJ`). Powers season counts, episodes, ids, posters, cast, director and the `/api/tmdb` route. `TMDB_API_KEY` also works |
| `OMDB_API_KEY` | Optional | Fallback poster and IMDb id lookup |
| `NEXT_PUBLIC_EMBED_1..10_NAME` | Yes (at least 1) | Name shown on the server button |
| `NEXT_PUBLIC_EMBED_1..10_MOVIE_URL` | Yes (at least 1) | Movie link template |
| `NEXT_PUBLIC_EMBED_1..10_TV_URL` | For series | Series link template |
| `NEXT_PUBLIC_ADFREE_SERVERS` | Optional | Server numbers to mark with an "Ad-free" badge, for example `3` or `3,5` |
| `NEXT_PUBLIC_EMBED_SANDBOX` | Optional | `false` if a provider refuses to play in the sandbox |
| `NEXT_PUBLIC_EMBED_LOAD_TIMEOUT` | Optional | Milliseconds before switching server. Default `15000` |

---

## Deploy on Vercel

1. Push the repo to your GitHub account.
2. On [vercel.com](https://vercel.com) choose **Add New → Project** and import it.
3. Add the environment variables above.
4. Press **Deploy**.

After you change any `NEXT_PUBLIC_*` value, open **Deployments → ⋯ → Redeploy** and turn **Use existing Build Cache** off. Those values are fixed at build time.

---

## The player

The movie page works out the video link for each title. You set up to ten servers once, as link templates. The player fills in the ids.

| Placeholder | Replaced with |
|-------------|---------------|
| `{id}` or `{imdbId}` | IMDb id, for example `tt6921996` |
| `{tmdbId}` | TMDB id, for example `463272` |
| `{season}` | Season number |
| `{ep}` or `{episode}` | Episode number |
| `{lang}` | Language code such as `hi` or `en` (if the provider supports it) |
| `{autoplay}` | `1` or `0` (if the provider supports it) |

```env
NEXT_PUBLIC_EMBED_1_NAME=Server 1
NEXT_PUBLIC_EMBED_1_MOVIE_URL=https://provider-one.example/embed/movie/{id}
NEXT_PUBLIC_EMBED_1_TV_URL=https://provider-one.example/embed/tv/{id}/{season}/{ep}

NEXT_PUBLIC_EMBED_2_NAME=Server 2
NEXT_PUBLIC_EMBED_2_MOVIE_URL=https://provider-two.example/movie/{tmdbId}
NEXT_PUBLIC_EMBED_2_TV_URL=https://provider-two.example/tv/{tmdbId}/{season}/{episode}
```

Use the exact link format your provider documents. Only `https` links are accepted. A server is hidden for a title that does not have the id it needs. A `tmdb_id` saved in the table is always used before the automatic lookup.

Make sure the site can read the id columns:

```sql
grant select (imdb_id, tmdb_id) on public.movies to anon;
```

### Troubleshooting a server

Add `?playerdebug=1` to a movie page address and click the gear icon. The panel shows how many servers are set, which are hidden and why, both ids, and the exact link every server loads.

| What you see | Likely cause | Fix |
|--------------|--------------|-----|
| A server is missing from the buttons | The title has no id that server needs | Fill `imdb_id` or `tmdb_id`, or set `TMDB_API_KEY` |
| "404 Not Found" inside the player | The provider does not know that link | Compare with the provider's documented format and check the id |
| Works in its own tab, blank on your site | The provider blocks embedding | Use another provider, or try `NEXT_PUBLIC_EMBED_SANDBOX=false` |
| Old links after editing Vercel | Site was not rebuilt | Redeploy with the build cache off |
| Home page empty, "permission denied" | A column is not readable by the site | Run the `grant select` line above |

---

## Adding titles

### Visitors

Search for a title on the home page. If it is not there, **Can't find your title?** opens a Trakt search. One click on **Add** saves it with its ids, year, genres, language, rating, runtime, description and poster. Setup, once:

1. Create a free Trakt app and copy the **Client ID**.
2. In Supabase run `supabase/migrations/003_add_title_from_trakt.sql`.
3. In Vercel add `TRAKT_CLIENT_ID`, and `SUPABASE_SERVICE_ROLE_KEY` (recommended). Redeploy.

Open `/api/trakt/status` on your site to see what is working and what is missing.

### You

Open **Supabase → Table Editor → `movies`** and insert a row. Set `status` to `approved` so it shows.

### Choosing the billboard slides

- Set `featured` to `true` on the titles you want first.
- Set `trailer_url` (a YouTube link) to pick the trailer yourself. Without it, the site looks one up from Trakt.
- With nothing set, the newest titles with a poster are used.

---

## SEO

- Every title has a readable link: `/movies/title-year--id`. Old links redirect to it.
- `/sitemap.xml` is generated from the database, and `robots.txt` points to it.
- Each page has a canonical link, social preview tags and structured data for search engines.
- After deploying, submit `https://your-domain/sitemap.xml` in Google Search Console.

---

## Routes

| Page | URL | What it is |
|------|-----|------------|
| Home | `/` | Billboard, search, library |
| Title | `/movies/[slug]` | Player, details, episodes, more like this |
| My List | `/collection` | Titles saved in your browser |
| Games | `/games` | Games |
| Live, Contact, Support | `/live`, `/contact`, `/support` | Info pages |

| API | Method | What it does |
|-----|--------|--------------|
| `/api/trakt/search` | GET | Search Trakt for a title to add |
| `/api/trakt/add` | POST | Save a title from its Trakt id (rate limited) |
| `/api/trakt/status` | GET | Checks keys and permissions and tells you what is missing |
| `/api/tmdb` | GET | Everything TMDB has for a title in one call: details, cast, crew, trailer, images, ratings, where to stream, recommendations. Use `?imdb=tt...&type=movie` (or `tv`). Cached 6 hours |
| `/api/series` | GET | Seasons and episodes (TMDB first, Trakt as fallback). Cached 1 hour |
| `/api/trailer` | GET | Finds a YouTube trailer id. Cached 7 days |
| `/sitemap.xml` | GET | Generated sitemap |

---

## Notes

- FlixBase does not own or host any content. Titles and links come from the internet. If something should not be here, use the contact page and it will be removed.
- Never commit `.env.local`. The `.gitignore` already blocks it.
- Animated diagrams play when you view this page in a browser on GitHub.

---

## Contributing

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security problems through [SECURITY.md](SECURITY.md).

## License

Apache License 2.0. See [LICENSE](LICENSE).

<div align="center">

<br />

Made by [k4hav](https://github.com/k4hav) · Star the repo if it helped

</div>
