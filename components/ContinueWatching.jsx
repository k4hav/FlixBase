import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { readRecent, removeRecent } from '../lib/recent';
import { movieUrl } from '../lib/seo';

export default function ContinueWatching() {
  const [items, setItems] = useState([]);
  useEffect(() => { setItems(readRecent()); }, []);
  if (!items.length) return null;

  return (
    <section className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 mt-8">
      <h2 className="text-white text-[17px] font-semibold mb-3">Continue watching</h2>
      <div className="hide-scroll flex gap-3 overflow-x-auto pb-1">
        {items.map((m) => (
          <div key={m.id} className="relative flex-shrink-0 w-[118px] sm:w-[140px] group">
            <Link href={movieUrl(m)} className="block">
              <div className="relative aspect-[2/3] rounded-[12px] overflow-hidden" style={{ background: '#1c1c1e', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }}>
                {m.poster_url && <img src={m.poster_url} alt={m.title} loading="lazy" className="w-full h-full object-cover" />}
              </div>
              <p className="mt-1.5 text-[12.5px] text-white truncate">{m.title}</p>
              <p className="text-[11px]" style={{ color: '#8e8e93' }}>{m.season ? `S${m.season} · E${m.episode}` : 'Resume'}</p>
            </Link>
            <button
              type="button"
              aria-label={`Remove ${m.title} from continue watching`}
              onClick={() => setItems(removeRecent(m.id))}
              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
