import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { BrainCircuit, RefreshCw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRESETS, TABS, fmtNum, useRange } from "./range";

/* ──────────────────────────────────────────────────────────────────────────
 * AI Insights visual system. Scoped to this module only: a deep-space canvas,
 * glass panels, violet→cyan accents. Nothing here leaks into the rest of the app.
 * ────────────────────────────────────────────────────────────────────────── */


export function AiInsightsLayout() {
  const { preset, startDate, endDate, setPreset, setCustom, search } = useRange();
  return (
    <div className="ai-world relative min-h-screen overflow-hidden bg-[#060914] font-poppins text-slate-200">
      {/* ambient light + grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/4 h-[28rem] w-[28rem] rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 h-[24rem] w-[24rem] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(148,163,184,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.5)_1px,transparent_1px)] [background-size:44px_44px]" />
      </div>

      <div className="relative space-y-6 p-4 sm:p-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 shadow-[0_0_30px_-4px_rgba(139,92,246,.8)]">
              <BrainCircuit className="h-6 w-6 text-white" strokeWidth={1.6} />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 ring-2 ring-[#060914]" />
            </div>
            <div>
              <h1 className="bg-gradient-to-r from-white via-violet-200 to-cyan-200 bg-clip-text text-xl font-semibold tracking-tight text-transparent sm:text-2xl">AI Insights</h1>
              <p className="text-[12px] text-slate-400 sm:text-[13px]">Your CRM data, read and explained by AI.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
              {PRESETS.map((p) => (
                <button key={p.key} onClick={() => setPreset(p.key)}
                  className={cn("rounded-lg px-2.5 py-1 text-xs transition", preset === p.key ? "bg-gradient-to-r from-violet-500/80 to-cyan-500/70 text-white shadow" : "text-slate-400 hover:text-white")}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1 text-xs">
              <input type="date" value={startDate} max={endDate} onChange={(e) => e.target.value && setCustom(e.target.value, endDate)} className="bg-transparent text-slate-200 [color-scheme:dark] focus:outline-none" />
              <span className="text-slate-500">→</span>
              <input type="date" value={endDate} min={startDate} onChange={(e) => e.target.value && setCustom(startDate, e.target.value)} className="bg-transparent text-slate-200 [color-scheme:dark] focus:outline-none" />
            </div>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-white/10 pb-px">
          {TABS.map((t) => (
            <NavLink key={t.to} to={{ pathname: t.to, search }}
              className={({ isActive }) => cn("relative flex shrink-0 items-center gap-2 px-3.5 py-2.5 text-sm transition",
                isActive ? "text-white after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-gradient-to-r after:from-violet-400 after:to-cyan-300" : "text-slate-400 hover:text-slate-200")}>
              <t.icon className="h-4 w-4" strokeWidth={1.6} />{t.label}
            </NavLink>
          ))}
        </nav>

        <Outlet />
      </div>
    </div>
  );
}

export function Glass({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-white/10 bg-white/[0.035] p-4 shadow-[0_1px_0_0_rgba(255,255,255,.05)_inset] backdrop-blur-xl sm:p-5", className)}>{children}</div>;
}

export function PanelTitle({ icon, children, right }: { icon?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-sm font-medium tracking-tight text-slate-100">{icon}{children}</h2>
      {right}
    </div>
  );
}

/** "AI generated · via Gemini" chip + refresh button. */
export function AiBadge({ via, onRefresh, refreshing }: { via: string | null | undefined; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px]",
        via ? "border-violet-400/30 bg-violet-500/10 text-violet-200" : "border-amber-400/30 bg-amber-500/10 text-amber-200")}>
        <Sparkles className="h-3 w-3" />{via ? `AI · ${via}` : "Rule-based (AI unavailable)"}
      </span>
      {onRefresh && (
        <button onClick={onRefresh} disabled={refreshing} title="Re-run the analysis" className="rounded-full border border-white/10 p-1.5 text-slate-400 transition hover:text-white disabled:opacity-50">
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
        </button>
      )}
    </div>
  );
}

export function Metric({ label, value, prev, suffix, invert }: { label: string; value: number; prev?: number; suffix?: string; invert?: boolean }) {
  const delta = prev === undefined ? null : prev ? Math.round(((value - prev) / prev) * 100) : value ? 100 : 0;
  const good = delta !== null && (invert ? delta < 0 : delta > 0);
  const bad = delta !== null && (invert ? delta > 0 : delta < 0);
  return (
    <Glass className="p-4 sm:p-4">
      <p className="text-[11px] uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-white">{fmtNum(value)}{suffix}</p>
      {delta !== null && (
        <p className={cn("mt-0.5 text-xs", good ? "text-emerald-400" : bad ? "text-rose-400" : "text-slate-500")}>
          {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {Math.abs(delta)}% <span className="text-slate-500">vs previous ({fmtNum(prev!)})</span>
        </p>
      )}
    </Glass>
  );
}


export function Shimmer({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl border border-white/5 bg-gradient-to-r from-white/[0.03] via-white/[0.07] to-white/[0.03]", className)} />;
}

export function Thinking({ text = "AI is reading your CRM data…" }: { text?: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-violet-200"><Sparkles className="h-4 w-4 animate-pulse" />{text}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-24" />)}</div>
      <Shimmer className="h-64" />
    </div>
  );
}

export function ErrorBox({ message }: { message?: string }) {
  return <Glass className="border-rose-500/30 bg-rose-500/5 text-sm text-rose-200">{message || "Could not load this analysis. Please try again."}</Glass>;
}

export function Bullets({ items, tone }: { items: string[]; tone: "good" | "bad" | "why" }) {
  const dot = tone === "good" ? "bg-emerald-400" : tone === "bad" ? "bg-rose-400" : "bg-cyan-300";
  if (!items?.length) return <p className="text-sm text-slate-500">Nothing notable.</p>;
  return (
    <ul className="space-y-2">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-slate-300">
          <span className={cn("mt-2 h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_8px_currentColor]", dot)} />{t}
        </li>
      ))}
    </ul>
  );
}
