import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, HeartHandshake, Trophy } from "lucide-react";
import { getTeam } from "@/services/aiInsightsService";
import { cn } from "@/lib/utils";
import { AiBadge, ErrorBox, Glass, PanelTitle, Thinking } from "./kit";
import { fmtNum, useRange } from "./range";

const resp = (m: number | null) => (m === null ? "—" : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`);

export default function TeamPage() {
  const { startDate, endDate } = useRange();
  const qc = useQueryClient();
  const key = ["ai-insights", "team", startDate, endDate];
  const t = useQuery({ queryKey: key, queryFn: () => getTeam({ startDate, endDate }), staleTime: 10 * 60 * 1000 });
  const refresh = async () => { qc.setQueryData(key, await getTeam({ startDate, endDate, refresh: true })); };

  if (t.isLoading) return <Thinking text="AI is reviewing your team…" />;
  if (t.isError || !t.data) return <ErrorBox />;
  const d = t.data;
  const maxScore = Math.max(1, ...d.members.map((m) => m.score));

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Glass className="border-violet-400/20 bg-gradient-to-br from-violet-600/10 via-white/[0.03] to-cyan-500/5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-base leading-relaxed text-slate-100">{d.analysis.summary}</p>
          <AiBadge via={d.aiProvider} onRefresh={refresh} refreshing={t.isFetching} />
        </div>
      </Glass>

      <div className="grid gap-4 lg:grid-cols-2">
        <Glass>
          <PanelTitle icon={<Trophy className="h-4 w-4 text-amber-300" />}>Top performers</PanelTitle>
          <div className="space-y-2.5">
            {d.analysis.topPerformers.map((p, i) => (
              <div key={i} className="flex gap-3 rounded-xl border border-amber-300/10 bg-amber-400/[0.04] p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-sm font-semibold text-black">{i + 1}</div>
                <div><p className="text-sm font-medium text-white">{p.name}</p><p className="text-[13px] text-slate-400">{p.why}</p></div>
              </div>
            ))}
            {!d.analysis.topPerformers.length && <p className="text-sm text-slate-500">No standout performers in this period.</p>}
          </div>
        </Glass>
        <Glass>
          <PanelTitle icon={<HeartHandshake className="h-4 w-4 text-cyan-300" />}>Needs support</PanelTitle>
          <div className="space-y-2.5">
            {d.analysis.needsSupport.map((p, i) => (
              <div key={i} className="rounded-xl border border-cyan-300/10 bg-cyan-400/[0.04] p-3">
                <p className="text-sm font-medium text-white">{p.name}</p>
                <p className="text-[13px] text-slate-400">{p.why}</p>
                <p className="mt-1 text-[13px] text-cyan-200">→ {p.suggestion}</p>
              </div>
            ))}
            {!d.analysis.needsSupport.length && <p className="text-sm text-slate-500">Nobody stands out as needing help.</p>}
          </div>
        </Glass>
      </div>

      <Glass>
        <PanelTitle icon={<Award className="h-4 w-4 text-violet-300" />}>Ranking</PanelTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-3 font-normal">#</th><th className="py-2 pr-3 font-normal">Name</th><th className="py-2 pr-3 font-normal">Score</th>
                <th className="py-2 pr-3 text-right font-normal">Leads</th><th className="py-2 pr-3 text-right font-normal">Won</th><th className="py-2 pr-3 text-right font-normal">Conv.</th>
                <th className="py-2 pr-3 text-right font-normal">Calls</th><th className="py-2 pr-3 text-right font-normal">Connected</th><th className="py-2 pr-3 text-right font-normal">Talk</th>
                <th className="py-2 pr-3 text-right font-normal">Follow-ups</th><th className="py-2 pr-3 text-right font-normal">Overdue</th><th className="py-2 text-right font-normal">First response</th>
              </tr>
            </thead>
            <tbody>
              {d.members.map((m, i) => (
                <tr key={m.userId} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-3 text-slate-500">{i + 1}</td>
                  <td className="py-2.5 pr-3"><p className="text-slate-100">{m.name}</p><p className="text-[11px] text-slate-500">{m.role.replace(/_/g, " ")}</p></td>
                  <td className="w-36 py-2.5 pr-3"><div className="h-1.5 rounded-full bg-white/5"><div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${Math.max(4, (m.score / maxScore) * 100)}%` }} /></div></td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{fmtNum(m.leadsHandled)}</td>
                  <td className="py-2.5 pr-3 text-right font-medium text-emerald-300">{m.won}</td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{m.conversionRate}%</td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{fmtNum(m.calls)}</td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{fmtNum(m.connectedCalls)}</td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{fmtNum(m.talkMinutes)}m</td>
                  <td className="py-2.5 pr-3 text-right text-slate-300">{m.followUpsDone}</td>
                  <td className={cn("py-2.5 pr-3 text-right", m.overdueFollowUps ? "text-rose-300" : "text-slate-500")}>{m.overdueFollowUps}</td>
                  <td className="py-2.5 text-right text-slate-300">{resp(m.medianResponseMins)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!d.members.length && <p className="py-8 text-center text-sm text-slate-500">No team activity in this period.</p>}
        </div>
        <p className="mt-3 text-[11px] text-slate-500">Score weighs wins most, then connected calls, follow-ups done and talk time; overdue follow-ups lower it. First response = median time from a lead arriving to its owner's first call or message.</p>
      </Glass>
    </div>
  );
}
