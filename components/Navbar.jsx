import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useCollection } from '../hooks/useCollection';

const LINKS = [
  { href: '/',        label: 'Home'    },
  { href: '/games',   label: 'Games'   },
  { href: '/live',    label: 'Live'    },
  { href: '/contact', label: 'Contact' },
  { href: '/support', label: 'Support' },
];

export default function Navbar() {
  const router = useRouter();
  const { collection } = useCollection();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href) => (href === '/' ? router.pathname === '/' : router.pathname.startsWith(href));

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-colors duration-300"
      style={{
        background: solid ? '#141414' : 'linear-gradient(to bottom, rgba(0,0,0,0.85), rgba(0,0,0,0))',
      }}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 sm:gap-9 min-w-0">
          <Link href="/" className="font-brand text-[22px] sm:text-[26px] leading-none text-white select-none flex-shrink-0">
            FLIX<span style={{ color: '#e50914' }}>BASE</span>
          </Link>

          <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto hide-scroll">
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-[13px] whitespace-nowrap transition-colors"
                style={{ color: isActive(href) ? '#fff' : '#b3b3b3', fontWeight: isActive(href) ? 600 : 400 }}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <Link
          href="/collection"
          aria-label="My list"
          className="relative flex items-center gap-2 text-[13px] flex-shrink-0 transition-colors"
          style={{ color: isActive('/collection') ? '#fff' : '#b3b3b3' }}
        >
          <Bookmark size={18} fill={collection.length > 0 ? '#e50914' : 'none'} style={{ color: collection.length > 0 ? '#e50914' : 'currentColor' }} />
          <span className="hidden sm:inline">My List</span>
          {collection.length > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-px rounded-sm text-white" style={{ background: '#e50914' }}>
              {collection.length > 9 ? '9+' : collection.length}
            </span>
          )}
        </Link>
      </div>
    </nav>
  );
}
