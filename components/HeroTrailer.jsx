import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export const youtubeId = (url) => {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
};

const post = (win, msg) => { try { win?.postMessage(JSON.stringify(msg), '*'); } catch {} };

// Muted, looping trailer behind the hero. It fades in only once YouTube reports that it is playing,
// and stays hidden if the video can't be embedded.
export default function HeroTrailer({ videoId, active = true }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.source !== ref.current?.contentWindow) return;
      let d = e.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
      if (d?.event === 'onError') setPlaying(false);
      const state = d?.event === 'onStateChange' ? d.info : d?.info?.playerState;
      if (state === 1) setPlaying(true);
      if (state === 0) post(ref.current?.contentWindow, { event: 'command', func: 'playVideo', args: [] });
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const toggleMute = () => {
    post(ref.current?.contentWindow, { event: 'command', func: muted ? 'unMute' : 'mute', args: [] });
    setMuted(!muted);
  };

  const src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&controls=0&playsinline=1&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1`;

  return (
    <>
      <div className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{
          containerType: 'size', opacity: playing && active ? 1 : 0, transition: 'opacity 0.6s ease',
          // YouTube draws its own pause button in the centre of the player; this soft hole keeps it out of sight
          WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent 0, transparent 38px, #000 86px)',
          maskImage: 'radial-gradient(circle at 50% 50%, transparent 0, transparent 38px, #000 86px)',
        }} aria-hidden="true">
        <iframe ref={ref} src={src} title="" tabIndex={-1} allow="autoplay; encrypted-media"
          onLoad={() => post(ref.current?.contentWindow, { event: 'listening', id: 1, channel: 'widget' })}
          style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', border: 0,
            width: 'max(100cqw, 177.78cqh)', height: 'max(100cqh, 56.25cqw)' }} />
      </div>
      {playing && active && (
        <button type="button" onClick={toggleMute} aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
          className="absolute bottom-5 right-5 z-10 w-9 h-9 rounded-full flex items-center justify-center text-white"
          style={{ background: 'rgba(30,30,30,0.6)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.2)' }}>
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      )}
    </>
  );
}
