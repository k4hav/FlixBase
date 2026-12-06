import Link from 'next/link';
import { Star, Tv2, Plus, Check } from 'lucide-react';
import { useCollection } from '../hooks/useCollection';

export default function MovieCard({ movie }) {
  const { addToCollection, removeFromCollection, isInCollection } = useCollection();
  const inColl = isInCollection(movie.id);

  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    inColl ? removeFromCollection(movie.id) : addToCollection(movie);
  };

  return (
    <Link href={`/movies/${movie.id}`} className="group block movie-card">
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-md transition-transform duration-300 group-hover:scale-[1.04] group-hover:z-10"
        style={{ background: '#1f1f1f' }}
      >
        {movie.poster_url && (
          <img
            src={movie.poster_url}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
          />
        )}
        <div
          className="absolute inset-0 items-center justify-center flex-col gap-1 p-3 text-center"
          style={{ display: movie.poster_url ? 'none' : 'flex' }}
        >
          <Tv2 size={26} style={{ color: '#595959' }} />
          <span className="text-[11px]" style={{ color: '#808080' }}>{movie.title}</span>
        </div>

        <div
          className="absolute inset-x-0 bottom-0 h-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)' }}
        />

        {(movie.type && movie.type !== 'Movie') && (
          <span className="absolute top-2 left-2 text-[10px] font-bold px-1.5 py-0.5 rounded-sm text-white"
            style={{ background: 'rgba(229,9,20,0.92)' }}>
            {movie.type}
          </span>
        )}

        <button
          onClick={toggle}
          aria-label={inColl ? 'Remove from My List' : 'Add to My List'}
          title={inColl ? 'Remove from My List' : 'Add to My List'}
          className={`absolute bottom-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-opacity focus:opacity-100 group-hover:opacity-100 ${inColl ? 'opacity-100' : 'opacity-0'}`}
          style={{
            background: 'rgba(20,20,20,0.85)',
            border: '1.5px solid rgba(255,255,255,0.7)',
            color: '#fff',
          }}
        >
          {inColl ? <Check size={15} /> : <Plus size={15} />}
        </button>
      </div>

      <div className="pt-2">
        <h3 className="text-[13px] font-medium leading-snug line-clamp-1" style={{ color: '#e5e5e5' }}>{movie.title}</h3>
        <div className="flex items-center gap-2 mt-0.5 text-[11px]" style={{ color: '#808080' }}>
          {movie.rating && (
            <span className="flex items-center gap-0.5" style={{ color: '#46d369' }}>
              <Star size={9} fill="currentColor" />{movie.rating}
            </span>
          )}
          <span>{movie.year}</span>
          {movie.language && <span className="truncate">{movie.language}</span>}
        </div>
      </div>
    </Link>
  );
}
