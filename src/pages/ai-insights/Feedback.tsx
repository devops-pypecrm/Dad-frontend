import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Frown, Meh, MessageCircleWarning, Smile } from "lucide-react";
import { getFeedback, type Sentiment } from "@/services/aiInsightsService";
import { cn } from "@/lib/utils";
import { AiBadge, ErrorBox, Glass, PanelTitle, Thinking } from "./kit";
import { useRange } from "./range";

const TONE: Record<Sentiment, { label: string; icon: typeof Smile; text: string; bar: string; chip: string }> = {
  positive: { label: "Positive", icon: Smile, text: "text-emerald-300", bar: "bg-emerald-400", chip: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" },
  neutral: { label: "Neutral", icon: Meh, text: "text-slate-300", bar: "bg-slate-400", chip: "border-white/15 bg-white/5 text-slate-300" },
  negative: { label: "Negative", icon: Frown, text: "text-rose-300", bar: "bg-rose-400", chip: "border-rose-400/30 bg-rose-500/10 text-rose-200" },
};
const CHANNEL: Record<string, string> = { whatsapp: "WhatsApp", instagram: "Instagram", staff_note: "Staff note" };

export default function FeedbackPage() {
  const { startDate, endDate } = useRange();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Sentiment | "all">("all");
  const key = ["ai-insights", "feedback", startDate, endDate];
  const f = useQuery({ queryKey: key, queryFn: () => getFeedback({ startDate, endDate }), staleTime: 10 * 60 * 1000 });
  const refresh = async () => { qc.setQueryData(key, await getFeedback({ startDate, endDate, refresh: true })); };

  if (f.isLoading) return <Thinking text="AI is reading customer messages…" />;
  if (f.isError || !f.data) return <ErrorBox />;
  const d = f.data;
  const shown = filter === "all" ? d.messages : d.messages.filter((m) => m.sentiment === filter);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Glass className="border-violet-400/20 bg-gradient-to-br from-violet-600/10 via-white/[0.03] to-cyan-500/5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{d.total} customer messages and notes read</p>
            <p className="mt-1 text-base leading-relaxed text-slate-100">{d.summary}</p>
          </div>
          <AiBadge via={d.aiProvider} onRefresh={refresh} refreshing={f.isFetching} />
        </div>
        {d.total > 0 && (
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/5">
            {(["positive", "neutral", "negative"] as Sentiment[]).map((s) => (
              <div key={s} className={TONE[s].bar} style={{ width: `${(d.counts[s] / d.total) * 100}%` }} />
            ))}
          </div>
        )}
      </Glass>

      <div className="grid gap-4 sm:grid-cols-3">
        {(["positive", "neutral", "negative"] as Sentiment[]).map((s) => {
          const T = TONE[s];
          return (
            <Glass key={s} className="flex items-center gap-4">
              <T.icon className={cn("h-8 w-8", T.text)} strokeWidth={1.5} />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">{T.label}</p>
                <p className={cn("text-2xl font-semibold", T.text)}>{d.counts[s]}<span className="ml-1.5 text-sm font-normal text-slate-500">{d.total ? Math.round((d.counts[s] / d.total) * 100) : 0}%</span></p>
              </div>
            </Glass>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Glass>
          <PanelTitle icon={<MessageCircleWarning className="h-4 w-4 text-rose-300" />}>Recurring complaints</PanelTitle>
          <div className="space-y-2.5">
            {d.complaints.map((c, i) => (
              <div key={i} className="rounded-xl border border-rose-300/10 bg-rose-400/[0.04] p-3">
                <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-white">{c.topic}</p><span className="text-xs text-rose-300">{c.count}×</span></div>
                {c.example && <p className="mt-1 line-clamp-2 text-[13px] italic text-slate-400">“{c.example}”</p>}
              </div>
            ))}
            {!d.complaints.length && <p className="text-sm text-slate-500">No recurring complaints found.</p>}
          </div>
        </Glass>

        <Glass className="xl:col-span-2">
          <PanelTitle right={
            <div className="flex gap-1">
              {(["all", "negative", "neutral", "positive"] as const).map((s) => (
                <button key={s} onClick={() => setFilter(s)} className={cn("rounded-full border px-2.5 py-0.5 text-[11px] capitalize transition",
                  filter === s ? "border-violet-400/40 bg-violet-500/20 text-white" : "border-white/10 text-slate-400 hover:text-white")}>{s}</button>
              ))}
            </div>
          }>Messages</PanelTitle>
          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {shown.map((m) => (
              <div key={m.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className={cn("rounded-full border px-2 py-0.5", TONE[m.sentiment].chip)}>{TONE[m.sentiment].label}</span>
                  <span className="text-slate-500">{CHANNEL[m.channel] ?? m.channel}</span>
                  {m.topic && <span className="text-slate-400">· {m.topic}</span>}
                  <span className="ml-auto text-slate-500">{new Date(m.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                </div>
                <p className="line-clamp-3 text-sm text-slate-200">{m.text}</p>
                {m.leadId && <Link to={`/leads/${m.leadId}`} className="mt-1 inline-block text-[12px] text-violet-300 hover:text-violet-200">{m.leadName || "Open lead"} →</Link>}
              </div>
            ))}
            {!shown.length && <p className="py-6 text-center text-sm text-slate-500">No messages here.</p>}
          </div>
        </Glass>
      </div>
    </div>
  );
}
