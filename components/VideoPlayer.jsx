import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, RotateCw, Maximize2, Minimize2, Settings, SkipForward, SkipBack, AlertTriangle,
  Moon, ChevronDown, ChevronLeft, ChevronRight, Activity, Keyboard, Clapperboard, Tv,
  Layers, Zap,
} from 'lucide-react';
import { getServers, buildEmbedUrl, templateSupports, isValidImdbId, isValidTmdbId, LANGUAGES } from '../lib/embed';

// iframe sandbox: blocks pop-ups and top-level redirects.
// If your provider refuses to play inside a sandbox, set NEXT_PUBLIC_EMBED_SANDBOX=false.
const USE_SANDBOX = process.env.NEXT_PUBLIC_EMBED_SANDBOX !== 'false';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';

const PROBE_MS = 7000; // max time to check that a server is reachable (catches DNS blocks / outages)
const LOAD_MS = parseInt(process.env.NEXT_PUBLIC_EMBED_LOAD_TIMEOUT, 10) || 15000; // max time for the iframe to finish loading

const PREFS_KEY = 'flixbase:player:prefs';
const progressKey = (id) => `flixbase:progress:${id}`;
const watchedKey = (id) => `flixbase:watched:${id}`;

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

// Checks that the server can be reached with a no-cors HEAD request and returns the round trip in ms,
// or null when it is down (network error, DNS block, timeout). A "busy" message rendered inside the
// provider's page cannot be detected this way.
async function probe(url) {
  const ctrl = new AbortController();
  const t0 = performance.now();
  const timer = setTimeout(() => ctrl.abort(), PROBE_MS);
  try {
    await fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ctrl.signal });
    return Math.max(1, Math.round(performance.now() - t0));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const CSS = `
.vp-root { position: relative; color: #b8b4a8; }
.vp-root button { font: inherit; }
.vp-root button:focus-visible, .vp-root input:focus-visible, .vp-root select:focus-visible { outline: 2px solid #e8c87a; outline-offset: 2px; }

@keyframes vp-spin   { from { transform: translate(-50%,-50%) rotate(0deg); } to { transform: translate(-50%,-50%) rotate(360deg); } }
@keyframes vp-turn   { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes vp-wipe   { from { stroke-dashoffset: 157.08; } to { stroke-dashoffset: 0; } }
@keyframes vp-ping   { 0% { transform: scale(.85); opacity: .5; } 100% { transform: scale(2); opacity: 0; } }
@keyframes vp-ken    { from { transform: scale(1.12) translate3d(0,0,0); } to { transform: scale(1.3) translate3d(-2.5%,-2%,0); } }
@keyframes vp-breathe{ 0%,100% { opacity: .26; } 50% { opacity: .44; } }
@keyframes vp-aurora { from { background-position: 0% 0%; } to { background-position: 100% 100%; } }
@keyframes vp-line   { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
@keyframes vp-pulse-g{ 0%,100% { box-shadow: 0 0 0 0 rgba(74,222,128,.5); } 70% { box-shadow: 0 0 0 6px rgba(74,222,128,0); } }
@keyframes vp-pulse-y{ 0%,100% { box-shadow: 0 0 0 0 rgba(251,191,36,.55); } 70% { box-shadow: 0 0 0 6px rgba(251,191,36,0); } }
@keyframes vp-flicker{ 0%,100% { opacity: 1; } 47% { opacity: 1; } 50% { opacity: .82; } 53% { opacity: 1; } }

/* ── header ── */
.vp-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.vp-title { display: flex; align-items: center; gap: 10px; min-width: 0; }
.vp-kind { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 11px; color: #c9a84c; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(201,168,76,.3); background: rgba(201,168,76,.07); }
.vp-name { font-size: 14px; font-weight: 500; color: #e8e4d8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.vp-se { font-size: 12px; color: #8a8778; flex-shrink: 0; }
.vp-pill { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; padding: 5px 12px; border-radius: 999px; color: #b8b4a8; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.09); }
.vp-led { width: 7px; height: 7px; border-radius: 50%; background: #5a5a4a; flex-shrink: 0; }
.vp-led[data-s="ok"]   { background: #4ade80; animation: vp-pulse-g 2.2s infinite; }
.vp-led[data-s="up"]   { background: #4ade80; }
.vp-led[data-s="wait"] { background: #fbbf24; animation: vp-pulse-y 1.2s infinite; }
.vp-led[data-s="bad"]  { background: #f87171; }

/* ── episodes ── */
.vp-eps { margin-bottom: 16px; padding: 12px; border-radius: 16px; background: rgba(14,14,22,.7); border: 1px solid rgba(255,255,255,.07); }
.vp-eps-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
.vp-field { display: inline-flex; align-items: center; gap: 8px; }
.vp-field > span { font-size: 12px; color: #8a8778; }
.vp-spacer { flex: 1 1 0; }
.vp-num { width: 56px; text-align: center; padding: 7px 6px; border-radius: 10px; font-size: 13px; }
.vp-eps-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 6px; margin-top: 12px; max-height: 172px; overflow-y: auto; padding: 2px; }
.vp-ep { position: relative; height: 38px; border-radius: 10px; font-size: 13px; font-variant-numeric: tabular-nums; cursor: pointer; color: #b8b4a8; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08); transition: background .15s, border-color .15s, color .15s; }
.vp-ep:hover { background: rgba(255,255,255,.09); color: #e8e4d8; }
.vp-ep[aria-current="true"] { color: #1a1408; font-weight: 600; background: linear-gradient(180deg, #f5e4a8, #c9a84c); border-color: #e8c87a; }
.vp-seen { position: absolute; top: 5px; right: 5px; width: 5px; height: 5px; border-radius: 50%; background: #4ade80; }

/* ── stage ── */
.vp-stage { position: relative; }
.vp-glow { position: absolute; inset: -6% -3%; z-index: 0; pointer-events: none; border-radius: 44px; background-size: cover; background-position: center; filter: blur(64px) saturate(1.9); opacity: .34; animation: vp-breathe 7s ease-in-out infinite; }
.vp-glow[data-playing="true"] { opacity: .2; animation: none; }
.vp-border { position: relative; z-index: 1; padding: 1.5px; border-radius: 20px; overflow: hidden; isolation: isolate; background: rgba(201,168,76,.22); box-shadow: 0 30px 80px rgba(0,0,0,.7); }
.vp-border::before { content: ''; position: absolute; left: 50%; top: 50%; width: max(220%, 1400px); aspect-ratio: 1; z-index: -1; transform: translate(-50%,-50%); background: conic-gradient(from 0deg, transparent 0 62%, rgba(232,200,122,.95) 78%, transparent 92%); animation: vp-spin 7s linear infinite; }
.vp-border[data-playing="true"]::before { animation: none; opacity: 0; }
.vp-frame { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 18.5px; overflow: hidden; background: #05050c; }

/* ── idle ── */
.vp-idle { position: absolute; inset: 0; width: 100%; height: 100%; display: block; padding: 0; border: 0; cursor: pointer; background: none; color: inherit; text-align: center; }
.vp-bg { position: absolute; inset: -6%; background-size: cover; background-position: center; filter: blur(18px) brightness(.4) saturate(1.25); animation: vp-ken 26s ease-in-out infinite alternate; }
.vp-aurora { position: absolute; inset: 0; background-color: #07070f; background-size: 140% 140%; background-image: radial-gradient(60% 80% at 20% 20%, rgba(201,168,76,.28), transparent 60%), radial-gradient(50% 70% at 85% 80%, rgba(120,80,255,.2), transparent 60%); animation: vp-aurora 14s ease-in-out infinite alternate; }
.vp-vignette { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 22%, rgba(5,5,12,.85) 100%); }
.vp-grain { position: absolute; inset: 0; opacity: .1; mix-blend-mode: overlay; background-image: ${GRAIN}; }
.vp-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 0 16px; }
.vp-play { position: relative; width: 84px; height: 84px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 6px; background: radial-gradient(circle at 35% 30%, rgba(245,228,168,.34), rgba(201,168,76,.12)); border: 1.5px solid rgba(232,200,122,.75); box-shadow: 0 0 48px rgba(201,168,76,.34), inset 0 0 20px rgba(245,228,168,.16); transition: transform .25s ease; }
.vp-play::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 1.5px solid rgba(232,200,122,.5); animation: vp-ping 2.8s ease-out infinite; }
.vp-idle:hover .vp-play { transform: scale(1.08); }
.vp-cta-title { font-family: Cinzel, serif; font-size: clamp(16px, 2.6vw, 26px); letter-spacing: .06em; color: #f5e4a8; text-shadow: 0 2px 24px rgba(0,0,0,.8); max-width: 80%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vp-cta { font-size: 13px; color: #e8e4d8; }
.vp-sub { font-size: 12px; color: #8a8778; }
.vp-tag { position: absolute; top: 14px; display: inline-flex; align-items: center; gap: 6px; font-size: 11px; padding: 5px 10px; border-radius: 999px; color: #d9c58a; background: rgba(5,5,12,.55); border: 1px solid rgba(201,168,76,.25); backdrop-filter: blur(6px); }
.vp-tag-l { left: 14px; } .vp-tag-r { right: 14px; }
.vp-hint { position: absolute; bottom: 14px; left: 0; right: 0; text-align: center; font-size: 11px; color: #5a5a4a; }

/* ── connecting: film leader ── */
.vp-leader { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; background: radial-gradient(circle at center, #12110c 0%, #07070b 70%); animation: vp-flicker 3.2s infinite; }
.vp-ch-h, .vp-ch-v { position: absolute; background: rgba(232,200,122,.16); }
.vp-ch-h { left: 0; right: 0; top: 50%; height: 1px; } .vp-ch-v { top: 0; bottom: 0; left: 50%; width: 1px; }
.vp-dial { position: relative; height: 66%; aspect-ratio: 1; }
.vp-dial svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.vp-dial-ring { fill: none; stroke: rgba(232,200,122,.55); }
.vp-dial-wipe { fill: none; stroke: rgba(232,200,122,.13); stroke-width: 50; stroke-dasharray: 157.08; transform: rotate(-90deg); transform-origin: 50px 50px; }
.vp-sweep { position: absolute; inset: 0; }
.vp-sweep::after { content: ''; position: absolute; left: 50%; top: 0; width: 2px; height: 50%; margin-left: -1px; background: linear-gradient(to top, rgba(245,228,168,.95), rgba(245,228,168,0)); transform-origin: bottom center; }
.vp-dial-n { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: Cinzel, serif; font-weight: 600; font-size: clamp(54px, 13vw, 150px); color: #f5e4a8; text-shadow: 0 0 40px rgba(201,168,76,.5); }
.vp-leader-cap { position: absolute; top: 14px; left: 0; right: 0; text-align: center; font-size: 12px; color: #b8b4a8; }
.vp-log { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); width: min(92%, 380px); display: flex; flex-direction: column; gap: 3px; font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
.vp-log-l { animation: vp-line .3s ease-out both; color: #8a8778; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vp-log-l[data-k="ok"] { color: #86efac; } .vp-log-l[data-k="err"] { color: #fca5a5; }
.vp-skip { position: absolute; top: 10px; right: 12px; pointer-events: auto; }

/* ── failed ── */
.vp-fail { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 0 20px; text-align: center; background: #07070f; }

/* ── deck ── */
.vp-deck { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; padding: 10px; border-radius: 16px; background: rgba(14,14,22,.7); border: 1px solid rgba(255,255,255,.07); backdrop-filter: blur(8px); }
.vp-servers { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.vp-label { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #6a6a5a; margin: 0 4px; }
.vp-chip { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; padding: 8px 14px; border-radius: 12px; cursor: pointer; color: #b8b4a8; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.09); transition: background .2s, color .2s, border-color .2s; }
.vp-chip:hover { background: rgba(255,255,255,.08); color: #e8e4d8; }
.vp-chip[aria-pressed="true"] { color: #f5e4a8; background: linear-gradient(180deg, rgba(201,168,76,.22), rgba(201,168,76,.08)); border-color: rgba(201,168,76,.6); box-shadow: 0 0 22px rgba(201,168,76,.16); }
.vp-ms { font-size: 11px; color: #6a6a5a; font-variant-numeric: tabular-nums; }
.vp-tools { display: flex; flex-wrap: wrap; gap: 6px; }
.vp-btn { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; padding: 8px 11px; border-radius: 11px; cursor: pointer; color: #b8b4a8; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.09); transition: background .2s, color .2s, border-color .2s; }
.vp-btn:hover:not(:disabled) { background: rgba(255,255,255,.09); color: #e8e4d8; }
.vp-btn[aria-pressed="true"] { color: #f5e4a8; background: rgba(201,168,76,.14); border-color: rgba(201,168,76,.45); }
.vp-btn:disabled { opacity: .45; cursor: default; }
.vp-btn-gold { color: #e8c87a; background: rgba(201,168,76,.1); border-color: rgba(201,168,76,.3); }
.vp-bl { display: none; } @media (min-width: 700px) { .vp-bl { display: inline; } }

/* ── toast + panels ── */
.vp-toast { margin-top: 12px; display: flex; align-items: center; gap: 8px; font-size: 12px; padding: 9px 12px; border-radius: 12px; color: #e8c87a; background: rgba(201,168,76,.08); border: 1px solid rgba(201,168,76,.22); }
.vp-panel { margin-top: 12px; padding: 16px; border-radius: 16px; background: rgba(14,14,22,.85); border: 1px solid rgba(255,255,255,.08); }
.vp-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.vp-row + .vp-row { margin-top: 16px; }
.vp-row-t { font-size: 13px; color: #b8b4a8; } .vp-row-h { margin-top: 2px; font-size: 11px; color: #5a5a4a; }
.vp-keys { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px 20px; }
.vp-key { display: flex; align-items: center; gap: 10px; font-size: 12px; color: #b8b4a8; }
.vp-kbd { min-width: 26px; text-align: center; padding: 3px 7px; border-radius: 6px; font: 11px ui-monospace, Menlo, monospace; color: #e8c87a; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.14); border-bottom-width: 2px; }
.vp-diag { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.07); font: 11px/1.6 ui-monospace, Menlo, monospace; color: #8a8778; }

@media (max-width: 640px) {
  .vp-glow { filter: blur(34px) saturate(1.6); }
  .vp-play { width: 60px; height: 60px; }
  .vp-hint, .vp-tag-r { display: none; }
  .vp-dial { height: 56%; }
}
@media (prefers-reduced-motion: reduce) {
  .vp-root *, .vp-root *::before, .vp-root *::after { animation: none !important; transition: none !important; }
}
`;

function Toggle({ on, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="vp-row" style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
      <span>
        <span className="vp-row-t" style={{ display: 'block' }}>{label}</span>
        {hint && <span className="vp-row-h" style={{ display: 'block' }}>{hint}</span>}
      </span>
      <span style={{ position: 'relative', flexShrink: 0, width: 38, height: 22, borderRadius: 999, transition: 'background .2s', background: on ? 'rgba(201,168,76,.55)' : 'rgba(255,255,255,.1)' }}>
        <span style={{ position: 'absolute', top: 3, left: on ? 19 : 3, width: 16, height: 16, borderRadius: '50%', transition: 'left .2s, background .2s', background: on ? '#f5e4a8' : '#8a8778' }} />
      </span>
    </button>
  );
}

function ToolButton({ icon: Icon, label, onClick, pressed, disabled, gold }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      aria-pressed={pressed === undefined ? undefined : pressed}
      className={`vp-btn${gold ? ' vp-btn-gold' : ''}`}>
      <Icon size={14} />
      <span className="vp-bl">{label}</span>
    </button>
  );
}

export default function VideoPlayer(props) {
  // keyed by title so navigating to another movie page starts from a clean player
  return <Player key={String(props.movieId)} {...props} />;
}

function Player({ movieId, title, posterUrl, imdbId, tmdbId, isSeries = false }) {
  // only servers that can build a URL from the ids this title has (IMDb and/or TMDB)
  const servers = useMemo(() => getServers(isSeries, { imdbId, tmdbId }), [isSeries, imdbId, tmdbId]);
  const allServers = useMemo(() => getServers(isSeries), [isSeries]);
  const hasLang = useMemo(() => templateSupports(servers, 'lang'), [servers]);
  const hasAutoplay = useMemo(() => templateSupports(servers, 'autoplay'), [servers]);

  const [phase, setPhase] = useState('idle'); // idle | connecting | playing | failed
  const [active, setActive] = useState(0); // index into servers[]
  const [frameSrc, setFrameSrc] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [status, setStatus] = useState({}); // index -> { state: 'ok' | 'up' | 'bad', ms }
  const [log, setLog] = useState([]);
  const [notice, setNotice] = useState('');

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [epCount, setEpCount] = useState(24);
  const [epOpen, setEpOpen] = useState(true);
  const [watched, setWatched] = useState([]);
  const [resumed, setResumed] = useState(false);

  const [lang, setLang] = useState('hi');
  const [autoplay, setAutoplay] = useState(true);
  const [autoSwitch, setAutoSwitch] = useState(true);
  const [ambient, setAmbient] = useState(true);
  const [cinema, setCinema] = useState(false);
  const [panel, setPanel] = useState(null); // 'settings' | 'keys' | null
  const [testing, setTesting] = useState(false);
  const [isFs, setIsFs] = useState(false);
  const [debug, setDebug] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);

  const runRef = useRef(0);
  const timerRef = useRef(null);
  const frameRef = useRef(null);
  const phaseRef = useRef('idle');
  const activeRef = useRef(0);
  const optsRef = useRef({});
  const msRef = useRef({});
  const logId = useRef(0);
  const actionsRef = useRef({});

  phaseRef.current = phase;
  activeRef.current = active;
  optsRef.current = { imdbId, tmdbId, season, episode, lang, autoplay, autoSwitch, servers, isSeries };

  const addLog = useCallback((kind, text) => {
    setLog((l) => [...l.slice(-7), { id: logId.current++, kind, text }]);
  }, []);

  // ── saved preferences, last watched episode, debug flag ──
  useEffect(() => {
    const p = readPrefs();
    if (typeof p.lang === 'string') setLang(p.lang);
    if (typeof p.autoplay === 'boolean') setAutoplay(p.autoplay);
    if (typeof p.autoSwitch === 'boolean') setAutoSwitch(p.autoSwitch);
    if (typeof p.ambient === 'boolean') setAmbient(p.ambient);
    const saved = servers.findIndex((s) => s.n === p.serverN);
    if (saved >= 0) setActive(saved);
    if (isSeries) {
      try {
        const prog = JSON.parse(localStorage.getItem(progressKey(movieId)) || 'null');
        if (prog) { setSeason(clamp(prog.season)); setEpisode(clamp(prog.episode)); setResumed(true); }
      } catch {}
      try {
        const w = JSON.parse(localStorage.getItem(watchedKey(movieId)) || '[]');
        if (Array.isArray(w)) setWatched(w.filter((x) => typeof x === 'string').slice(0, 2000));
      } catch {}
    }
    try { setDebug(new URLSearchParams(window.location.search).get('playerdebug') === '1'); } catch {}
    // on phones keep the episode grid closed so the player stays above the fold
    try { if (window.matchMedia('(max-width: 640px)').matches) setEpOpen(false); } catch {}
    setPrefsReady(true);
  }, [movieId, isSeries, servers]);

  useEffect(() => {
    if (prefsReady) writePrefs({ lang, autoplay, autoSwitch, ambient });
  }, [prefsReady, lang, autoplay, autoSwitch, ambient]);

  useEffect(() => {
    if (!isSeries || !prefsReady) return;
    try { localStorage.setItem(progressKey(movieId), JSON.stringify({ season, episode })); } catch {}
  }, [movieId, isSeries, prefsReady, season, episode]);

  // ── connect: probe, then load the iframe, then on failure move to the next server ──
  const connect = useCallback(async function connect(idx, tried = {}, force = false) {
    const o = optsRef.current;
    const run = ++runRef.current;
    clearTimeout(timerRef.current);
    if (Object.keys(tried).length === 0) setLog([]);
    setActive(idx);
    setPhase('connecting');
    setFrameSrc(null);

    const name = o.servers[idx]?.name ?? `Server ${idx + 1}`;

    const fail = (reason) => {
      if (run !== runRef.current) return;
      clearTimeout(timerRef.current);
      const t = { ...tried, [idx]: true };
      setStatus((s) => ({ ...s, [idx]: { state: 'bad' } }));
      addLog('err', `${name} ${reason}`);
      const list = optsRef.current.servers;
      let next = -1;
      if (optsRef.current.autoSwitch) {
        for (let k = 1; k < list.length; k++) {
          const j = (idx + k) % list.length;
          if (!t[j]) { next = j; break; }
        }
      }
      if (next >= 0) {
        setNotice(`${name} is not responding. Switched to ${list[next].name}.`);
        connect(next, t, false);
      } else {
        setNotice('');
        setFrameSrc(null);
        setPhase('failed');
      }
    };

    const server = o.servers[idx];
    const url = server ? buildEmbedUrl(server.template, o) : null;
    if (!url) return fail('has no link for this title');

    // a manual pick skips the probe (so ad blockers can't cause a false "down"); automatic switching uses it
    if (!force) {
      addLog('info', `${name}: checking connection`);
      const ms = await probe(url);
      if (run !== runRef.current) return;
      if (ms == null) return fail('did not respond');
      msRef.current[idx] = ms;
      addLog('ok', `${name}: reachable in ${ms} ms`);
    }
    addLog('info', `${name}: loading player`);

    setFrameSrc(url);
    setReloadKey((k) => k + 1);
    timerRef.current = setTimeout(() => fail('took too long to load'), LOAD_MS);
  }, [addLog]);

  const handleLoad = () => {
    if (phaseRef.current !== 'connecting') return;
    clearTimeout(timerRef.current);
    const idx = activeRef.current;
    const o = optsRef.current;
    setPhase('playing');
    setStatus((s) => ({ ...s, [idx]: { state: 'ok', ms: msRef.current[idx] } }));
    writePrefs({ serverN: o.servers[idx]?.n });
    if (o.isSeries) {
      const k = `${o.season}:${o.episode}`;
      setWatched((w) => {
        if (w.includes(k)) return w;
        const n = [...w, k];
        try { localStorage.setItem(watchedKey(movieId), JSON.stringify(n)); } catch {}
        return n;
      });
    }
  };

  const start = () => { setNotice(''); connect(active, {}, false); };
  const pick = (i) => { setNotice(''); connect(i, {}, true); };
  const nextServer = () => pick((active + 1) % servers.length);
  const reload = () => { setNotice(''); connect(active, {}, true); };
  const retryAll = () => { setStatus({}); setNotice(''); connect(0, {}, false); };
  const changeEp = (s, e) => { setSeason(clamp(s)); setEpisode(clamp(e)); };

  // Test every server at once. Reports reachability and round trip time, not whether a video will play.
  const testAll = async () => {
    if (testing) return;
    setTesting(true);
    setNotice('');
    const o = optsRef.current;
    const res = await Promise.all(
      o.servers.map(async (s, i) => {
        const url = buildEmbedUrl(s.template, o);
        return [i, url ? await probe(url) : null];
      })
    );
    setStatus((prev) => {
      const next = { ...prev };
      res.forEach(([i, ms]) => {
        if (ms == null) next[i] = { state: 'bad' };
        else next[i] = { state: prev[i]?.state === 'ok' ? 'ok' : 'up', ms };
      });
      return next;
    });
    const up = res.filter(([, ms]) => ms != null).sort((a, b) => a[1] - b[1]);
    setNotice(up.length ? `Fastest: ${o.servers[up[0][0]].name} (${up[0][1]} ms). ${up.length} of ${res.length} servers reachable.` : 'No server is reachable right now.');
    setTesting(false);
  };

  const toggleFs = () => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else frameRef.current?.requestFullscreen?.().catch(() => {});
  };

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

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // ── keyboard shortcuts (work while the page has focus, not while the video frame itself does) ──
  actionsRef.current = {
    nextEp: () => changeEp(optsRef.current.season, optsRef.current.episode + 1),
    prevEp: () => changeEp(optsRef.current.season, optsRef.current.episode - 1),
    nextServer, reload, toggleFs, pick,
    toggleCinema: () => setCinema((v) => !v),
    exitCinema: () => setCinema(false),
    toggleKeys: () => setPanel((p) => (p === 'keys' ? null : 'keys')),
  };
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      const tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      const a = actionsRef.current;
      if (e.key === 'Escape') { a.exitCinema(); return; }
      if (e.key === '?') { a.toggleKeys(); return; }
      if (phaseRef.current === 'idle') return;
      const k = e.key.toLowerCase();
      const list = optsRef.current.servers;
      let handled = true;
      if (k === 'n' && optsRef.current.isSeries) a.nextEp();
      else if (k === 'p' && optsRef.current.isSeries) a.prevEp();
      else if (k === 's' && list.length > 1) a.nextServer();
      else if (k === 'r') a.reload();
      else if (k === 'f') a.toggleFs();
      else if (k === 't') a.toggleCinema();
      else if (/^[1-9]$/.test(k) && Number(k) <= list.length) a.pick(Number(k) - 1);
      else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!servers.length) return null;

  const started = phase !== 'idle';
  const cur = servers[active];
  const ledFor = (i) => (phase === 'connecting' && i === active ? 'wait' : status[i]?.state || 'off');

  const pill =
    phase === 'playing' ? { s: 'ok', t: `Live on ${cur.name}${status[active]?.ms ? ` (${status[active].ms} ms)` : ''}` }
    : phase === 'connecting' ? { s: 'wait', t: 'Connecting' }
    : phase === 'failed' ? { s: 'bad', t: 'Offline' }
    : { s: 'off', t: 'Ready' };

  const hidden = allServers.filter((a) => !servers.some((s) => s.n === a.n));
  const unset = [1, 2, 3, 4].filter((n) => !allServers.some((s) => s.n === n));
  const why = (tpl) => {
    const r = [];
    if (/\{(id|imdbId)\}/.test(tpl) && !isValidImdbId(imdbId)) r.push('an IMDb id');
    if (/\{tmdbId\}/.test(tpl) && !isValidTmdbId(tmdbId)) r.push('a TMDB id');
    return r.join(' and ');
  };

  const seasonLabel = isSeries ? `Season ${season}, episode ${episode}` : '';

  return (
    <div className="vp-root" style={cinema ? { zIndex: 40, boxShadow: '0 0 0 100vmax rgba(3,3,8,.94)' } : undefined}>
      <style>{CSS}</style>

      {/* ── header ── */}
      <div className="vp-head">
        <div className="vp-title">
          <span className="vp-kind">{isSeries ? <Tv size={12} /> : <Clapperboard size={12} />}{isSeries ? 'Series' : 'Movie'}</span>
          <span className="vp-name">{title}</span>
          {isSeries && <span className="vp-se">S{season} E{episode}</span>}
        </div>
        <span className="vp-pill" role="status" aria-live="polite">
          <span className="vp-led" data-s={pill.s} />
          {pill.t}
        </span>
      </div>

      {/* ── episodes ── */}
      {isSeries && (
        <div className="vp-eps">
          <div className="vp-eps-head">
            <div className="vp-field">
              <span>Season</span>
              <button type="button" className="vp-btn" aria-label="Previous Season" onClick={() => changeEp(season - 1, episode)} disabled={season <= 1}><ChevronLeft size={14} /></button>
              <input type="number" min={1} max={999} value={season} aria-label="Season" onChange={(e) => changeEp(e.target.value, episode)} className="input-dark vp-num" />
              <button type="button" className="vp-btn" aria-label="Next Season" onClick={() => changeEp(season + 1, episode)}><ChevronRight size={14} /></button>
            </div>
            <div className="vp-field">
              <span>Episode</span>
              <input type="number" min={1} max={999} value={episode} aria-label="Episode" onChange={(e) => changeEp(season, e.target.value)} className="input-dark vp-num" />
            </div>
            <span className="vp-spacer" />
            <button type="button" className="vp-btn" onClick={actionsRef.current.prevEp} disabled={episode <= 1} aria-label="Previous episode"><SkipBack size={14} /><span className="vp-bl">Previous</span></button>
            <button type="button" className="vp-btn vp-btn-gold" onClick={actionsRef.current.nextEp} aria-label="Next episode"><SkipForward size={14} /><span className="vp-bl">Next episode</span></button>
            <button type="button" className="vp-btn" onClick={() => setEpOpen((o) => !o)} aria-expanded={epOpen} aria-label="Episode list">
              <ChevronDown size={14} style={{ transition: 'transform .2s', transform: epOpen ? 'rotate(180deg)' : 'none' }} />
            </button>
          </div>
          <AnimatePresence initial={false}>
            {epOpen && (
              <motion.div key="grid" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                <div className="vp-eps-grid">
                  {Array.from({ length: Math.max(epCount, episode) }, (_, i) => i + 1).map((n) => (
                    <button key={n} type="button" className="vp-ep" aria-label={`Episode ${n}`} aria-current={n === episode ? 'true' : undefined} onClick={() => changeEp(season, n)}>
                      {n}
                      {watched.includes(`${season}:${n}`) && n !== episode && <span className="vp-seen" />}
                    </button>
                  ))}
                  <button type="button" className="vp-ep" aria-label="Show more episodes" onClick={() => setEpCount((c) => Math.max(c, episode) + 24)}>+24</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ── stage ── */}
      <div className="vp-stage">
        {ambient && posterUrl && (
          <div className="vp-glow" data-playing={phase === 'playing'} aria-hidden="true" style={{ backgroundImage: `url(${JSON.stringify(posterUrl)})` }} />
        )}
        <div className="vp-border" data-playing={phase === 'playing'}>
          <div ref={frameRef} data-phase={phase} className="vp-frame">
            {frameSrc && (
              <iframe
                key={`${frameSrc}-${reloadKey}`}
                src={frameSrc}
                title={`${title} player`}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                referrerPolicy="origin"
                {...(USE_SANDBOX ? { sandbox: SANDBOX } : {})}
                onLoad={handleLoad}
              />
            )}

            <AnimatePresence>
              {phase === 'idle' && (
                <motion.button key="idle" type="button" className="vp-idle" onClick={start} aria-label={`Play ${title}`}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {posterUrl
                    ? <span className="vp-bg" style={{ backgroundImage: `url(${JSON.stringify(posterUrl)})` }} />
                    : <span className="vp-aurora" />}
                  <span className="vp-vignette" />
                  <span className="vp-grain" />
                  <span className="vp-tag vp-tag-l"><Layers size={12} />{servers.length} {servers.length === 1 ? 'server' : 'servers'}</span>
                  <span className="vp-tag vp-tag-r"><Zap size={12} />Auto-switch {autoSwitch ? 'on' : 'off'}</span>
                  <span className="vp-center">
                    <span className="vp-play"><Play size={30} fill="#e8c87a" style={{ color: '#e8c87a', marginLeft: 4 }} /></span>
                    <span className="vp-cta-title">{title}</span>
                    <span className="vp-cta">{isSeries ? `${resumed ? 'Continue with' : 'Start with'} ${seasonLabel.toLowerCase()}` : 'Watch now'}</span>
                    <span className="vp-sub">Starts on {cur.name}</span>
                  </span>
                  <span className="vp-hint">Press ? for keyboard shortcuts</span>
                </motion.button>
              )}

              {phase === 'connecting' && (
                <motion.div key="connecting" className="vp-leader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <span className="vp-ch-h" /><span className="vp-ch-v" />
                  <span className="vp-leader-cap">Connecting to {cur.name}</span>
                  <div className="vp-dial" key={frameSrc ? `${frameSrc}-${reloadKey}` : 'probe'}>
                    <svg viewBox="0 0 100 100" aria-hidden="true">
                      {frameSrc && <circle className="vp-dial-wipe" cx="50" cy="50" r="25" style={{ animation: `vp-wipe ${LOAD_MS}ms linear forwards` }} />}
                      <circle className="vp-dial-ring" cx="50" cy="50" r="49.5" strokeWidth="0.6" />
                      <circle className="vp-dial-ring" cx="50" cy="50" r="40" strokeWidth="0.4" />
                    </svg>
                    <span className="vp-sweep" style={{ animation: frameSrc ? `vp-turn ${LOAD_MS}ms linear forwards` : 'vp-turn 1.3s linear infinite' }} />
                    <span className="vp-dial-n">{cur.n}</span>
                  </div>
                  {servers.length > 1 && (
                    <span className="vp-skip">
                      <button type="button" className="vp-btn" onClick={nextServer}><SkipForward size={13} />Try next server</button>
                    </span>
                  )}
                  <div className="vp-log" aria-hidden="true">
                    {log.slice(-4).map((l) => <span key={l.id} className="vp-log-l" data-k={l.kind}>{l.text}</span>)}
                  </div>
                </motion.div>
              )}

              {phase === 'failed' && (
                <motion.div key="failed" className="vp-fail" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <AlertTriangle size={34} style={{ color: '#f87171' }} />
                  <div style={{ fontSize: 15, fontWeight: 500, color: '#e8e4d8' }}>No server responded</div>
                  <div style={{ fontSize: 12, maxWidth: 380, color: '#8a8778' }}>
                    Try again in a moment, or choose a server below. Changing your DNS or using a VPN sometimes helps.
                  </div>
                  <div className="vp-log" style={{ position: 'static', transform: 'none', marginTop: 4 }}>
                    {log.map((l) => <span key={l.id} className="vp-log-l" data-k={l.kind}>{l.text}</span>)}
                  </div>
                  <button type="button" onClick={retryAll} className="vp-btn vp-btn-gold" style={{ marginTop: 4 }}><RotateCw size={13} />Try again</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── notice ── */}
      <AnimatePresence>
        {notice && (
          <motion.div key="notice" className="vp-toast" role="status" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Zap size={13} />{notice}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── deck ── */}
      <div className="vp-deck">
        <div className="vp-servers" role="group" aria-label="Servers">
          <span className="vp-label"><Layers size={13} />Servers</span>
          {servers.map((s, i) => {
            const on = i === active && started;
            return (
              <button key={s.n} type="button" className="vp-chip" aria-pressed={on} onClick={() => pick(i)}>
                <span className="vp-led" data-s={ledFor(i)} />
                <span>{s.name}</span>
                {status[i]?.ms ? <span className="vp-ms">{status[i].ms} ms</span> : null}
              </button>
            );
          })}
        </div>
        <div className="vp-tools">
          {started && <ToolButton icon={RotateCw} label="Reload" onClick={reload} />}
          {started && servers.length > 1 && <ToolButton icon={SkipForward} label="Next server" onClick={nextServer} />}
          <ToolButton icon={Activity} label={testing ? 'Testing' : 'Test servers'} onClick={testAll} disabled={testing} />
          {started && <ToolButton icon={isFs ? Minimize2 : Maximize2} label="Fullscreen" onClick={toggleFs} />}
          {started && <ToolButton icon={Moon} label={cinema ? 'Exit theater' : 'Theater'} onClick={() => setCinema((v) => !v)} pressed={cinema} />}
          <ToolButton icon={Keyboard} label="Shortcuts" onClick={() => setPanel((p) => (p === 'keys' ? null : 'keys'))} pressed={panel === 'keys'} />
          <ToolButton icon={Settings} label="Settings" onClick={() => setPanel((p) => (p === 'settings' ? null : 'settings'))} pressed={panel === 'settings'} />
        </div>
      </div>

      {/* ── panels ── */}
      <AnimatePresence initial={false} mode="wait">
        {panel === 'settings' && (
          <motion.div key="settings" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <div className="vp-panel">
              {hasLang ? (
                <div className="vp-row">
                  <span>
                    <span className="vp-row-t" style={{ display: 'block' }}>Language</span>
                    <span className="vp-row-h" style={{ display: 'block' }}>Used by servers whose link includes a language</span>
                  </span>
                  <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className="input-dark" style={{ padding: '7px 12px', borderRadius: 10, fontSize: 12, cursor: 'pointer' }}>
                    {LANGUAGES.map((l) => <option key={l.code} value={l.code} style={{ background: '#0f0f16' }}>{l.label}</option>)}
                  </select>
                </div>
              ) : (
                <div className="vp-row-h" style={{ margin: 0, marginBottom: 16 }}>None of these servers take a language setting, so change the language inside the player itself.</div>
              )}
              {hasAutoplay && (
                <div className="vp-row"><Toggle on={autoplay} onChange={setAutoplay} label="Autoplay" hint="Applies the next time the player loads" /></div>
              )}
              <div className="vp-row"><Toggle on={autoSwitch} onChange={setAutoSwitch} label="Switch servers automatically" hint="If a server stops responding, move on to the next one" /></div>
              <div className="vp-row"><Toggle on={ambient} onChange={setAmbient} label="Ambient glow" hint="Soft light from the poster around the player. Turn off on slower devices" /></div>
              {debug && (
                <div className="vp-diag">
                  <div>Servers set for {isSeries ? 'series' : 'movies'}: {allServers.length} of 4</div>
                  {unset.length > 0 && <div>Not set: {unset.map((n) => `Server ${n} (NEXT_PUBLIC_EMBED_${n}_${isSeries ? 'TV' : 'MOVIE'}_URL)`).join(', ')}</div>}
                  {hidden.map((s) => <div key={s.n}>Hidden for this title: {s.name} needs {why(s.template) || 'an id this title does not have'}</div>)}
                  <div>IMDb id: {imdbId || 'none'}, TMDB id: {tmdbId || 'none'}</div>
                </div>
              )}
            </div>
          </motion.div>
        )}
        {panel === 'keys' && (
          <motion.div key="keys" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <div className="vp-panel">
              <div className="vp-keys">
                {[
                  ...(isSeries ? [['N', 'Next episode'], ['P', 'Previous episode']] : []),
                  ['S', 'Next server'], ['1 to 4', 'Choose a server'], ['R', 'Reload'],
                  ['F', 'Fullscreen'], ['T', 'Theater mode'], ['Esc', 'Leave theater mode'], ['?', 'Show or hide this list'],
                ].map(([k, d]) => (
                  <div key={k} className="vp-key"><kbd className="vp-kbd">{k}</kbd>{d}</div>
                ))}
              </div>
              <div className="vp-row-h" style={{ marginTop: 14 }}>Shortcuts work when the page has focus. Click outside the video first if the player is capturing your keys.</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
