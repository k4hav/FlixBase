<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=220&section=header&text=FlixBase&fontSize=70&fontColor=fff&animation=twinkling&fontAlignY=38&desc=Your%20Cinematic%20Universe&descAlignY=58&descSize=20" width="100%"/>

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&pause=1000&color=C9A84C&center=true&vCenter=true&width=600&lines=Discover+Movies%2C+Web+Series+%26+Anime;Watch+In+The+Built-in+Player+%E2%80%A2+4+Servers+%E2%80%A2+Auto+Failover;Build+Your+Collection+%E2%80%A2+No+Login+%E2%80%A2+No+Ads" alt="Typing SVG" />

<br/>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-flix--base.vercel.app-c9a84c?style=for-the-badge&logo=vercel&logoColor=white)](https://flix-base.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue?style=for-the-badge&logo=apache)](LICENSE)

![Stars](https://img.shields.io/github/stars/k4hav/FlixBase?style=for-the-badge&color=gold)
![Forks](https://img.shields.io/github/forks/k4hav/FlixBase?style=for-the-badge&color=blue)
![Last Commit](https://img.shields.io/github/last-commit/k4hav/FlixBase?style=for-the-badge&color=orange)
![Repo Size](https://img.shields.io/github/repo-size/k4hav/FlixBase?style=for-the-badge&color=purple)

<img src="https://cdn.pixabay.com/animation/2023/10/10/13/26/13-26-07-593_512.gif" width="300"/>

</div>

---

## ✨ What is FlixBase?

FlixBase is a self-hosted movie hub for discovering movies, web series and anime, with a built-in player and a personal collection. No subscriptions, no ads, no login required — completely free.

<div align="center">



</div>

---

## 🚀 Features

<div align="center">

| Feature | Description |
|---------|-------------|
| 🌌 Cinematic UI | Dark theme with animated constellation background and shooting stars |
| 🔍 Instant Search | Search by title, genre, or language in real time |
| 🎞️ Movie Cards | 3D tilt cards with poster, rating, genre, and download count |
| ▶️ Built-in Player | Watch on the movie page. The player builds its own link from the IMDb or TMDB id already in your database |
| 🔁 4 Servers + Auto Failover | If a server is down or slow, the player moves to the next one. You can also switch by hand |
| 🎚️ Series Controls | Season and episode dropdowns with Previous and Next buttons. Remembers where you stopped |
| 🌐 Language and Settings | Language, autoplay and auto-switch options in a small settings panel |
| ⬇️ Download Links | Multiple download links per title with quality info (1080p, 4K, etc.) |
| 📺 Anime Section | Dedicated anime category with filter |
| ❤️ My Collection | Save favourites to browser — no login needed |
| 👤 Uploader Credit | Uploaded by name shown on movie page |
| 🚀 Free Hosting | Deploy on Vercel for free |
| 🗄️ Free Database | Powered by Supabase free tier |

</div>

---

## 🛠️ Tech Stack

<div>

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Framer](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

| Technology | Purpose |
|-----------|---------|
| **Next.js 14** | React framework with SSG and ISR |
| **Supabase** | PostgreSQL database and API |
| **Framer Motion** | Animations, transitions, 3D effects |
| **TMDB and IMDb ids** | Used to build the player link for each title |
| **Tailwind CSS** | Utility-first styling |
| **Lucide React** | Icon library |

---

## 📁 Project Structure

```
flixbase/
├── components/
│   ├── CinematicBackground.jsx   ← Canvas star + constellation animation
│   ├── MovieCard.jsx             ← 3D tilt card with heart save button
│   ├── Navbar.jsx                ← Animated navbar with collection badge
│   ├── SearchBar.jsx             ← Animated search input
│   └── VideoPlayer.jsx           ← Built-in player: 4 servers, failover, episodes
├── hooks/
│   └── useCollection.js          ← localStorage collection hook
├── lib/
│   ├── supabase.js               ← All database functions
│   └── embed.js                  ← Server list, id placeholders and URL builder
├── pages/
│   ├── index.jsx                 ← Home — hero, search, movie grid
│   ├── collection.jsx            ← My saved collection
│   ├── movies/[id].jsx           ← Movie detail page
│   ├── _app.jsx                  ← Global layout + page transitions
│   └── _document.jsx             ← SEO, fonts, favicon
├── styles/
│   └── globals.css               ← Custom CSS, dark theme, animations
├── supabase/
│   ├── schema.sql                ← Run this first in Supabase SQL Editor
│   └── migrations/               ← Run these if your table already exists
│       ├── 001_add_imdb_id.sql
│       └── 002_add_tmdb_id.sql
└── public/
    ├── favicon.svg
    └── site.webmanifest
```

---

## ⚡ Quick Setup Guide

### Step 1 — Clone the Repository

```bash
git clone https://github.com/k4hav/FlixBase.git
cd FlixBase
```

### Step 2 — Set Up Supabase Database (Free)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project** and wait ~2 minutes for setup
3. Go to **SQL Editor** → **New Query**
4. Paste the entire contents of `supabase/schema.sql` and click **Run**
5. Go to **Settings → API** and copy:
   - `Project URL`
   - `anon public` key

### Step 3 — Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

To turn on the built-in player, also add your servers. See the **Built-in Video Player** section below.

### Step 4 — Install and Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser 🎉

---

## 🌐 Deploy on Vercel (Free)

<div align="center">

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/k4hav/FlixBase)

</div>

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click **Add New Project** → import your `FlixBase` repository
4. Add environment variables in the Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Optional, for the player: the `NEXT_PUBLIC_EMBED_*` servers and `TMDB_API_KEY`
5. Click **Deploy** — your site will be live in ~2 minutes

You will receive a free domain like `flixbase.vercel.app`

---

## ▶️ Built-in Video Player

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=18&pause=1200&color=C9A84C&center=true&vCenter=true&width=620&lines=4+servers%2C+one+player;Server+down%3F+It+switches+by+itself;IMDb+ids+and+TMDB+ids+supported" alt="Player features" />

![Servers](https://img.shields.io/badge/Servers-4-c9a84c?style=for-the-badge) ![Failover](https://img.shields.io/badge/Auto%20Failover-On-3ECF8E?style=for-the-badge) ![Ids](https://img.shields.io/badge/IMDb%20%2B%20TMDB-Supported-0055FF?style=for-the-badge)

</div>

The movie page (`/movies/[id]`) has a player that works out the video link by itself. You set up to **4 servers** once, using link templates. The player fills in the ids for every title.

<div align="center">

```
 Click Play ─► Server 1 ──ok──► Playing
                  │
                  └─ down or slow ─► Server 2 ──ok──► Playing
                                        │
                                        └─ down or slow ─► Server 3 ─► Server 4
```

</div>

### How it works

- **Automatic failover:** before loading, the player checks that a server answers. If it does not answer, or the page takes too long to load, it moves to the next server and tells you.
- **Manual switch:** click Server 1, 2, 3 or 4 at any time. A server you pick yourself is never skipped automatically.
- **Two kinds of id:** some servers use the IMDb id, others use the TMDB id. You can mix them. A server is hidden for a title that does not have the id it needs.
- **Series:** pick the season and episode from the dropdowns, or use Previous and Next. The last episode you watched is remembered in your browser.
- **Settings (gear icon):** language, autoplay and automatic switching. Reload and fullscreen are next to it.

### Step 1 — Add the id columns in Supabase

New project: `supabase/schema.sql` already has them. Existing project: open **SQL Editor** and run the two files in `supabase/migrations/` in order:

```sql
-- 001_add_imdb_id.sql and 002_add_tmdb_id.sql, then make sure the site can read the columns:
grant select (imdb_id, tmdb_id) on public.movies to anon;
```

Then fill in `imdb_id` (for example `tt6921996`) for your titles. `tmdb_id` is optional (see Step 3).

### Step 2 — Add your servers in Vercel

Open **Vercel → your project → Settings → Environment Variables** and add these. Leave a server empty to skip it.

```env
NEXT_PUBLIC_EMBED_1_NAME=Server 1
NEXT_PUBLIC_EMBED_1_MOVIE_URL=https://provider-one.example/embed/movie/{id}
NEXT_PUBLIC_EMBED_1_TV_URL=https://provider-one.example/embed/tv/{id}/{season}/{ep}

NEXT_PUBLIC_EMBED_2_NAME=Server 2
NEXT_PUBLIC_EMBED_2_MOVIE_URL=https://provider-two.example/movie/{tmdbId}
NEXT_PUBLIC_EMBED_2_TV_URL=https://provider-two.example/tv/{tmdbId}/{season}/{episode}

# Servers 3 and 4 work the same way: NEXT_PUBLIC_EMBED_3_*, NEXT_PUBLIC_EMBED_4_*
```

Replace the example addresses with the exact link format your provider documents. Only `https` links are accepted.

| Placeholder | Replaced with |
|-------------|---------------|
| `{id}` or `{imdbId}` | IMDb id, for example `tt6921996` |
| `{tmdbId}` | TMDB id, for example `463272` |
| `{season}` | Season number |
| `{ep}` or `{episode}` | Episode number |
| `{lang}` | Language code such as `hi` or `en` (only if the provider supports it) |
| `{autoplay}` | `1` or `0` (only if the provider supports it) |

### Step 3 — TMDB ids (only if a server uses `{tmdbId}`)

Either fill the `tmdb_id` column yourself, or let the site look it up from the IMDb id:

1. Create a free key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).
2. Add it in Vercel as `TMDB_API_KEY`. **Do not** start the name with `NEXT_PUBLIC_`. The key stays on the server.

A `tmdb_id` saved in the table is always used before the automatic lookup.

### Step 4 — Redeploy

`NEXT_PUBLIC_*` values are built into the site. After you change any of them, open **Deployments → ⋯ → Redeploy** and turn **Use existing Build Cache** off.

### Optional settings

| Variable | What it does |
|----------|--------------|
| `NEXT_PUBLIC_EMBED_SANDBOX=false` | Use if a provider refuses to play inside the iframe sandbox |
| `NEXT_PUBLIC_EMBED_LOAD_TIMEOUT=15000` | Milliseconds to wait before switching to the next server |
| `OMDB_API_KEY` | Finds a missing IMDb id from the title and year (a title match, so check the result) |

### Troubleshooting a server

Add `?playerdebug=1` to a movie page address and click the gear icon. The panel shows:

- how many servers are set, and which ones are hidden for this title and why
- the IMDb and TMDB ids, each with a link to check it
- the exact link every server loads, so you can open it on its own

| What you see | Likely cause | Fix |
|--------------|--------------|-----|
| A server is missing from the buttons | The title has no id that server needs | Fill `imdb_id` or `tmdb_id`, or set `TMDB_API_KEY` |
| "404 Not Found" inside the player | The provider does not know that link | Compare the link with the provider's documented format, and check the id is right |
| Works in its own tab, blank on your site | The provider blocks other sites from embedding it | Use a different provider, or try `NEXT_PUBLIC_EMBED_SANDBOX=false` |
| Old links still used after editing Vercel | Site was not rebuilt | Redeploy with the build cache off |
| Homepage empty, "permission denied" | New column is not readable by the site | Run the `grant select` line from Step 1 |

---

## 📖 Pages Overview

| Page | URL | Description |
|------|-----|-------------|
| Home | `/` | Hero section, search bar, movie grid with filters |
| Movie Detail | `/movies/[id]` | Built-in player, full info, poster, download links, uploader credit |
| My Collection | `/collection` | Browser-saved favourites (no login needed) |

---

## 🎬 Adding Movies and Series

### Visitors (no login, no approval)

Search for a title on the home page. If it is not in the library, a **"Can't find the movie or series you want?"** box appears under the results. The button opens a search window that looks the title up in the Trakt database. One click on **Add** saves it to FlixBase with its IMDb id, TMDB id, year, genres, language, rating, runtime, description and poster. It is live immediately, and the visitor is told to refresh the site in a few seconds.

Visitors only send a Trakt id. The server fetches every detail from Trakt itself, so nobody can add custom text or links. A title that already exists is never added twice.

### Setup (once)

1. Create a free app at [trakt.tv/oauth/applications/new](https://trakt.tv/oauth/applications/new) and copy the **Client ID**.
2. In **Supabase → SQL Editor**, run `supabase/migrations/003_add_title_from_trakt.sql`.
3. In **Vercel → Settings → Environment Variables**, add:

| Variable | Needed | Purpose |
|----------|--------|---------|
| `TRAKT_CLIENT_ID` | Yes | Searches the Trakt database. Stays on the server |
| `SUPABASE_SERVICE_ROLE_KEY` | Recommended | Lets the server save titles safely (Supabase → Project Settings → API) |
| `TMDB_API_KEY` or `OMDB_API_KEY` | Optional | Finds a poster for the new title |

4. Redeploy. Do **not** start any of these names with `NEXT_PUBLIC_`.

### You (manual)

Open **Supabase → Table Editor → `movies`** and insert a row. Set `status` to `approved` so it shows on the site.

---

## ❤️ My Collection Feature

- Hover over any movie card and click the **heart icon** to save it
- Go to `/collection` to view all saved titles
- Collection is stored in your **browser's localStorage** — no account needed
- Stays saved even after closing the tab or browser

---

## ⚠️ Important Notes

- **Never push `.env.local` to GitHub** — it contains your secret keys
- The `.gitignore` file already blocks it automatically
- Add environment variables manually in the Vercel dashboard
- Supabase free tier includes 500MB database storage and unlimited reads

---

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

<div align="center">

![Contributors](https://contrib.rocks/image?repo=k4hav/FlixBase)

</div>

---

## 📄 License

This project is licensed under the **Apache License 2.0** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made by [k4hav](https://github.com/k4hav)

⭐ Star this repo if you found it useful!

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=120&section=footer"/>

</div>
