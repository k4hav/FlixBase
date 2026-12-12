import { useEffect, useState } from 'react';
import { X, MessagesSquare } from 'lucide-react';
import { DISCORD_URL } from '../lib/discord';

const KEY = 'fb_discord_popup';
const SNOOZE_DAYS = 7;
const DELAY_MS = 4000;

export default function DiscordPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!DISCORD_URL) return;
    try {
      const until = Number(localStorage.getItem(KEY) || 0);
      if (until > Date.now()) return;
    } catch {}
    const t = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  const close = (days = SNOOZE_DAYS) => {
    setOpen(false);
    try { localStorage.setItem(KEY, String(Date.now() + days * 864e5)); } catch {}
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open || !DISCORD_URL) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center px-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
      onClick={() => close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Join the FlixBase Discord"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[400px] rounded-[22px] p-7 text-center"
        style={{ background: 'rgba(28,28,30,0.92)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 30px 80px rgba(0,0,0,0.6)' }}
      >
        <button
          onClick={() => close()}
          aria-label="Close"
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.08)', color: '#a1a1a6' }}
        >
          <X size={16} />
        </button>

        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: '#5865F2' }}>
          <MessagesSquare size={28} color="#fff" />
        </div>
        <h2 className="text-white text-[20px] font-semibold">Join the Useless Project Lab </h2>
        <p className="mt-2 text-[14px] leading-relaxed" style={{ color: '#a1a1a6' }}>
          Report a broken server, share ideas, or just say hi. I fix bugs the same way Claude made them: with zero knowledge.
        </p>

        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => close(30)}
          className="mt-5 block w-full rounded-full py-3 text-[14px] font-semibold text-white"
          style={{ background: '#5865F2' }}
        >
          Join the server
        </a>
        <button onClick={() => close()} className="mt-3 text-[13px]" style={{ color: '#8e8e93' }}>
          Maybe later
        </button>
      </div>
    </div>
  );
}
