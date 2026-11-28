import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Play, ChevronLeft, ChevronRight, RotateCw, Maximize2 } from 'lucide-react';
import { getEmbedUrl } from '../lib/embed';

// iframe sandbox: popups / top-navigation redirects block karta hai.
// Agar tumhara provider sandbox me play nahi karta to .env.local me
// NEXT_PUBLIC_EMBED_SANDBOX=false kar do.
const USE_SANDBOX = process.env.NEXT_PUBLIC_EMBED_SANDBOX !== 'false';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';

const storageKey = (id) => `flixbase:progress:${id}`;

const clamp = (n) => {
  const v = parseInt(n, 10);
  return Number.isFinite(v) ? Math.min(Math.max(v, 1), 999) : 1;
};

export default function VideoPlayer({ movieId, title, posterUrl, imdbId, isSeries = false }) {
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Last dekha hua season/episode wapas load karo
  useEffect(() => {
    if (!isSeries) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(movieId)) || 'null');
      if (saved) {
        setSeason(clamp(saved.season));
        setEpisode(clamp(saved.episode));
      }
    } catch {}
  }, [movieId, isSeries]);

  useEffect(() => {
    if (!isSeries) return;
    try {
      localStorage.setItem(storageKey(movieId), JSON.stringify({ season, episode }));
    } catch {}
  }, [movieId, isSeries, season, episode]);

  const src = useMemo(
    () => getEmbedUrl({ imdbId, isSeries, season, episode }),
    [imdbId, isSeries, season, episode]
  );

  if (!src) return null;

  const start = () => { setLoaded(false); setPlaying(true); };
  const changeEp = (s, e) => { setSeason(clamp(s)); setEpisode(clamp(e)); setLoaded(false); };

  const fullscreen = () => {
    const el = document.getElementById(`player-${movieId}`);
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  const stepBtn = 'w-8 h-8 rounded-lg flex items-center justify-center transition-colors';
  const stepStyle = { background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.09)', color:'#b8b4a8' };

  return (
    <div>
      {/* Series controls */}
      {isSeries && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-3">
          {[
            ['Season', season, (v) => changeEp(v, episode)],
            ['Episode', episode, (v) => changeEp(season, v)],
          ].map(([label, value, onChange]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider" style={{ color:'#6a6a5a' }}>{label}</span>
              <button type="button" aria-label={`Previous ${label}`} className={stepBtn} style={stepStyle}
                onClick={() => onChange(value - 1)} disabled={value <= 1}>
                <ChevronLeft size={14} />
              </button>
              <input
                type="number" min={1} max={999} value={value}
                onChange={(e) => onChange(e.target.value)}
                className="input-dark w-14 px-2 py-1.5 rounded-lg text-sm text-center"
                aria-label={label}
              />
              <button type="button" aria-label={`Next ${label}`} className={stepBtn} style={stepStyle}
                onClick={() => onChange(value + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => changeEp(season, episode + 1)}
            className="text-xs px-3 py-1.5 rounded-lg"
            style={{ background:'rgba(201,168,76,0.1)', border:'1px solid rgba(201,168,76,0.25)', color:'#e8c87a' }}>
            Next Episode →
          </button>
        </div>
      )}

      {/* Player frame */}
      <div id={`player-${movieId}`}
        className="relative w-full overflow-hidden rounded-2xl"
        style={{ aspectRatio:'16 / 9', background:'#05050c', border:'1px solid rgba(201,168,76,0.18)', boxShadow:'0 20px 60px rgba(0,0,0,0.6)' }}>

        {!playing ? (
          <button type="button" onClick={start} aria-label={`Play ${title}`}
            className="absolute inset-0 w-full h-full flex items-center justify-center group cursor-pointer">
            {posterUrl && (
              <div className="absolute inset-0"
                style={{ backgroundImage:`url(${posterUrl})`, backgroundSize:'cover', backgroundPosition:'center',
                  filter:'blur(18px) brightness(0.35)', transform:'scale(1.1)' }} />
            )}
            <motion.div whileHover={{ scale:1.08 }} whileTap={{ scale:0.95 }}
              className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background:'rgba(201,168,76,0.15)', border:'1.5px solid rgba(201,168,76,0.6)', boxShadow:'0 0 40px rgba(201,168,76,0.25)' }}>
              <Play size={30} fill="#e8c87a" style={{ color:'#e8c87a', marginLeft:3 }} />
            </motion.div>
            <span className="absolute bottom-4 left-0 right-0 text-center text-xs z-10" style={{ color:'#b8b4a8' }}>
              {isSeries ? `Play S${season} · E${episode}` : 'Click to play'}
            </span>
          </button>
        ) : (
          <>
            {!loaded && (
              <div className="absolute inset-0 flex items-center justify-center text-xs" style={{ color:'#6a6a5a' }}>
                <motion.span animate={{ opacity:[0.3,1,0.3] }} transition={{ repeat:Infinity, duration:1.4 }}>
                  Loading player…
                </motion.span>
              </div>
            )}
            <iframe
              key={`${src}-${reloadKey}`}
              src={src}
              title={`${title} player`}
              className="absolute inset-0 w-full h-full"
              style={{ border:0 }}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              referrerPolicy="origin"
              {...(USE_SANDBOX ? { sandbox: SANDBOX } : {})}
              onLoad={() => setLoaded(true)}
            />
          </>
        )}
      </div>

      {/* Toolbar */}
      {playing && (
        <div className="flex items-center gap-2 mt-3">
          <button type="button" onClick={() => { setLoaded(false); setReloadKey((k) => k + 1); }}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={stepStyle}>
            <RotateCw size={12} /> Reload
          </button>
          <button type="button" onClick={fullscreen}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={stepStyle}>
            <Maximize2 size={12} /> Fullscreen
          </button>
          <span className="text-[10px] ml-auto" style={{ color:'#4a4a3a' }}>
            Player kaam na kare to Reload dabao
          </span>
        </div>
      )}
    </div>
  );
}
