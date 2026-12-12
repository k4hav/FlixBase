import Head from 'next/head';
import Link from 'next/link';

const LINES = [
  'We looked everywhere. Even under the couch.',
  'This page left without telling anyone. Typical.',
  'Error 404: the plot twist is that there is no page.',
  'You found the one thing we do not host: this page.',
];

export default function NotFound() {
  const line = LINES[new Date().getDate() % LINES.length];
  return (
    <>
      <Head>
        <title>Page not found | FlixBase</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main className="min-h-screen flex items-center justify-center px-6 text-center bg-deep">
        <div>
          <p className="font-brand leading-none select-none" style={{ fontSize: 'clamp(5rem, 22vw, 11rem)', color: '#e50914', textShadow: '0 0 60px rgba(229,9,20,0.35)' }}>404</p>
          <h1 className="text-white text-xl sm:text-2xl font-semibold mt-2">Nothing playing here</h1>
          <p className="mt-2 text-[15px] max-w-md mx-auto" style={{ color: '#a1a1a6' }}>{line}</p>
          <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
            <Link href="/" className="px-6 py-2.5 rounded-full text-[15px] font-semibold" style={{ background: '#fff', color: '#000' }}>Back to home</Link>
            <Link href="/contact" className="px-6 py-2.5 rounded-full text-[15px] font-semibold text-white" style={{ background: 'rgba(255,255,255,0.14)' }}>Report a broken link</Link>
          </div>
        </div>
      </main>
    </>
  );
}
