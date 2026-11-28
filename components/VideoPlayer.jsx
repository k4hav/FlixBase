import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, RotateCw, Maximize2, Settings, Server, SkipForward, Loader2,
  AlertTriangle, Moon, ChevronLeft, ChevronRight, Zap,
} from 'lucide-react';
import { getServers, buildEmbedUrl, templateSupports, LANGUAGES } from '../lib/embed';

// iframe sandbox: popups / top-navigation redirects block karta hai.
// Provider sandbox me play nahi karta to NEXT_PUBLIC_EMBED_SANDBOX=false kar do.
const USE_SANDBOX = process.env.NEXT_PUBLIC_EMBED_SANDBOX !== 'false';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';

const PROBE_MS = 7000; // server reachable hai ya nahi (DNS block / down) check karne ka time
const LOAD_MS = parseInt(process.env.NEXT_PUBLIC_EMBED_LOAD_TIMEOUT, 10) || 15000; // iframe load hone ka max time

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

// Server tak pahunch rahe hain ya nahi: no-cors HEAD request. Kisi bhi response par true,
// network error / DNS block / timeout par false. (Page ke andar ka "busy" message isse nahi dikhta.)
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

export default function VideoPlayer({ movieId, title, posterUrl, imdbId, isSeries = false }) {
  const servers = useMemo(() => getServers(isSeries), [isSeries]);
  const hasLang = useMemo(() => templateSupports(servers, 'lang'), [servers]);
  const hasAutoplay = useMemo(() => templateSupports(servers, 'autoplay'), [servers]);
