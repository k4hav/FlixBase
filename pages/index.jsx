import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Head from 'next/head';
import { getMovies } from '../lib/supabase';
import CinematicBackground from '../components/CinematicBackground';
import SearchBar from '../components/SearchBar';
import MovieCard from '../components/MovieCard';
import AddTitleModal from '../components/AddTitleModal';
import { movieUrl } from '../lib/seo';
import HeroTrailer, { youtubeId } from '../components/HeroTrailer';
import { ChevronLeft, ChevronRight, Download, Play, Info } from 'lucide-react';


function NoticeBoard() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <motion.div
      initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
      className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 mb-6"
    >
      <div className="relative px-5 py-4 rounded-2xl overflow-hidden flex items-start gap-4"
        style={{ background:'rgba(229,9,20,0.06)', border:'1px solid rgba(229,9,20,0.2)', backdropFilter:'blur(12px)' }}>
        <motion.div className="absolute inset-0 pointer-events-none"
          style={{ background:'linear-gradient(105deg,transparent 30%,rgba(229,9,20,0.06) 50%,transparent 70%)' }}
          animate={{ x:['-100%','200%'] }}
          transition={{ repeat:Infinity, duration:5, ease:'easeInOut', repeatDelay:3 }}
        />
        <motion.div animate={{ rotate:[-5,5,-5] }}
          transition={{ repeat:Infinity, duration:2, ease:'easeInOut' }}
          className="text-xl flex-shrink-0 relative z-10">
          📢
        </motion.div>
        <div className="flex-1 relative z-10">
          <p className="text-xs font-semibold mb-1" style={{ color:'#ff4d55' }}>Notice</p>
          <p className="text-[11px] leading-relaxed" style={{ color:'#a3a3a3' }}>
            <span style={{ color:'#e50914' }}>Disclaimer:</span> FlixBase does not own or host any content.
            All movies, series and links available here are sourced from the internet through deep online research
            We are not responsible for any third-party content. If you have a copyright concern, please{' '}
            <Link href="/contact">
              <span className="underline cursor-pointer"
                style={{ color:'#e50914' }}
                onMouseEnter={e=>e.target.style.color='#ff8a90'}
                onMouseLeave={e=>e.target.style.color='#e50914'}>
                contact us
              </span>
            </Link>
            {' '}and we will remove it immediately. 🙏
          </p>
{/* Why FlixBase */}
<div className="mt-4 pt-4 border-t border-white/10">
  <p
    className="text-xs font-semibold mb-1"
    style={{ color: '#e50914' }}
  >
    Why FlixBase?
  </p>

  <p
    className="text-[11px] leading-relaxed"
    style={{ color: '#a3a3a3' }}
  >
   FlixBase is completely ad-free. 
   I don’t place any ads on the platform. 
    I make finding and downloading content 
    easier by removing most of the unwanted 
    ads, pop-ups, redirects, and unnecessary 
    distractions found on other websites.
  </p>
</div>
          
        </div>
        <motion.button whileHover={{ scale:1.1, rotate:90 }} whileTap={{ scale:0.9 }}
          onClick={() => setVisible(false)}
          className="flex-shrink-0 relative z-10 w-6 h-6 rounded-full flex items-center justify-center"
          style={{ background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', color:'#808080' }}>
          ✕
        </motion.button>
      </div>
    </motion.div>
  );
}

const PER_PAGE = 24;

// Shown under the search results: lets a visitor add a title that is missing.
function AddTitlePrompt({ onOpen, compact = false }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className={`text-center ${compact ? 'mt-2 mb-10 py-6' : 'py-6'} px-5 rounded-2xl max-w-xl mx-auto`}
      style={{ background: 'rgba(229,9,20,0.05)', border: '1px solid rgba(229,9,20,0.15)' }}>
      <h3 className="text-sm font-medium mb-1" style={{ color: '#ff4d55' }}>Can&apos;t find the movie or series you want?</h3>
      <p className="text-xs mb-4" style={{ color: '#7a7a6a' }}>Search the movie database and add it to FlixBase yourself. It takes a few seconds.</p>
      <button type="button" onClick={onOpen} className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs">
        Add a movie or series
      </button>
    </motion.div>
  );
}

export default function Home({ movies: initial }) {
  const [movies,  setMovies]  = useState(initial || []);
  const [query,   setQuery]   = useState('');
  const [filter,  setFilter]  = useState('All');
  const [page,    setPage]    = useState(1);
  const [loading, setLoading] = useState(!initial);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (!initial) getMovies().then(d => { setMovies(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  // Reset to page 1 when filter or search changes
  useEffect(() => { setPage(1); }, [query, filter]);

  // 4 billboard titles: featured ones first, then the newest with a poster
  const heroes = (() => {
    const withArt = movies.filter(m => m.poster_url);
    const picked = withArt.filter(m => m.featured);
    [...withArt.filter(m => youtubeId(m.trailer_url)), ...withArt].forEach(m => { if (picked.length < 4 && !picked.includes(m)) picked.push(m); });
    return picked.slice(0, 4);
  })();
  const [hi, setHi] = useState(0);
  const [paused, setPaused] = useState(false);
  const hero = heroes[hi % Math.max(heroes.length, 1)];

  // trailer behind the billboard: desktop only, skipped for reduced motion / data saver
  const [trailerOk, setTrailerOk] = useState(false);
  const [trailerFor, setTrailerFor] = useState({}); // id -> youtube id (looked up for titles saved without one)
  const [trailerOn, setTrailerOn] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const saver = navigator.connection?.saveData;
    setTrailerOk(window.innerWidth >= 768 && !reduce && !saver);
  }, []);
  const heroTrailer = hero ? (youtubeId(hero.trailer_url) || trailerFor[hero.id] || null) : null;
  useEffect(() => {
    if (!trailerOk || !hero || youtubeId(hero.trailer_url) || trailerFor[hero.id] !== undefined || !hero.imdb_id) return;
    let off = false;
    fetch(`/api/trailer?imdb=${hero.imdb_id}${/series|anime/i.test(hero.type || '') ? '&series=1' : ''}`)
      .then(r => r.json()).then(d => { if (!off) setTrailerFor(t => ({ ...t, [hero.id]: d.youtubeId || null })); })
      .catch(() => { if (!off) setTrailerFor(t => ({ ...t, [hero.id]: null })); });
    return () => { off = true; };
  }, [hero?.id, trailerOk]);
  // let the poster show first, then start the video
  useEffect(() => {
    setTrailerOn(false);
    if (!trailerOk || !heroTrailer) return;
    const t = setTimeout(() => setTrailerOn(true), 900);
    return () => clearTimeout(t);
  }, [hero?.id, heroTrailer, trailerOk]);

  // rotate: quickly without a trailer, give a trailer 30s
  useEffect(() => {
    if (heroes.length < 2 || paused) return;
    const t = setTimeout(() => setHi(i => (i + 1) % heroes.length), trailerOn ? 30000 : 6000);
    return () => clearTimeout(t);
  }, [heroes.length, paused, hi, trailerOn]);
  const types = ['All', 'Movie', 'Series', 'Anime', 'Documentary'];

  const filtered = movies.filter(m => {
    const q = query.toLowerCase();
    const mQ = !q || m.title?.toLowerCase().includes(q) || m.genre?.toLowerCase().includes(q) || m.language?.toLowerCase().includes(q);
    const mT = filter === 'All' || m.type === filter;
    return mQ && mT;
  });

  const noResult   = query && filtered.length === 0;
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  // Page numbers to show
  const getPageNumbers = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (page <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
    if (page >= totalPages - 3) return [1, '...', totalPages-4, totalPages-3, totalPages-2, totalPages-1, totalPages];
    return [1, '...', page-1, page, page+1, '...', totalPages];
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const changePage = (p) => {
    setPage(p);
    setTimeout(() => {
      document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <>
      <Head>
        <title>FlixBase — Watch Movies, Web Series & Anime Online Free</title>
        <meta name="description" content="Watch and download Hindi, Bollywood and Hollywood movies, web series and anime in HD on FlixBase. Search any title and add the ones you can't find." />
        <link rel="canonical" href="https://flix-base.vercel.app/" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="FlixBase" />
        <meta property="og:title" content="FlixBase — Watch Movies, Web Series & Anime Online Free" />
        <meta property="og:description" content="Hindi, Bollywood and Hollywood movies, web series and anime in HD. Search, watch and build your list." />
        <meta property="og:url" content="https://flix-base.vercel.app/" />
        <meta property="og:image" content="https://flix-base.vercel.app/og-image.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="google-site-verification" content="4R4CtipfBA-100wi1HYBeuWjzYxL5I_hYzQlkjIh9q0" />
      </Head>
      <h1 className="sr-only">FlixBase — watch movies, web series and anime online free</h1>

      <div className="min-h-screen bg-deep">
        <CinematicBackground />

        {/* ══ BILLBOARD ══ */}
        {hero ? (
          <section onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="relative overflow-hidden mx-3 sm:mx-8 mt-20 rounded-[28px]" style={{ minHeight: 'min(66vh, 560px)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
            <img key={`bg-${hero.id}`} src={hero.poster_url} alt="" aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-top hero-fade"
              style={{ filter: 'blur(28px) brightness(0.45)', transform: 'scale(1.15)' }} />
            {trailerOn && heroTrailer && <HeroTrailer key={heroTrailer} videoId={heroTrailer} />}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #0d0d0f 0%, rgba(20,20,20,0.55) 45%, rgba(20,20,20,0.15) 100%)' }} />
            <div className="absolute inset-x-0 bottom-0 h-40" style={{ background: 'linear-gradient(to top, #0d0d0f, transparent)' }} />

            <div key={hero.id} className="hero-fade relative max-w-[1400px] mx-auto px-4 sm:px-12 pt-16 pb-14 flex items-end sm:items-center justify-between gap-10" style={{ minHeight: 'min(66vh, 560px)' }}>
              <div className="max-w-xl">
                <h2 className="font-brand text-4xl sm:text-6xl leading-[1.02] text-white mb-4">{hero.title}</h2>
                <div className="flex items-center gap-3 text-[13px] mb-4" style={{ color: '#d2d2d2' }}>
                  {hero.rating && <span className="font-semibold" style={{ color: '#46d369' }}>{hero.rating} rating</span>}
                  {hero.year && <span>{hero.year}</span>}
                  {hero.language && <span>{hero.language}</span>}
                  {hero.genre && <span className="hidden sm:inline">{String(hero.genre).split(',').slice(0, 2).join(', ')}</span>}
                </div>
                {hero.overview && (
                  <p className="text-sm sm:text-[15px] leading-relaxed line-clamp-3 mb-6" style={{ color: '#e5e5e5', maxWidth: '34rem' }}>
                    {hero.overview}
                  </p>
                )}
                <div className="flex items-center gap-3">
                  <Link href={movieUrl(hero)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[15px] font-semibold transition-colors"
                    style={{ background: '#fff', color: '#000' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.75)'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                    <Play size={18} fill="#000" /> Play
                  </Link>
                  <button type="button" onClick={() => document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' })}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[15px] font-semibold text-white transition-colors"
                    style={{ background: 'rgba(255,255,255,0.16)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.24)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.16)'}>
                    <Info size={18} /> Browse all
                  </button>
                </div>
              </div>

              <Link href={movieUrl(hero)} className="hidden md:block flex-shrink-0">
                <img src={hero.poster_url} alt={hero.title}
                  className="rounded-2xl object-cover"
                  style={{ width: 240, aspectRatio: '2/3', boxShadow: '0 20px 60px rgba(0,0,0,0.7)' }} />
              </Link>
            </div>
            {heroes.length > 1 && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                {heroes.map((h, i) => (
                  <button key={h.id} type="button" aria-label={`Show ${h.title}`} onClick={() => setHi(i)}
                    className="h-1.5 rounded-full transition-all"
                    style={{ width: i === hi % heroes.length ? 22 : 6, background: i === hi % heroes.length ? '#fff' : 'rgba(255,255,255,0.35)' }} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="relative px-4 pt-32 pb-12 text-center">
            <p className="font-brand text-5xl sm:text-7xl text-white">FLIX<span style={{ color: '#e50914' }}>BASE</span></p>
            <p className="text-sm mt-3" style={{ color: '#a3a3a3' }}>Movies, series and anime in one place.</p>
          </section>
        )}

        {/* ══ SEARCH + FILTERS ══ */}
        <section className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 mt-8 mb-6">
          <div className="max-w-xl mb-4">
            <SearchBar value={query} onChange={setQuery} onClear={() => setQuery('')} />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {types.map(t => (
              <button key={t} onClick={() => setFilter(t)}
                className="px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors"
                style={filter === t
                  ? { background: '#fff', color: '#000' }
                  : { background: 'transparent', border: '1px solid rgba(255,255,255,0.35)', color: '#e5e5e5' }}>
                {t}
              </button>
            ))}
            <Link href="/live" className="ml-auto inline-flex items-center gap-2 text-[13px] font-medium" style={{ color: '#e5e5e5' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: '#e50914' }} /> Live sports
            </Link>
          </div>
        </section>

       {/* Notice Board */}
<NoticeBoard /> 
       
        {/* ══ ALL TITLES ══ */}
        <section id="explore" className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 pb-24">
          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <Download size={13} style={{ color: '#e50914' }} />
            <span className="section-tag">{filter === 'All' ? 'All Titles' : filter}</span>
            <div className="flex-1 divider-soft" />
          </div>

          {/* Loading skeletons */}
          {loading && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6">
              {[...Array(10)].map((_, i) => (
                <div key={i}>
                  <div className="shimmer aspect-[2/3] rounded-md mb-2" />
                  <div className="shimmer h-2.5 rounded w-3/4 mb-1.5" />
                  <div className="shimmer h-2 rounded w-1/2" />
                </div>
              ))}
            </div>
          )}

          {/* No results */}
          <AnimatePresence>
            {!loading && noResult && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-center py-16">
                <div className="text-4xl mb-4">🎬</div>
                <h3 className="font-cinzel text-base mb-2" style={{ fontFamily: 'Outfit, sans-serif', color: '#e50914' }}>Not in the library</h3>
                <p className="text-sm mb-1" style={{ color: '#808080' }}>
                  &ldquo;<span style={{ color: '#d2d2d2' }}>{query}</span>&rdquo; isn&apos;t added yet.
                </p>
                <p className="text-xs mb-6" style={{ color: '#595959' }}>Try a different title or check the spelling.</p>
                <AddTitlePrompt onOpen={() => setAddOpen(true)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Movie Grid */}
          {!loading && !noResult && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-6 mb-10">
                {paginated.map((m, i) => <MovieCard key={m.id} movie={m} index={i} />)}
              </div>

              {query.trim().length >= 2 && <AddTitlePrompt compact onOpen={() => setAddOpen(true)} />}

              {/* ══ PAGINATION ══ */}
              {totalPages > 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-center gap-2 flex-wrap"
                >
                  {/* Prev */}
                  <motion.button
                    onClick={() => changePage(page - 1)}
                    disabled={page === 1}
                    whileHover={page !== 1 ? { scale: 1.05 } : {}}
                    whileTap={page !== 1 ? { scale: 0.95 } : {}}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium transition-all"
                    style={page === 1
                      ? { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', color: '#404040', cursor: 'not-allowed' }
                      : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#d2d2d2', cursor: 'pointer' }
                    }
                  >
                    <ChevronLeft size={14} /> Prev
                  </motion.button>

                  {/* Page numbers */}
                  {getPageNumbers().map((p, i) => (
                    <motion.button
                      key={i}
                      onClick={() => p !== '...' && changePage(p)}
                      whileHover={p !== '...' ? { scale: 1.08 } : {}}
                      whileTap={p !== '...' ? { scale: 0.93 } : {}}
                      className="w-9 h-9 rounded-xl text-xs font-medium transition-all flex items-center justify-center"
                      style={p === page
                        ? { background: 'rgba(229,9,20,0.2)', border: '1px solid rgba(229,9,20,0.45)', color: '#ff4d55',
                            boxShadow: '0 0 16px rgba(229,9,20,0.15)', cursor: 'default' }
                        : p === '...'
                          ? { background: 'transparent', border: 'none', color: '#595959', cursor: 'default' }
                          : { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', color: '#a3a3a3', cursor: 'pointer' }
                      }
                    >
                      {p}
                    </motion.button>
                  ))}

                  {/* Next */}
                  <motion.button
                    onClick={() => changePage(page + 1)}
                    disabled={page === totalPages}
                    whileHover={page !== totalPages ? { scale: 1.05 } : {}}
                    whileTap={page !== totalPages ? { scale: 0.95 } : {}}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium transition-all"
                    style={page === totalPages
                      ? { background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', color: '#404040', cursor: 'not-allowed' }
                      : { background: 'rgba(229,9,20,0.12)', border: '1px solid rgba(229,9,20,0.3)', color: '#e50914', cursor: 'pointer' }
                    }
                  >
                    Next <ChevronRight size={14} />
                  </motion.button>
                </motion.div>
              )}
            </>
          )}

          {/* Empty state */}
          {!loading && movies.length === 0 && (
            <div className="text-center py-16">
              <p className="text-sm" style={{ color: '#808080' }}>No movies available yet. Check back soon.</p>
            </div>
          )}
        </section>
      </div>

      <AddTitleModal
        open={addOpen}
        initialQuery={query}
        onClose={(changed) => {
          setAddOpen(false);
          if (changed) getMovies().then(setMovies).catch(() => {});
        }}
      />
    </>
  );
}

export async function getStaticProps() {
  try {
    const movies = await getMovies();
    return { props: { movies }, revalidate: 60 };
  } catch {
    return { props: { movies: [] }, revalidate: 60 };
  }
}
