import { useEffect, useRef } from 'react';
import { useChristmasTheme } from '@/hooks/useChristmasTheme';

/**
 * Mounted once at the app root. When a super admin enables the Christmas theme it
 *  - adds the `xmas` class to <html> (the CSS override layer in index.css keys off it),
 *  - draws a string of twinkling lights along the top edge and a light snowfall.
 * Everything is pointer-events: none and the snow pauses when the tab is hidden or the user prefers reduced motion.
 */
/** Pre-renders one snowflake design onto a small canvas (6-fold symmetry). */
function flakeSprite(kind: number): HTMLCanvasElement {
  const S = 72, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.translate(S / 2, S / 2);
  g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(90,140,170,.75)'; g.shadowBlur = 3;     // soft blue edge so flakes read on light pages too
  const R = 28;
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate((i * Math.PI) / 3);
    g.lineWidth = kind === 2 ? 1.6 : 2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
    if (kind === 0) {            // classic: two V branches per arm
      g.lineWidth = 1.5;
      for (const [y, l] of [[-12, 9], [-20, 6]] as const) { g.beginPath(); g.moveTo(-l, y - l); g.lineTo(0, y); g.lineTo(l, y - l); g.stroke(); }
    } else if (kind === 1) {     // star with crossbars and tip dots
      g.lineWidth = 1.6;
      for (const [y, l] of [[-10, 7], [-18, 5]] as const) { g.beginPath(); g.moveTo(-l, y); g.lineTo(l, y); g.stroke(); }
      g.beginPath(); g.arc(0, -R - 1, 2.2, 0, 6.2832); g.fill();
    } else if (kind === 2) {     // plate: hexagon rim with inner spokes
      g.beginPath(); g.moveTo(0, -17); g.lineTo(Math.sin(Math.PI / 3) * 17, -8.5); g.stroke();
      g.beginPath(); g.moveTo(0, -R); g.lineTo(-4, -R + 6); g.moveTo(0, -R); g.lineTo(4, -R + 6); g.stroke();
    } else {                     // fern: angled side branches
      g.lineWidth = 1.5;
      for (const y of [-8, -15, -22]) { g.beginPath(); g.moveTo(0, y); g.lineTo(-8, y - 7); g.moveTo(0, y); g.lineTo(8, y - 7); g.stroke(); }
    }
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, kind === 2 ? 3.4 : 2.4, 0, 6.2832); g.fill();
  return c;
}

function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sprites = [0, 1, 2, 3].map(flakeSprite);
    let W = 0, H = 0, raf = 0, last = performance.now();
    const flakes = Array.from({ length: 9 }, () => ({
      x: Math.random(), y: Math.random(), size: 12 + Math.random() * 20, v: 18 + Math.random() * 26,
      p: Math.random() * 6.28, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.9, kind: (Math.random() * 4) | 0, a: 0.7 + Math.random() * 0.3,
    }));
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        if (!reduce) { f.y += (f.v * dt) / H; f.rot += f.spin * dt; if (f.y > 1.04) { f.y = -0.04; f.x = Math.random(); } }
        const x = f.x * W + Math.sin(t / 1800 + f.p) * 16, y = f.y * H;
        ctx.save(); ctx.globalAlpha = f.a; ctx.translate(x, y); ctx.rotate(f.rot);
        ctx.drawImage(sprites[f.kind], -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onVis = () => { cancelAnimationFrame(raf); last = performance.now(); if (!document.hidden) raf = requestAnimationFrame(draw); };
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
