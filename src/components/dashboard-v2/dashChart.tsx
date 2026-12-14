import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

/** Title row used by every chart card: title on the left, optional pill chip + round arrow button on the right. */
export function ChartHead({ title, icon, chip, to }: { title: string; icon?: ReactNode; chip?: string; to?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 font-poppins text-lg font-medium text-foreground">
        {icon}
        {title}
      </h3>
      <div className="flex items-center gap-2">
        {chip && <span className="dash-pill">{chip}</span>}
        {to && (
          <Link to={to} aria-label={`Open ${title}`} className="dash-round-btn">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}

interface TipItem { name?: string; value?: number | string; color?: string; payload?: Record<string, unknown> }

/** Dark floating tooltip like the reference's "$2,456.00 +16%" bubble. */
export function GlassTip({
  active, payload, label, format,
}: {
  active?: boolean;
  payload?: TipItem[];
  label?: string | number;
  format?: (value: number, item: TipItem) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl bg-[#14141f]/95 px-3.5 py-2.5 font-poppins text-white shadow-2xl ring-1 ring-white/10 backdrop-blur">
      {label !== undefined && label !== "" && <p className="mb-1 text-[11px] text-white/60">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
          {format ? format(Number(p.value), p) : `${p.value}`}
          {p.name && <span className="text-[11px] font-normal text-white/60">{p.name}</span>}
        </p>
      ))}
    </div>
  );
}

/** Gradient defs for the soft rounded bars: muted violet by default, vivid violet for the highlighted bar. */
export function BarGradients() {
  return (
    <defs>
      <linearGradient id="dashBarOff" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.5} />
        <stop offset="100%" stopColor="#7c6bd6" stopOpacity={0.28} />
      </linearGradient>
      <linearGradient id="dashBarOn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e4d9ff" />
        <stop offset="100%" stopColor="#a78bfa" />
      </linearGradient>
    </defs>
  );
}
