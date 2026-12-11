import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { Bookmark, MessagesSquare } from 'lucide-react';
import { DISCORD_URL } from '../lib/discord';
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
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: solid ? 'rgba(13,13,15,0.72)' : 'linear-gradient(to bottom, rgba(0,0,0,0.6), rgba(0,0,0,0))',
        backdropFilter: solid ? 'blur(24px) saturate(180%)' : 'none',
        WebkitBackdropFilter: solid ? 'blur(24px) saturate(180%)' : 'none',
        borderBottom: solid ? '1px solid rgba(255,255,255,0.08)' : '1px solid transparent',
      }}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 sm:gap-9 min-w-0">
          <Link href="/" className="font-brand text-[22px] sm:text-[26px] leading-none text-white select-none flex-shrink-0">
            FLIX<span style={{ color: '#e50914' }}>BASE</span>
          </Link>

          <div className="flex items-center gap-1 overflow-x-auto hide-scroll p-1 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
            {LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-[13px] whitespace-nowrap transition-colors px-3.5 py-1.5 rounded-full"
                style={{ color: isActive(href) ? '#fff' : '#a1a1a6', background: isActive(href) ? 'rgba(255,255,255,0.14)' : 'transparent', fontWeight: 500 }}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0">
        {DISCORD_URL && (
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join our Discord"
            className="flex items-center gap-1.5 text-[13px] font-medium text-white px-3 py-1.5 rounded-full"
            style={{ background: '#5865F2' }}
          >
            <MessagesSquare size={15} />
            <span className="hidden sm:inline">Discord</span>
          </a>
        )}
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
      </div>
    </nav>
  );
}
