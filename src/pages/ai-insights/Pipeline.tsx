import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Hourglass, Lightbulb, Rocket, Snowflake } from "lucide-react";
import { getPipeline } from "@/services/aiInsightsService";
import { AiBadge, Bullets, ErrorBox, Glass, PanelTitle, Thinking } from "./kit";
import { fmtNum, pretty, useRange } from "./range";

export default function PipelinePage() {
  const { startDate, endDate } = useRange();
  const qc = useQueryClient();
  const key = ["ai-insights", "pipeline", startDate, endDate];
  const pl = useQuery({ queryKey: key, queryFn: () => getPipeline({ startDate, endDate }), staleTime: 10 * 60 * 1000 });
  const refresh = async () => { qc.setQueryData(key, await getPipeline({ startDate, endDate, refresh: true })); };

  if (pl.isLoading) return <Thinking text="AI is scanning your pipeline…" />;
  if (pl.isError || !pl.data) return <ErrorBox />;
  const d = pl.data;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid gap-4 lg:grid-cols-3">
        <Glass className="lg:col-span-2 border-violet-400/20 bg-gradient-to-br from-violet-600/10 via-white/[0.03] to-cyan-500/5">
          <PanelTitle icon={<Lightbulb className="h-4 w-4 text-cyan-300" />} right={<AiBadge via={d.aiProvider} onRefresh={refresh} refreshing={pl.isFetching} />}>What the AI sees</PanelTitle>
          <p className="mb-3 text-[15px] leading-relaxed text-slate-100">{d.analysis.summary}</p>
          <Bullets items={d.analysis.notes} tone="why" />
        </Glass>
        <div className="grid gap-4">
          <Glass className="p-4 sm:p-4"><p className="text-[11px] uppercase tracking-wider text-slate-400">Stuck deals ({d.staleDays}+ days)</p><p className="mt-1 text-3xl font-semibold text-amber-300">{fmtNum(d.stuckDealsTotal)}</p></Glass>
          <Glass className="p-4 sm:p-4"><p className="text-[11px] uppercase tracking-wider text-slate-400">Leads with no contact ({d.idleDays}+ days)</p><p className="mt-1 text-3xl font-semibold text-rose-300">{fmtNum(d.idleLeadsTotal)}</p></Glass>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Glass>
          <PanelTitle icon={<Hourglass className="h-4 w-4 text-amber-300" />}>Stuck deals (largest first)</PanelTitle>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {d.stuckDeals.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
                <div className="min-w-0">
                  <Link to={`/opportunities/${o.id}`} className="block truncate text-sm text-slate-100 hover:text-violet-200">{o.name}</Link>
                  <p className="text-[12px] text-slate-500">{pretty(o.stage)} · {o.owner}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm text-white">{fmtNum(o.amount)}</p>
                  <p className="text-[11px] text-amber-300">{o.daysIdle} days idle</p>
                </div>
              </div>
            ))}
            {!d.stuckDeals.length && <p className="text-sm text-slate-500">No stuck deals. Nice.</p>}
          </div>
        </Glass>
        <Glass>
          <PanelTitle icon={<Snowflake className="h-4 w-4 text-sky-300" />}>Leads waiting for a follow-up</PanelTitle>
          <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
            {d.idleLeads.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
                <div className="min-w-0">
                  <Link to={`/leads/${l.id}`} className="block truncate text-sm text-slate-100 hover:text-violet-200">{l.name}</Link>
                  <p className="text-[12px] text-slate-500">{pretty(l.status)} · {pretty(l.source)} · {l.owner}</p>
                </div>
                <p className="shrink-0 text-[12px] text-rose-300">{l.daysSinceContact ?? "?"} days</p>
              </div>
            ))}
            {!d.idleLeads.length && <p className="text-sm text-slate-500">Every lead has been contacted recently.</p>}
          </div>
        </Glass>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Glass>
          <PanelTitle icon={<Rocket className="h-4 w-4 text-emerald-300" />}>Best-converting sources</PanelTitle>
          <div className="space-y-2.5">
            {d.bestSources.map((s) => (
              <div key={s.source}>
                <div className="flex justify-between text-xs"><span className="text-slate-300">{pretty(s.source)}</span><span className="text-emerald-300">{s.conversionRate}% <span className="text-slate-500">({s.won}/{fmtNum(s.leads)})</span></span></div>
                <div className="mt-1 h-1.5 rounded-full bg-white/5"><div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${Math.max(3, Math.min(100, s.conversionRate * 3))}%` }} /></div>
              </div>
            ))}
            {!d.bestSources.length && <p className="text-sm text-slate-500">Not enough leads per source in this period (needs 10+).</p>}
          </div>
        </Glass>
        <Glass>
          <PanelTitle>Open pipeline by stage</PanelTitle>
          <div className="space-y-2">
            {d.openPipeline.map((s) => (
              <div key={s.stage} className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2 text-sm">
                <span className="text-slate-300">{pretty(s.stage)}</span>
                <span className="text-slate-400">{fmtNum(s.deals)} deals · <span className="text-white">{fmtNum(s.value)}</span></span>
              </div>
            ))}
            {!d.openPipeline.length && <p className="text-sm text-slate-500">No open deals.</p>}
          </div>
        </Glass>
      </div>
    </div>
  );
}
