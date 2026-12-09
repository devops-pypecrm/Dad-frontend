import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRightLeft, BookOpenCheck, Lightbulb, PhoneCall, Sparkles, Target, TrendingDown, TrendingUp, Zap } from "lucide-react";
import { getOverview, getRecommendations, type Recommendation } from "@/services/aiInsightsService";
import { cn } from "@/lib/utils";
import { AiBadge, Bullets, ErrorBox, Glass, Metric, PanelTitle, Shimmer, Thinking } from "./kit";
import { fmtNum, pretty, useRange } from "./range";

const REC_ICON: Record<Recommendation["type"], typeof Zap> = {
  reassign: ArrowRightLeft, follow_up: PhoneCall, stuck_deal: Target, training: BookOpenCheck, source: TrendingUp, other: Lightbulb,
};
const PRIORITY = { high: "border-rose-400/40 text-rose-200 bg-rose-500/10", medium: "border-amber-400/40 text-amber-200 bg-amber-500/10", low: "border-sky-400/40 text-sky-200 bg-sky-500/10" };

export function RecommendationsPanel({ startDate, endDate }: { startDate: string; endDate: string }) {
  const qc = useQueryClient();
  const key = ["ai-insights", "recs", startDate, endDate];
  const recs = useQuery({ queryKey: key, queryFn: () => getRecommendations({ startDate, endDate }), staleTime: 10 * 60 * 1000 });
  const refresh = async () => { qc.setQueryData(key, await getRecommendations({ startDate, endDate, refresh: true })); };
  return (
    <Glass>
      <PanelTitle icon={<Zap className="h-4 w-4 text-amber-300" />} right={<AiBadge via={recs.data?.aiProvider} onRefresh={refresh} refreshing={recs.isFetching} />}>
        Smart recommendations
      </PanelTitle>
      {recs.isLoading ? <div className="space-y-2">{[0, 1, 2].map((i) => <Shimmer key={i} className="h-16" />)}</div>
        : recs.isError ? <p className="text-sm text-rose-300">Could not load recommendations.</p>
        : (recs.data?.recommendations.length ?? 0) === 0 ? <p className="text-sm text-slate-500">No actions needed right now.</p>
        : (
          <div className="space-y-2.5">
            {recs.data!.recommendations.map((r, i) => {
              const Icon = REC_ICON[r.type] || Lightbulb;
              return (
                <div key={i} className="group flex gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-violet-400/30 hover:bg-violet-500/[0.04]">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-violet-100"><Icon className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-slate-100">{r.title}</p>
                      <span className={cn("rounded-full border px-2 py-px text-[10px] uppercase tracking-wide", PRIORITY[r.priority] || PRIORITY.low)}>{r.priority}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-slate-400">{r.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
    </Glass>
  );
}

export default function OverviewPage() {
  const { startDate, endDate } = useRange();
  const qc = useQueryClient();
  const key = ["ai-insights", "overview", startDate, endDate];
  const ov = useQuery({ queryKey: key, queryFn: () => getOverview({ startDate, endDate }), staleTime: 10 * 60 * 1000 });
  const refresh = async () => { qc.setQueryData(key, await getOverview({ startDate, endDate, refresh: true })); };

  if (ov.isLoading) return <Thinking />;
  if (ov.isError || !ov.data) return <ErrorBox />;
  const d = ov.data, c = d.current, p = d.previous;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Glass className="relative overflow-hidden border-violet-400/20 bg-gradient-to-br from-violet-600/15 via-white/[0.03] to-cyan-500/10">
        <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-3">
            <Sparkles className="mt-1 h-5 w-5 shrink-0 text-violet-300" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-violet-300/80">AI summary · {d.range}</p>
              <p className="mt-1 text-lg font-medium leading-snug text-white sm:text-xl">{d.analysis.headline}</p>
            </div>
          </div>
          <AiBadge via={d.aiProvider} onRefresh={refresh} refreshing={ov.isFetching} />
        </div>
      </Glass>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="New leads" value={c.newLeads} prev={p.newLeads} />
        <Metric label="Leads won" value={c.leadsWon} prev={p.leadsWon} />
        <Metric label="Conversion" value={c.conversionRate} prev={p.conversionRate} suffix="%" />
        <Metric label="Revenue won" value={c.revenueWon} prev={p.revenueWon} />
        <Metric label="Calls" value={c.calls} prev={p.calls} />
        <Metric label="Connected calls" value={c.connectedCalls} prev={p.connectedCalls} />
        <Metric label="Talk time (min)" value={c.talkMinutes} prev={p.talkMinutes} />
        <Metric label="Overdue follow-ups" value={d.overdueFollowUps} invert />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Glass><PanelTitle icon={<TrendingUp className="h-4 w-4 text-emerald-400" />}>Going well</PanelTitle><Bullets items={d.analysis.goingWell} tone="good" /></Glass>
        <Glass><PanelTitle icon={<TrendingDown className="h-4 w-4 text-rose-400" />}>Dropping</PanelTitle><Bullets items={d.analysis.dropping} tone="bad" /></Glass>
        <Glass><PanelTitle icon={<Lightbulb className="h-4 w-4 text-cyan-300" />}>Why</PanelTitle><Bullets items={d.analysis.why} tone="why" /></Glass>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Glass className="xl:col-span-3">
          <PanelTitle>Leads and wins per day</PanelTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.trend} margin={{ left: -18, right: 6, top: 6 }}>
                <defs>
                  <linearGradient id="aiLeads" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
                  <linearGradient id="aiWon" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,.08)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: "#64748b", fontSize: 11 }} tickFormatter={(v: string) => v.slice(5)} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "#0b1022", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, fontSize: 12 }} labelStyle={{ color: "#cbd5e1" }} />
                <Area type="monotone" dataKey="leads" name="New leads" stroke="#a78bfa" strokeWidth={2} fill="url(#aiLeads)" />
                <Area type="monotone" dataKey="won" name="Won" stroke="#22d3ee" strokeWidth={2} fill="url(#aiWon)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Glass>
        <Glass className="xl:col-span-2">
          <PanelTitle>Lead sources</PanelTitle>
          <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {d.sources.slice(0, 10).map((s) => {
              const max = d.sources[0]?.leads || 1;
              return (
                <div key={s.source}>
                  <div className="flex justify-between text-xs"><span className="text-slate-300">{pretty(s.source)}</span><span className="text-slate-400">{fmtNum(s.leads)} leads · <span className="text-cyan-300">{s.conversionRate}%</span> won</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/5"><div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${Math.max(3, (s.leads / max) * 100)}%` }} /></div>
                </div>
              );
            })}
            {!d.sources.length && <p className="text-sm text-slate-500">No leads in this period.</p>}
          </div>
        </Glass>
      </div>

      <RecommendationsPanel startDate={startDate} endDate={endDate} />
    </div>
  );
}
