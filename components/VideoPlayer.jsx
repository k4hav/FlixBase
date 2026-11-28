import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, RotateCw, Maximize2, Settings, Server, SkipForward, Loader2,
  AlertTriangle, Moon, ChevronLeft, ChevronRight, Zap,
} from 'lucide-react';
import { getServers, buildEmbedUrl, templateSupports, LANGUAGES } from '../lib/embed';

// iframe sandbox: blocks pop-ups and top-level redirects.
// If your provider refuses to play inside a sandbox, set NEXT_PUBLIC_EMBED_SANDBOX=false.
const USE_SANDBOX = process.env.NEXT_PUBLIC_EMBED_SANDBOX !== 'false';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';

const PROBE_MS = 7000; // max time to check that a server is reachable (catches DNS blocks / outages)
const LOAD_MS = parseInt(process.env.NEXT_PUBLIC_EMBED_LOAD_TIMEOUT, 10) || 15000; // max time for the iframe to finish loading

const PREFS_KEY = 'flixbase:player:prefs';
const progressKey = (id) => `flixbase:progress:${id}`;

const readPrefs = () => {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}; } catch { return {}; }
};
const writePrefs = (patch) => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), ...patch })); } catch {}
};

const clamp = (n) => {
  const v = parseInt(n, 10);
  return Number.isFinite(v) ? Math.min(Math.max(v, 1), 999) : 1;
};

// Checks that the server can be reached using a no-cors HEAD request. Any response counts as reachable;
// a network error, DNS block or timeout counts as down. (A "busy" message rendered inside the
// provider's page cannot be detected this way.)
async function probe(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), PROBE_MS);
  try {
    await fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

const GOLD = '#c9a84c';
const ctl = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.09)',
  color: '#b8b4a8',
};

function Toggle({ on, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex items-center justify-between gap-4 w-full text-left">
      <span>
        <span className="block text-xs" style={{ color: '#b8b4a8' }}>{label}</span>
        {hint && <span className="block text-[10px] mt-0.5" style={{ color: '#5a5a4a' }}>{hint}</span>}
      </span>
      <span className="relative flex-shrink-0 rounded-full transition-colors"
        style={{ width: 36, height: 20, background: on ? 'rgba(201,168,76,0.55)' : 'rgba(255,255,255,0.1)' }}>
        <span className="absolute rounded-full transition-all"
          style={{ top: 2, width: 16, height: 16, left: on ? 18 : 2, background: on ? '#f5e4a8' : '#8a8778' }} />
      </span>
    </button>
  );
}

export default function VideoPlayer({ movieId, title, posterUrl, imdbId, tmdbId, isSeries = false }) {
  // only servers that can build a URL from the ids this title has (IMDb and/or TMDB)
  const servers = useMemo(() => getServers(isSeries, { imdbId, tmdbId }), [isSeries, imdbId, tmdbId]);
  const hasLang = useMemo(() => templateSupports(servers, 'lang'), [servers]);
  const hasAutoplay = useMemo(() => templateSupports(servers, 'autoplay'), [servers]);

  const [phase, setPhase] = useState('idle'); // idle | connecting | playing | failed
  const [active, setActive] = useState(0);   // servers[] ka index
  const [frameSrc, setFrameSrc] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState({});  // index -> 'ok' | 'bad'
  const [notice, setNotice] = useState('');

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);

  const [lang, setLang] = useState('hi');
  const [autoplay, setAutoplay] = useState(true);
  const [autoSwitch, setAutoSwitch] = useState(true);
  const [cinema, setCinema] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);

  const runRef = useRef(0);
  const timerRef = useRef(null);
  const frameRef = useRef(null);
  const phaseRef = useRef('idle');
  const activeRef = useRef(0);
  const optsRef = useRef({});

  phaseRef.current = phase;
  activeRef.current = active;
  optsRef.current = { imdbId, tmdbId, season, episode, lang, autoplay, autoSwitch, servers };

  // ── saved preferences + last watched episode ──
  useEffect(() => {
    const p = readPrefs();
    if (typeof p.lang === 'string') setLang(p.lang);
    if (typeof p.autoplay === 'boolean') setAutoplay(p.autoplay);
    if (typeof p.autoSwitch === 'boolean') setAutoSwitch(p.autoSwitch);
    const saved = servers.findIndex((s) => s.n === p.serverN);
    if (saved >= 0) setActive(saved);
    if (isSeries) {
      try {
        const saved = JSON.parse(localStorage.getItem(progressKey(movieId)) || 'null');
        if (saved) { setSeason(clamp(saved.season)); setEpisode(clamp(saved.episode)); }
      } catch {}
    }
    setPrefsReady(true);
  }, [movieId, isSeries, servers]);

  useEffect(() => {
    if (prefsReady) writePrefs({ lang, autoplay, autoSwitch });
  }, [prefsReady, lang, autoplay, autoSwitch]);

  useEffect(() => {
    if (!isSeries || !prefsReady) return;
    try { localStorage.setItem(progressKey(movieId), JSON.stringify({ season, episode })); } catch {}
  }, [movieId, isSeries, prefsReady, season, episode]);

  // ── connect: probe → iframe load → on failure, move to the next server ──
  const connect = useCallback(async function connect(idx, tried = {}, force = false) {
    const o = optsRef.current;
    const run = ++runRef.current;
    clearTimeout(timerRef.current);
    setActive(idx);
    setPhase('connecting');
    setFrameSrc(null);

    const fail = () => {
      if (run !== runRef.current) return;
      clearTimeout(timerRef.current);
      const t = { ...tried, [idx]: true };
      setStatus((s) => ({ ...s, [idx]: 'bad' }));
      const list = optsRef.current.servers;
      let next = -1;
      if (optsRef.current.autoSwitch) {
        for (let k = 1; k < list.length; k++) {
          const j = (idx + k) % list.length;
          if (!t[j]) { next = j; break; }
        }
      }
      if (next >= 0) {
        setNotice(`${list[idx].name} is not responding. Switching to ${list[next].name}…`);
        connect(next, t, false);
      } else {
        setFrameSrc(null);
        setPhase('failed');
      }
    };

    const server = o.servers[idx];
    const url = server ? buildEmbedUrl(server.template, o) : null;
    if (!url) return fail();

    // a manual pick skips the probe (so ad blockers can't cause a false "down"); automatic switching uses it
    if (!force) {
      const ok = await probe(url);
      if (run !== runRef.current) return;
      if (!ok) return fail();
    }

    setFrameSrc(url);
    setReloadKey((k) => k + 1);
    timerRef.current = setTimeout(fail, LOAD_MS);
  }, []);

  const handleLoad = () => {
    if (phaseRef.current !== 'connecting') return;
    clearTimeout(timerRef.current);
    setPhase('playing');
    setStatus((s) => ({ ...s, [activeRef.current]: 'ok' }));
    writePrefs({ serverN: optsRef.current.servers[activeRef.current]?.n });
  };

  const start = () => { setNotice(''); connect(active, {}, false); };
  const pick = (i) => { setNotice(''); connect(i, {}, true); };
  const nextServer = () => pick((active + 1) % servers.length);
  const reload = () => { setNotice(''); connect(active, {}, true); };
  const retryAll = () => { setStatus({}); setNotice(''); connect(0, {}, false); };

  const changeEp = (s, e) => { setSeason(clamp(s)); setEpisode(clamp(e)); };

  // episode changed: reconnect with the new episode (and reset old "bad" statuses)
  useEffect(() => {
    if (phaseRef.current === 'idle') return;
    setStatus({});
    connect(activeRef.current, {}, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [season, episode]);

  // language changed and the current server supports {lang}: reload
  useEffect(() => {
    if (phaseRef.current === 'idle') return;
    const s = optsRef.current.servers[activeRef.current];
    if (s && s.template.includes('{lang}')) connect(activeRef.current, {}, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => () => { clearTimeout(timerRef.current); runRef.current++; }, []);

  // notice 7 sec baad hat jaye
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(t);
  }, [notice]);

  // cinema mode: Esc se band
  useEffect(() => {
    if (!cinema) return;
    const onKey = (e) => { if (e.key === 'Escape') setCinema(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cinema]);

  const fullscreen = () => {
    const el = frameRef.current;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
  };

  if (!servers.length) return null;

  const started = phase !== 'idle';
  const dot = (i) => (status[i] === 'ok' ? '#4ade80' : status[i] === 'bad' ? '#f87171' : '#6a6a5a');

  return (
    <div className="relative"
      style={cinema ? { zIndex: 30, boxShadow: '0 0 0 100vmax rgba(0,0,0,0.9)' } : undefined}>

      {/* ── Series: season / episode ── */}
      {isSeries && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-4">
          {[
            ['Season', season, (v) => changeEp(v, episode)],
            ['Episode', episode, (v) => changeEp(season, v)],
          ].map(([label, value, onChange]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider" style={{ color: '#6a6a5a' }}>{label}</span>
              <button type="button" aria-label={`Previous ${label}`} onClick={() => onChange(value - 1)}
                disabled={value <= 1} className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-40" style={ctl}>
                <ChevronLeft size={14} />
              </button>
              <input type="number" min={1} max={999} value={value} aria-label={label}
                onChange={(e) => onChange(e.target.value)}
                className="input-dark w-14 px-2 py-1.5 rounded-lg text-sm text-center" />
              <button type="button" aria-label={`Next ${label}`} onClick={() => onChange(value + 1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center" style={ctl}>
                <ChevronRight size={14} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => changeEp(season, episode + 1)}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg"
            style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.25)', color: '#e8c87a' }}>
            <SkipForward size={12} /> Next Episode
          </button>
        </div>
      )}

      {/* ── Player frame ── */}
      <div className="rounded-2xl p-[1.5px]"
        style={{
          background: 'linear-gradient(135deg, rgba(201,168,76,0.55), rgba(255,255,255,0.06) 45%, rgba(201,168,76,0.28))',
          boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
        }}>
        <div ref={frameRef} data-phase={phase} className="relative w-full overflow-hidden"
          style={{ aspectRatio: '16 / 9', borderRadius: '14.5px', background: '#05050c' }}>

          {frameSrc && (
            <iframe
              key={`${frameSrc}-${reloadKey}`}
              src={frameSrc}
              title={`${title} player`}
              className="absolute inset-0 w-full h-full"
              style={{ border: 0 }}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              referrerPolicy="origin"
              {...(USE_SANDBOX ? { sandbox: SANDBOX } : {})}
              onLoad={handleLoad}
            />
          )}

          <AnimatePresence>
            {phase === 'idle' && (
              <motion.button key="idle" type="button" onClick={start} aria-label={`Play ${title}`}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-4 cursor-pointer">
                {posterUrl && (
                  <div className="absolute inset-0"
                    style={{ backgroundImage: `url(${posterUrl})`, backgroundSize: 'cover', backgroundPosition: 'center',
                      filter: 'blur(22px) brightness(0.32) saturate(1.2)', transform: 'scale(1.12)' }} />
                )}
                <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 30%, rgba(5,5,12,0.75))' }} />
                <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}
                  className="relative z-10 w-20 h-20 rounded-full flex items-center justify-center"
                  style={{ background: 'rgba(201,168,76,0.16)', border: '1.5px solid rgba(201,168,76,0.65)', boxShadow: '0 0 44px rgba(201,168,76,0.3)' }}>
                  <Play size={30} fill="#e8c87a" style={{ color: '#e8c87a', marginLeft: 3 }} />
                </motion.div>
                <div className="relative z-10 text-center px-4">
                  <div className="text-sm font-medium" style={{ color: '#e8e4d8' }}>
                    {isSeries ? `Play S${season} · E${episode}` : 'Watch Now'}
                  </div>
                  <div className="text-[11px] mt-1" style={{ color: '#8a8778' }}>
                    {servers[active]?.name} · {autoSwitch ? 'auto-switch ON' : 'auto-switch OFF'}
                  </div>
                </div>
              </motion.button>
            )}

            {phase === 'connecting' && (
              <motion.div key="connecting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none"
                style={{ background: 'rgba(5,5,12,0.88)' }}>
                <Loader2 size={30} className="animate-spin" style={{ color: GOLD }} />
                <div className="text-xs" style={{ color: '#b8b4a8' }}>
                  Connecting to {servers[active]?.name}…
                </div>
              </motion.div>
            )}

            {phase === 'failed' && (
              <motion.div key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center"
                style={{ background: '#07070f' }}>
                <AlertTriangle size={34} style={{ color: '#f87171' }} />
                <div className="text-sm font-medium" style={{ color: '#e8e4d8' }}>No server is responding right now</div>
                <div className="text-[11px] max-w-sm" style={{ color: '#8a8778' }}>
                  Try again in a moment, or pick a server yourself below. Switching your DNS or using a VPN sometimes helps.
                </div>
                <button type="button" onClick={retryAll}
                  className="mt-1 inline-flex items-center gap-1.5 text-xs px-4 py-2 rounded-lg"
                  style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.35)', color: '#e8c87a' }}>
                  <RotateCw size={12} /> Try again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Auto-switch notice ── */}
      <AnimatePresence>
        {notice && (
          <motion.div key="notice" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            role="status"
            className="mt-3 flex items-center gap-2 text-xs px-3 py-2 rounded-lg"
            style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)', color: '#e8c87a' }}>
            <Zap size={12} /> {notice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Servers + settings ── */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider mr-1" style={{ color: '#6a6a5a' }}>
          <Server size={11} /> Servers
        </span>
        {servers.map((s, i) => {
          const on = i === active && started;
          return (
            <button key={s.n} type="button" onClick={() => pick(i)} aria-pressed={on}
              className="inline-flex items-center gap-2 text-xs px-3.5 py-2 rounded-xl transition-colors"
              style={{
                background: on ? 'rgba(201,168,76,0.16)' : 'rgba(255,255,255,0.04)',
                border: `1px solid ${on ? 'rgba(201,168,76,0.55)' : 'rgba(255,255,255,0.09)'}`,
                color: on ? '#f5e4a8' : '#b8b4a8',
              }}>
              <span className="rounded-full" style={{ width: 7, height: 7, background: dot(i), boxShadow: status[i] === 'ok' ? '0 0 8px #4ade80' : 'none' }} />
              {s.name}
            </button>
          );
        })}
        <button type="button" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings}
          className="ml-auto inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl" style={ctl}>
          <Settings size={12} /> Settings
        </button>
      </div>

      {/* ── Toolbar ── */}
      {started && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={ctl}>
            <RotateCw size={12} /> Reload
          </button>
          {servers.length > 1 && (
            <button type="button" onClick={nextServer} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={ctl}>
              <SkipForward size={12} /> Next server
            </button>
          )}
          <button type="button" onClick={fullscreen} className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg" style={ctl}>
            <Maximize2 size={12} /> Fullscreen
          </button>
          <button type="button" onClick={() => setCinema((v) => !v)} aria-pressed={cinema}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
            style={cinema ? { background: 'rgba(201,168,76,0.14)', border: '1px solid rgba(201,168,76,0.4)', color: '#e8c87a' } : ctl}>
            <Moon size={12} /> Cinema{cinema ? ' (Esc)' : ''}
          </button>
          <span className="text-[10px] ml-auto hidden sm:inline" style={{ color: '#4a4a3a' }}>
            If the video doesn't play, try the next server
          </span>
        </div>
      )}

      {/* ── Settings panel ── */}
      <AnimatePresence initial={false}>
        {showSettings && (
          <motion.div key="settings" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 rounded-2xl p-4 space-y-4"
              style={{ background: 'rgba(14,14,22,0.85)', border: '1px solid rgba(255,255,255,0.08)' }}>

              {hasLang ? (
                <div className="flex items-center justify-between gap-4">
                  <span>
                    <span className="block text-xs" style={{ color: '#b8b4a8' }}>Language</span>
                    <span className="block text-[10px] mt-0.5" style={{ color: '#5a5a4a' }}>Only servers whose URL contains {'{lang}'} use this</span>
                  </span>
                  <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language"
                    className="input-dark px-3 py-1.5 rounded-lg text-xs cursor-pointer">
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code} style={{ background: '#0f0f16' }}>{l.label}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="text-[10px]" style={{ color: '#5a5a4a' }}>
                  Language: none of the servers has {'{lang}'} in its URL, so change the language inside the player itself.
                </p>
              )}

              {hasAutoplay && (
                <Toggle on={autoplay} onChange={setAutoplay} label="Autoplay" hint="Applies the next time the player loads" />
              )}

              <Toggle on={autoSwitch} onChange={setAutoSwitch} label="Auto-switch server"
                hint="If a server stops responding, automatically move to the next one" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
