import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Play, RotateCw, Maximize2, Minimize2, Settings, ChevronRight, ChevronLeft, AlertTriangle } from 'lucide-react';
import { getServers, buildEmbedUrl, templateSupports, isValidImdbId, isValidTmdbId, LANGUAGES, MAX_SERVERS } from '../lib/embed';

// iframe sandbox: blocks pop-ups and top-level redirects.
// If your provider refuses to play inside a sandbox, set NEXT_PUBLIC_EMBED_SANDBOX=false.
const USE_SANDBOX = process.env.NEXT_PUBLIC_EMBED_SANDBOX !== 'false';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';

const PROBE_MS = 7000; // max time to check that a server is reachable
const LOAD_MS = parseInt(process.env.NEXT_PUBLIC_EMBED_LOAD_TIMEOUT, 10) || 15000; // max time for the iframe to load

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

// Reachability check (no-cors HEAD). Returns true if the server answered, false if it is down.
async function probe(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PROBE_MS);
  try {
    await fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const CSS = `
.vp-root { color: #a8a8b0; }
.vp-root button, .vp-root select { font: inherit; }
.vp-root button:focus-visible, .vp-root select:focus-visible, .vp-root a:focus-visible { outline: 2px solid #ff4d55; outline-offset: 2px; }
@keyframes vp-spin { to { transform: rotate(360deg); } }

.vp-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.vp-name { font-size: 15px; font-weight: 500; color: #ececf0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.vp-se { font-size: 13px; color: #8a8a94; flex-shrink: 0; }

.vp-frame { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 14px; overflow: hidden; background: #08080c; border: 1px solid rgba(255,255,255,.08); }
.vp-idle { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; cursor: pointer; color: inherit; background: none; }
.vp-bg { position: absolute; inset: 0; background-size: cover; background-position: center; filter: blur(14px) brightness(.4); transform: scale(1.1); }
.vp-bg-flat { position: absolute; inset: 0; background: #0c0c12; }
.vp-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 0 16px; }
.vp-play { width: 68px; height: 68px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.35); backdrop-filter: blur(6px); transition: transform .2s, background .2s; }
.vp-idle:hover .vp-play { transform: scale(1.06); background: rgba(255,255,255,.16); }
.vp-cta { font-size: 14px; color: #ececf0; }
.vp-sub { font-size: 12px; color: #9a9aa4; }

.vp-load, .vp-fail { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 0 20px; text-align: center; background: #08080c; }
.vp-spinner { width: 34px; height: 34px; border-radius: 50%; border: 2px solid rgba(255,255,255,.14); border-top-color: #ff4d55; animation: vp-spin .9s linear infinite; }
.vp-load-t { font-size: 13px; color: #c8c8d0; }

.vp-bar { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
.vp-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.vp-btn { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; padding: 8px 14px; border-radius: 10px; cursor: pointer; color: #c8c8d0; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); transition: background .15s, border-color .15s, color .15s; }
.vp-btn:hover:not(:disabled) { background: rgba(255,255,255,.1); color: #fff; }
.vp-adfree { position: absolute; top: -8px; right: 8px; font-size: 9.5px; font-weight: 700; line-height: 1; letter-spacing: .02em; padding: 3px 6px; border-radius: 999px; color: #04210e; background: #46d369; box-shadow: 0 0 0 2px #0d0d0f; pointer-events: none; }
.vp-btn:disabled { opacity: .4; cursor: default; }
.vp-btn[aria-pressed="true"] { color: #f2e2b0; background: rgba(229,9,20,.14); border-color: rgba(229,9,20,.5); }
.vp-icon { padding: 8px 10px; }
.vp-select { font-size: 13px; padding: 8px 10px; border-radius: 10px; cursor: pointer; color: #e4e4ea; background: #14141b; border: 1px solid rgba(255,255,255,.12); }
.vp-lbl { font-size: 12px; color: #8a8a94; }

.vp-note { margin-top: 10px; font-size: 12px; color: #d9c58a; }
.vp-panel { margin-top: 12px; padding: 14px 16px; border-radius: 12px; background: #101016; border: 1px solid rgba(255,255,255,.08); }
.vp-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; font-size: 13px; color: #c8c8d0; }
.vp-row + .vp-row { margin-top: 14px; }
.vp-hint { font-size: 11px; color: #70707a; margin-top: 2px; }
.vp-diag { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.08); font: 11px/1.7 ui-monospace, Menlo, monospace; color: #8a8a94; word-break: break-all; }
.vp-diag a { color: #ff4d55; text-decoration: underline; }

@media (prefers-reduced-motion: reduce) { .vp-root * { animation: none !important; transition: none !important; } }
`;

function Toggle({ on, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="vp-row" style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
      <span>
        <span style={{ display: 'block' }}>{label}</span>
        {hint && <span className="vp-hint" style={{ display: 'block' }}>{hint}</span>}
      </span>
      <span style={{ position: 'relative', flexShrink: 0, width: 36, height: 20, borderRadius: 999, transition: 'background .2s', background: on ? 'rgba(229,9,20,.6)' : 'rgba(255,255,255,.14)' }}>
        <span style={{ position: 'absolute', top: 3, left: on ? 19 : 3, width: 14, height: 14, borderRadius: '50%', transition: 'left .2s', background: '#fff' }} />
      </span>
    </button>
  );
}

export default function VideoPlayer(props) {
  // keyed by movie so navigating to another title starts from a clean player
  return <Player key={String(props.movieId)} {...props} />;
}

function Player({ movieId, title, posterUrl, imdbId, tmdbId, isSeries = false, seasons = null, jump = null, onSelect = null, onStart = null }) {
  const servers = useMemo(() => getServers(isSeries, { imdbId, tmdbId }), [isSeries, imdbId, tmdbId]);
  const allServers = useMemo(() => getServers(isSeries), [isSeries]);
  const hasLang = useMemo(() => templateSupports(servers, 'lang'), [servers]);
  const hasAutoplay = useMemo(() => templateSupports(servers, 'autoplay'), [servers]);

  const [phase, setPhase] = useState('idle'); // idle | connecting | playing | failed
  const [active, setActive] = useState(0);
  const [frameSrc, setFrameSrc] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);

  const [lang, setLang] = useState('hi');
  const [autoplay, setAutoplay] = useState(true);
  const [autoSwitch, setAutoSwitch] = useState(true);
  const [panel, setPanel] = useState(false);
  const [isFs, setIsFs] = useState(false);
  const [debug, setDebug] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);

  const runRef = useRef(0);
  const timerRef = useRef(null);
  const frameRef = useRef(null);
  const phaseRef = useRef('idle');
  const activeRef = useRef(0);
  const optsRef = useRef({});

  phaseRef.current = phase;
  activeRef.current = active;
  optsRef.current = { imdbId, tmdbId, season, episode, lang, autoplay, autoSwitch, servers, isSeries };

  // saved preferences, last watched episode, debug flag
  useEffect(() => {
    const p = readPrefs();
    if (typeof p.lang === 'string') setLang(p.lang);
    if (typeof p.autoplay === 'boolean') setAutoplay(p.autoplay);
    if (typeof p.autoSwitch === 'boolean') setAutoSwitch(p.autoSwitch);
    const saved = servers.findIndex((s) => s.n === p.serverN);
    if (saved >= 0) setActive(saved);
    if (isSeries) {
      try {
        const prog = JSON.parse(localStorage.getItem(progressKey(movieId)) || 'null');
        if (prog) { setSeason(clamp(prog.season)); setEpisode(clamp(prog.episode)); }
      } catch {}
    }
    try { setDebug(new URLSearchParams(window.location.search).get('playerdebug') === '1'); } catch {}
    setPrefsReady(true);
  }, [movieId, isSeries, servers]);

  useEffect(() => {
    if (prefsReady) writePrefs({ lang, autoplay, autoSwitch });
  }, [prefsReady, lang, autoplay, autoSwitch]);

  useEffect(() => {
    if (!isSeries || !prefsReady) return;
    try { localStorage.setItem(progressKey(movieId), JSON.stringify({ season, episode })); } catch {}
  }, [movieId, isSeries, prefsReady, season, episode]);

  // Load a server. `force` = the viewer picked it by hand: skip the reachability check and never jump away on a slow load.
  const connect = useCallback(async function connect(idx, tried = {}, force = false) {
    const o = optsRef.current;
    const run = ++runRef.current;
    clearTimeout(timerRef.current);
    setActive(idx);
    setPhase('connecting');
    setFrameSrc(null);

    const name = o.servers[idx]?.name ?? `Server ${idx + 1}`;

    const fail = (reason) => {
      if (run !== runRef.current) return;
      clearTimeout(timerRef.current);
      const t = { ...tried, [idx]: true };
      const list = optsRef.current.servers;
      let next = -1;
      if (optsRef.current.autoSwitch) {
        for (let k = 1; k < list.length; k++) {
          const j = (idx + k) % list.length;
          if (!t[j]) { next = j; break; }
        }
      }
      if (next >= 0) {
        setNotice(`${name} ${reason}. Switched to ${list[next].name}.`);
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

    if (!force) {
      const up = await probe(url);
      if (run !== runRef.current) return;
      if (!up) return fail('did not respond');
    }

    setFrameSrc(url);
    setReloadKey((k) => k + 1);
    timerRef.current = setTimeout(() => {
      if (run !== runRef.current) return;
      if (force) {
        // slow providers sometimes never fire "load": show the player anyway instead of hiding it
        setNotice(`${name} is slow to load. If it stays blank, try another server.`);
        setPhase('playing');
      } else {
        fail('took too long to load');
      }
    }, LOAD_MS);
  }, []);

  const handleLoad = () => {
    if (phaseRef.current !== 'connecting') return;
    clearTimeout(timerRef.current);
    setPhase('playing');
    writePrefs({ serverN: optsRef.current.servers[activeRef.current]?.n });
  };

  const start = () => { setNotice(''); connect(active, {}, false); };
  const pick = (i) => { setNotice(''); connect(i, {}, true); };
  const reload = () => { setNotice(''); connect(active, {}, true); };
  const retryAll = () => { setNotice(''); connect(0, {}, false); };
  const go = (s, e) => { setSeason(clamp(s)); setEpisode(clamp(e)); };

  const toggleFs = () => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else frameRef.current?.requestFullscreen?.().catch(() => {});
  };

  // an episode picked from the list below the player
  const pendingStart = useRef(false);
  const lastJump = useRef(0);
  useEffect(() => {
    if (!jump || !jump.n || jump.n === lastJump.current) return;
    lastJump.current = jump.n;
    const s = clamp(jump.season), e = clamp(jump.episode);
    if (s === optsRef.current.season && e === optsRef.current.episode) {
      if (phaseRef.current === 'idle') start();
      return;
    }
    if (phaseRef.current === 'idle') pendingStart.current = true;
    go(s, e);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump]);

  // report the current episode to the page
  useEffect(() => { if (isSeries && onSelect) onSelect(season, episode); }, [season, episode]);
  // tell the page once the viewer actually starts watching (feeds "Continue watching")
  useEffect(() => { if (phase !== 'idle' && onStart) onStart(isSeries ? { season, episode } : null); }, [phase === 'idle', season, episode]);

  // episode changed: reconnect on the same server
  useEffect(() => {
    if (phaseRef.current === 'idle') {
      if (pendingStart.current) { pendingStart.current = false; connect(activeRef.current, {}, false); }
      return;
    }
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

  if (!servers.length) return null;

  const started = phase !== 'idle';
  const cur = servers[active] || servers[0];

  // options for the selects
  const seasonMax = Array.isArray(seasons) && seasons.length ? Math.max(seasons.length, season) : Math.max(20, season);
  const episodeMax = Array.isArray(seasons) && seasons[season - 1] ? Math.max(seasons[season - 1], episode) : Math.max(50, episode);
  const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

  // diagnostics (?playerdebug=1)
  const hidden = allServers.filter((a) => !servers.some((s) => s.n === a.n));
  const unset = Array.from({ length: MAX_SERVERS }, (_, i) => i + 1).filter((n) => !allServers.some((s) => s.n === n));
  const why = (tpl) => {
    const r = [];
    if (/\{(id|imdbId)\}/.test(tpl) && !isValidImdbId(imdbId)) r.push('an IMDb id');
    if (/\{tmdbId\}/.test(tpl) && !isValidTmdbId(tmdbId)) r.push('a TMDB id');
    return r.join(' and ');
  };

  return (
    <div className="vp-root">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="vp-head">
        <span className="vp-name">{title}</span>
        {isSeries && <span className="vp-se">Season {season} · Episode {episode}</span>}
      </div>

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

        {phase === 'idle' && (
          <button type="button" className="vp-idle" onClick={start} aria-label={`Play ${title}`}>
            {posterUrl ? <span className="vp-bg" style={{ backgroundImage: `url(${JSON.stringify(posterUrl)})` }} /> : <span className="vp-bg-flat" />}
            <span className="vp-center">
              <span className="vp-play"><Play size={26} fill="#fff" style={{ color: '#fff', marginLeft: 3 }} /></span>
              <span className="vp-cta">{isSeries ? `Watch season ${season}, episode ${episode}` : 'Watch now'}</span>
              <span className="vp-sub">{cur.name}</span>
            </span>
          </button>
        )}

        {phase === 'connecting' && (
          <div className="vp-load" role="status">
            <span className="vp-spinner" />
            <span className="vp-load-t">Loading {cur.name}</span>
          </div>
        )}

        {phase === 'failed' && (
          <div className="vp-fail">
            <AlertTriangle size={30} style={{ color: '#f87171' }} />
            <div style={{ fontSize: 15, color: '#ececf0' }}>No server responded</div>
            <div style={{ fontSize: 12, maxWidth: 360, color: '#8a8a94' }}>Try again, or choose a server below.</div>
            <button type="button" onClick={retryAll} className="vp-btn"><RotateCw size={13} />Try again</button>
          </div>
        )}
      </div>

      {notice && <div className="vp-note" role="status">{notice}</div>}

      <div className="vp-bar">
        <div className="vp-group" role="group" aria-label="Servers">
          {servers.map((s, i) => (
            <button key={s.n} type="button" className="vp-btn" aria-pressed={started && i === active} onClick={() => pick(i)} style={s.adFree ? { position: 'relative' } : undefined}>
              {s.name}
              {s.adFree && <span className="vp-adfree">Ad-free</span>}
            </button>
          ))}
        </div>
        <div className="vp-group">
          {started && <button type="button" className="vp-btn vp-icon" onClick={reload} aria-label="Reload" title="Reload"><RotateCw size={15} /></button>}
          {started && <button type="button" className="vp-btn vp-icon" onClick={toggleFs} aria-label="Fullscreen" title="Fullscreen">{isFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>}
          <button type="button" className="vp-btn vp-icon" onClick={() => setPanel((v) => !v)} aria-pressed={panel} aria-label="Settings" title="Settings"><Settings size={15} /></button>
        </div>
      </div>

      {isSeries && (
        <div className="vp-bar">
          <div className="vp-group">
            <label className="vp-lbl" htmlFor="vp-season">Season</label>
            <select id="vp-season" className="vp-select" value={season} onChange={(e) => go(e.target.value, 1)}>
              {range(seasonMax).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <label className="vp-lbl" htmlFor="vp-episode">Episode</label>
            <select id="vp-episode" className="vp-select" value={episode} onChange={(e) => go(season, e.target.value)}>
              {range(episodeMax).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="vp-group">
            <button type="button" className="vp-btn" onClick={() => go(season, episode - 1)} disabled={episode <= 1} aria-label="Previous episode"><ChevronLeft size={14} />Previous</button>
            <button type="button" className="vp-btn" onClick={() => go(season, episode + 1)} aria-label="Next episode">Next<ChevronRight size={14} /></button>
          </div>
        </div>
      )}

      {panel && (
        <div className="vp-panel">
          {hasLang ? (
            <div className="vp-row">
              <span>Language</span>
              <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className="vp-select">
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          ) : (
            <div className="vp-hint" style={{ marginBottom: 14 }}>These servers have no language setting. Change the language inside the player.</div>
          )}
          {hasAutoplay && <div className="vp-row"><Toggle on={autoplay} onChange={setAutoplay} label="Autoplay" hint="Applies the next time the player loads" /></div>}
          <div className="vp-row"><Toggle on={autoSwitch} onChange={setAutoSwitch} label="Switch servers automatically" hint="If a server stops responding, move to the next one" /></div>

          {debug && (
            <div className="vp-diag">
              <div>Servers set for {isSeries ? 'series' : 'movies'}: {allServers.length} of 4</div>
              {unset.length > 0 && <div>Not set: {unset.map((n) => `Server ${n} (NEXT_PUBLIC_EMBED_${n}_${isSeries ? 'TV' : 'MOVIE'}_URL)`).join(', ')}</div>}
              {hidden.map((s) => <div key={s.n}>Hidden for this title: {s.name} needs {why(s.template) || 'an id this title does not have'}</div>)}
              <div>IMDb id: {imdbId || 'none'}{imdbId && <> (<a href={`https://www.imdb.com/title/${imdbId}/`} target="_blank" rel="noreferrer">check</a>)</>}</div>
              <div>TMDB id: {tmdbId || 'none'}{tmdbId && <> (<a href={`https://www.themoviedb.org/${isSeries ? 'tv' : 'movie'}/${tmdbId}`} target="_blank" rel="noreferrer">check</a>)</>}</div>
              {servers.map((s) => {
                const u = buildEmbedUrl(s.template, optsRef.current);
                return (
                  <div key={s.n}>
                    {s.name}: {u ? <a href={u} target="_blank" rel="noreferrer noopener">{u}</a> : 'no URL'}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
