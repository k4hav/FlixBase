import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';

// Episode details for the selected season, shown under the player.
export default function EpisodeList({ imdbId, tmdbId, posterUrl, seasons, season, playingSeason, episode, onSeason, onPlay }) {
  const [cache, setCache] = useState({});
  const [failed, setFailed] = useState(false);
  const eps = cache[season];

  useEffect(() => {
    if (!imdbId || cache[season]) return;
    let off = false;
    setFailed(false);
    fetch(`/api/series?imdb=${imdbId}&season=${season}${tmdbId ? `&tmdb=${tmdbId}` : ''}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { if (!off) setCache((c) => ({ ...c, [season]: d.episodes || [] })); })
      .catch(() => { if (!off) setFailed(true); });
    return () => { off = true; };
  }, [imdbId, tmdbId, season]);

  if (!seasons.length) return null;

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
        <h2 className="text-xl font-semibold text-white">Episodes</h2>
        <div className="flex gap-1.5 overflow-x-auto hide-scroll max-w-full p-1 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
          {seasons.map((s) => (
            <button key={s.number} type="button" onClick={() => onSeason(s.number)}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors"
              style={{ background: s.number === season ? 'rgba(255,255,255,0.16)' : 'transparent', color: s.number === season ? '#fff' : '#a1a1a6' }}>
              Season {s.number}
            </button>
          ))}
        </div>
      </div>

      {!eps && !failed && (
        <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-24 rounded-2xl" />)}</div>
      )}
      {failed && <p className="text-sm" style={{ color: '#808080' }}>Episode details are not available right now.</p>}

      {eps && (
        <ul className="space-y-2.5">
          {eps.map((e) => {
            const on = season === playingSeason && e.number === episode;
            return (
              <li key={e.number}>
                <button type="button" onClick={() => onPlay(season, e.number)}
                  className="w-full flex gap-4 p-3 rounded-2xl text-left transition-colors group"
                  style={{ background: on ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)', border: `1px solid ${on ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)'}` }}>
                  <div className="relative flex-shrink-0 w-32 sm:w-44 aspect-video rounded-xl overflow-hidden" style={{ background: '#1c1c1e' }}>
                    {(e.image || posterUrl) && (
                      <img src={e.image || posterUrl} alt="" loading="lazy"
                        className={`w-full h-full ${e.image ? 'object-cover' : 'object-cover object-top opacity-60'}`} />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: 'rgba(0,0,0,0.45)' }}>
                      <Play size={22} fill="#fff" color="#fff" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[15px] font-semibold text-white truncate">{e.number}. {e.title}</h3>
                      {e.runtime && <span className="text-xs flex-shrink-0" style={{ color: '#a1a1a6' }}>{e.runtime}m</span>}
                    </div>
                    {e.aired && <div className="text-[11px] mt-0.5" style={{ color: '#808080' }}>{e.aired}</div>}
                    {e.overview && <p className="text-[13px] leading-relaxed mt-1.5 line-clamp-2" style={{ color: '#a1a1a6' }}>{e.overview}</p>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
