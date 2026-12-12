import { useState } from 'react';
import { Share2, Link2, Check } from 'lucide-react';

export default function ShareButton({ title, url }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = `Watch ${title} free on FlixBase`;

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    setOpen((o) => !o);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  const chip = 'inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium text-white';
  return (
    <div className="relative inline-block">
      <button type="button" onClick={share} className={chip} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <Share2 size={15} /> Share
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 z-20 w-48 rounded-2xl p-1.5"
          style={{ background: 'rgba(28,28,30,0.96)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 16px 40px rgba(0,0,0,0.5)' }}>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer"
            onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] text-white hover:bg-white/10">
            <span className="w-2 h-2 rounded-full" style={{ background: '#25D366' }} /> WhatsApp
          </a>
          <button type="button" onClick={copy} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] text-white hover:bg-white/10 text-left">
            {copied ? <Check size={14} /> : <Link2 size={14} />} {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      )}
    </div>
  );
}
