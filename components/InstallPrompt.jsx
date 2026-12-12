import { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';

const KEY = 'flixbase:install:until';
const SNOOZE_DAYS = 14;

export default function InstallPrompt() {
  const [evt, setEvt] = useState(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
    if (standalone) return;
    try { if (Number(localStorage.getItem(KEY) || 0) > Date.now()) return; } catch {}

    let timer;
    const reveal = () => { timer = setTimeout(() => setShow(true), 20000); };
    const onPrompt = (e) => { e.preventDefault(); setEvt(e); reveal(); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    if (isIos) { setIos(true); reveal(); }
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); clearTimeout(timer); };
  }, []);

  const close = () => {
    setShow(false);
    try { localStorage.setItem(KEY, String(Date.now() + SNOOZE_DAYS * 864e5)); } catch {}
  };
  const install = async () => {
    if (!evt) return;
    evt.prompt();
    try { await evt.userChoice; } catch {}
    close();
  };

  if (!show || (!evt && !ios)) return null;
  return (
    <div className="fixed left-3 right-3 bottom-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[360px] z-[90] rounded-2xl p-4 flex items-start gap-3"
      style={{ background: 'rgba(28,28,30,0.95)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 50px rgba(0,0,0,0.55)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
      <img src="/icons/icon-192.png" alt="" width="44" height="44" className="rounded-xl flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-white text-[14px] font-semibold">Add FlixBase to your home screen</p>
        <p className="text-[12.5px] mt-0.5" style={{ color: '#a1a1a6' }}>
          {ios ? 'Tap the Share icon, then "Add to Home Screen". Opens like an app.' : 'Opens like an app, with no browser bar and no typing the address.'}
        </p>
        {!ios && (
          <button type="button" onClick={install} className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold text-white" style={{ background: '#e50914' }}>
            <Download size={14} /> Install
          </button>
        )}
      </div>
      <button type="button" onClick={close} aria-label="Close" className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)', color: '#a1a1a6' }}>
        <X size={14} />
      </button>
    </div>
  );
}
