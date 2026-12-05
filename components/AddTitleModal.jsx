import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Search, X, Plus, Check, Loader2 } from 'lucide-react';

// Search the movie database (through our own API, so no key is exposed) and add a title to FlixBase.
export default function AddTitleModal({ open, initialQuery = '', onClose, onAdded }) {
  const [q, setQ] = useState(initialQuery);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [state, setState] = useState({}); // traktId -> 'adding' | 'added' | 'exists' | error text
  const [added, setAdded] = useState(0);
  const inputRef = useRef(null);
  const seq = useRef(0);

  // reset every time the modal opens
  useEffect(() => {
    if (!open) return;
    setQ(initialQuery); setResults([]); setError(''); setState({}); setAdded(0);
    const t = setTimeout(() => inputRef.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [open, initialQuery]);

  // close on Escape, lock page scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, added]);

  // debounced search
  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) { setResults([]); setError(''); setSearching(false); return; }
    const run = ++seq.current;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/trakt/search?q=${encodeURIComponent(term)}`);
        const j = await r.json();
        if (run !== seq.current) return;
        if (!r.ok) { setError(j.error || 'Search failed.'); setResults([]); }
        else { setError(''); setResults(j.results || []); }
      } catch {
        if (run === seq.current) { setError('Could not connect. Check your internet and try again.'); setResults([]); }
      } finally {
        if (run === seq.current) setSearching(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [q, open]);

  const close = () => { onClose(added > 0); };

  const add = async (item) => {
    setState((s) => ({ ...s, [item.traktId]: 'adding' }));
    try {
      const r = await fetch('/api/trakt/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traktId: item.traktId, kind: item.kind }),
      });
      const j = await r.json();
      if (!r.ok) { setState((s) => ({ ...s, [item.traktId]: { error: j.error || 'Could not add this title.' } })); return; }
      setState((s) => ({ ...s, [item.traktId]: j.status === 'exists' ? 'exists' : 'added' }));
      if (j.status === 'added') { setAdded((n) => n + 1); onAdded && onAdded(); }
    } catch {
      setState((s) => ({ ...s, [item.traktId]: { error: 'Could not connect. Please try again.' } }));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="absolute inset-0" style={{ background: 'rgba(4,4,10,0.8)', backdropFilter: 'blur(8px)' }} onClick={close} />

          <motion.div role="dialog" aria-modal="true" aria-label="Add a movie or series"
            initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden mt-10 sm:mt-0"
            style={{ background: 'rgba(14,14,24,0.97)', border: '1px solid rgba(201,168,76,0.2)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }}>

            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
              <div>
                <h2 className="text-base font-medium" style={{ color: '#f0ece0' }}>Add a movie or series</h2>
                <p className="text-xs mt-1" style={{ color: '#7a7a6a' }}>Search by name, then add it to FlixBase. It goes live right away.</p>
              </div>
              <button type="button" onClick={close} aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(255,255,255,0.05)', color: '#9a9a8a' }}>
                <X size={15} />
              </button>
            </div>

            <div className="px-5 pb-3">
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <Search size={15} style={{ color: '#7a7a6a' }} />
                <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} maxLength={100}
                  placeholder="Movie or series name" aria-label="Movie or series name"
                  className="flex-1 bg-transparent outline-none text-sm" style={{ color: '#f0ece0' }} />
                {searching && <Loader2 size={15} className="animate-spin" style={{ color: '#c9a84c' }} />}
              </div>
            </div>

            <div className="px-5 pb-5 overflow-y-auto flex-1" aria-live="polite">
              {added > 0 && (
                <div className="mb-3 px-3.5 py-3 rounded-xl text-xs leading-relaxed"
                  style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.25)', color: '#6ee7b7' }}>
                  Done. Your title is saved to the FlixBase database. Refresh the site in a few seconds to see it.
                </div>
              )}

              {error && <p className="text-xs py-6 text-center" style={{ color: '#f87171' }}>{error}</p>}

              {!error && q.trim().length >= 2 && !searching && results.length === 0 && (
                <p className="text-xs py-8 text-center" style={{ color: '#7a7a6a' }}>
                  Nothing found for &ldquo;{q.trim()}&rdquo;. Check the spelling or try the original title.
                </p>
              )}

              {!error && q.trim().length < 2 && (
                <p className="text-xs py-8 text-center" style={{ color: '#6a6a5a' }}>Type at least 2 letters to search.</p>
              )}

              <ul className="space-y-2">
                {results.map((it) => {
                  const st = state[it.traktId];
                  const err = st && typeof st === 'object' ? st.error : null;
                  const done = st === 'added' || st === 'exists' || it.existingId;
                  return (
                    <li key={`${it.kind}-${it.traktId}`} className="flex items-start gap-3 p-3 rounded-xl"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium" style={{ color: '#f0ece0' }}>{it.title}</span>
                          {it.year && <span className="text-xs" style={{ color: '#7a7a6a' }}>{it.year}</span>}
                          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(201,168,76,0.12)', color: '#c9a84c' }}>
                            {it.kind === 'movie' ? 'Movie' : 'Series'}
                          </span>
                          {it.rating && <span className="text-[10px]" style={{ color: '#9a9a8a' }}>★ {it.rating}</span>}
                        </div>
                        {it.overview && <p className="text-[11px] mt-1 line-clamp-2" style={{ color: '#7a7a6a' }}>{it.overview}</p>}
                        {err && <p className="text-[11px] mt-1" style={{ color: '#f87171' }}>{err}</p>}
                      </div>

                      {it.existingId && st !== 'added' ? (
                        <Link href={`/movies/${it.existingId}`} onClick={close}
                          className="text-[11px] px-3 py-1.5 rounded-lg flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)', color: '#c8c4b8' }}>
                          Already here
                        </Link>
                      ) : done ? (
                        <span className="inline-flex items-center gap-1 text-[11px] px-3 py-1.5 rounded-lg flex-shrink-0" style={{ color: '#6ee7b7' }}>
                          <Check size={13} /> {st === 'exists' ? 'Already added' : 'Added'}
                        </span>
                      ) : (
                        <button type="button" onClick={() => add(it)} disabled={st === 'adding'}
                          className="btn-primary inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg flex-shrink-0 disabled:opacity-60">
                          {st === 'adding' ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                          {st === 'adding' ? 'Adding' : 'Add'}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
