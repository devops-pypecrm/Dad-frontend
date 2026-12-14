import { useEffect, useRef } from 'react';
import { useChristmasTheme } from '@/hooks/useChristmasTheme';

/**
 * Mounted once at the app root. When a super admin enables the Christmas theme it
 *  - adds the `xmas` class to <html> (the CSS override layer in index.css keys off it),
 *  - draws a string of twinkling lights along the top edge and a light snowfall.
 * Everything is pointer-events: none and the snow pauses when the tab is hidden or the user prefers reduced motion.
 */
function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0;
    const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.6, v: Math.random() * 0.5 + 0.25, p: Math.random() * 6.28 }));
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(110,150,165,.45)'; ctx.lineWidth = 0.6;
      for (const f of flakes) {
        if (!reduce) { f.y += f.v / H * 2.2; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } }
        const x = f.x * W + Math.sin(t / 1600 + f.p) * 14;
        ctx.beginPath(); ctx.arc(x, f.y * H, f.r, 0, 6.2832); ctx.fill(); ctx.stroke();
      }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    resize(); raf = requestAnimationFrame(draw);
    window.addEventListener('resize', resize); document.addEventListener('visibilitychange', onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 z-[60] h-screen w-screen pointer-events-none" />;
}

function Lights() {
  const colors = ['#fde047', '#f87171', '#4ade80', '#60a5fa'];
  return (
    <div aria-hidden="true" className="xmas-lights fixed inset-x-0 top-0 z-[61] flex justify-between px-2 pointer-events-none">
      {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ background: colors[i % 4], color: colors[i % 4], animationDelay: `${(i % 6) * 0.35}s` }} />)}
    </div>
  );
}

export default function ChristmasEffects() {
  const on = useChristmasTheme();
  useEffect(() => {
    document.documentElement.classList.toggle('xmas', on);
    return () => document.documentElement.classList.remove('xmas');
  }, [on]);
  if (!on) return null;
  return <><Snow /><Lights /></>;
}
