import { type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { WA } from '@/components/WhatsApp/inbox/wa';

/** WhatsApp Web look: teal band on top, light panel, white cards. */
export function WaPage({ title, subtitle, children, wide }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  const w = wide ? 'max-w-5xl' : 'max-w-3xl';
  return (
    <div className="h-full overflow-y-auto" style={{ background: WA.panel, fontFamily: WA.font, color: WA.text }}>
      <div style={{ background: WA.green }} className="h-36 w-full">
        <div className={`mx-auto ${w} px-4 pt-8 sm:px-6`}>
          <h1 className="text-2xl font-semibold text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
        </div>
      </div>
      <div className={`mx-auto -mt-14 ${w} space-y-4 px-4 pb-10 sm:px-6`}>{children}</div>
    </div>
  );
}

export function WaCard({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg p-5 shadow-sm" style={{ background: WA.header, border: `1px solid ${WA.line}` }}>
      {title && <h2 className="text-base font-medium" style={{ color: WA.green }}>{title}</h2>}
      {hint && <p className="mb-3 mt-0.5 text-sm" style={{ color: WA.sub }}>{hint}</p>}
      {children}
    </section>
  );
}

export function WaButton({ busy, variant = 'solid', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; variant?: 'solid' | 'ghost' }) {
  const solid = variant === 'solid';
  return (
    <button
      {...p}
      disabled={p.disabled || busy}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition disabled:opacity-50 ${p.className || ''}`}
      style={solid ? { background: WA.unread, color: '#fff' } : { border: `1px solid ${WA.line}`, color: WA.text }}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  );
}

const field = { background: WA.panel, border: `1px solid ${WA.line}`, color: WA.text } as const;
export const WaInput = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`w-full rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#25D366]/40 ${p.className || ''}`} style={field} />;
export const WaTextarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`w-full rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#25D366]/40 ${p.className || ''}`} style={field} />;
export const WaLabel = ({ children }: { children: ReactNode }) => <label className="mb-1 block text-xs font-medium" style={{ color: WA.sub }}>{children}</label>;

export function WaSwitch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className="relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50" style={{ background: checked ? WA.unread : WA.icon }}>
      <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all" style={{ left: checked ? 22 : 2 }} />
    </button>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const ch = (name || '?').replace(/^\+/, '').trim().charAt(0).toUpperCase() || '?';
  return <div className="flex shrink-0 items-center justify-center rounded-full font-medium text-white" style={{ width: size, height: size, background: WA.icon, fontSize: size / 2.3 }}>{ch}</div>;
}
