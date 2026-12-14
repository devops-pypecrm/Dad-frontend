import { useState, type DragEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "next-themes";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Eye, EyeOff, GripVertical, LayoutGrid, Plus, RotateCcw, Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getBranches } from "@/services/settingsService";
import { useCurrency } from "@/contexts/CurrencyContext";
import { getUserInfo } from "@/lib/utils";
import { CallOverviewCard } from "@/components/dashboard-v2/CallOverviewCard";
import { LeadsByStageCard } from "@/components/dashboard-v2/LeadsByStageCard";
import { ToolsSection } from "@/components/dashboard-v2/ToolsSection";
import { QuickAccessSection } from "@/components/dashboard-v2/QuickAccessSection";
import { LeadSourceDonutChart } from "@/components/dashboard-v2/LeadSourceDonutChart";
import { CallActivityTrendChart } from "@/components/dashboard-v2/CallActivityTrendChart";
import { ConversionFunnelChart } from "@/components/dashboard-v2/ConversionFunnelChart";
import { TaskFollowUpStatusChart } from "@/components/dashboard-v2/TaskFollowUpStatusChart";
import { OpportunityPipelineChart } from "@/components/dashboard-v2/OpportunityPipelineChart";
import { BranchPerformanceChart } from "@/components/dashboard-v2/BranchPerformanceChart";
import { UserTrendsQuickPanel } from "@/components/dashboard-v2/UserTrendsQuickPanel";
import { UserRankingCard } from "@/components/dashboard-v2/UserRankingCard";
import { LeadHealthAlerts } from "@/components/dashboard-v2/LeadHealthAlerts";
import { MyTargetProgress } from "@/components/dashboard-v2/MyTargetProgress";
import { TeamTargetsCard } from "@/components/dashboard-v2/TeamTargetsCard";
import { MyRecentActivity } from "@/components/dashboard-v2/MyRecentActivity";
import { useDashboardRoleTier, type DashboardTier } from "@/components/dashboard-v2/useDashboardRoleTier";
import { useDashboardKpis } from "@/components/dashboard-v2/useDashboardKpis";
import { useDashboardLayout } from "@/components/dashboard-v2/useDashboardLayout";
import { withDashboardFilters } from "@/components/dashboard-v2/dashboardLinks";
import { DateRangeDropdown, getDefaultDateRange, type DateRangeValue } from "@/components/dashboard-v2/DateRangeDropdown";
import { LostApprovalsPanel } from "@/components/opportunities/LostApprovalsPanel";

interface Branch { id: string; name: string }

type Span = "s3" | "s4" | "s5" | "s6" | "s7" | "s8" | "s12";
// literal class names so Tailwind can see them
const SPAN: Record<Span, string> = {
  s3: "lg:col-span-3", s4: "lg:col-span-4", s5: "lg:col-span-5", s6: "lg:col-span-6",
  s7: "lg:col-span-7", s8: "lg:col-span-8", s12: "lg:col-span-12",
};

interface CardDef {
  id: string;
  title: string;
  span: Span;
  tall?: boolean;                       // hero spans two rows
  chrome?: boolean;                     // false = card draws its own surface (no glass wrapper)
  show?: (tier: DashboardTier) => boolean;
  render: (c: { range: DateRangeValue; branchId?: string; tier: DashboardTier }) => ReactNode;
}

/* ---------- KPI cards (same data as the old KPI strip) ---------- */

function Chip({ children, tone = "good" }: { children: ReactNode; tone?: "good" | "bad" | "mute" }) {
  const cls = tone === "good" ? "bg-lime-300/90 text-lime-950" : tone === "bad" ? "bg-rose-400/90 text-rose-950" : "bg-foreground/15 text-foreground/80";
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>{children}</span>;
}

function HeroCard({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const k = useDashboardKpis(range, branchId);
  const { formatCurrencyCompact } = useCurrency();
  return (
    <div className="dash-hero relative flex h-full min-h-[250px] flex-col justify-between overflow-hidden rounded-[1.75rem] p-6 text-emerald-950">
      <div>
        <p className="text-sm font-medium text-emerald-950/80">Expected revenue</p>
        {k.isLoading ? <Skeleton className="mt-3 h-14 w-56 bg-black/10" /> : (
          <p className="mt-2 text-5xl font-semibold tracking-tight sm:text-6xl">{formatCurrencyCompact(k.totalPipeline)}</p>
        )}
        <p className="mt-2 text-xs text-emerald-950/70">{k.open} open deals in the pipeline · {k.followUps} follow-ups waiting</p>
      </div>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Link to={withDashboardFilters("/reports/expected-revenue", { range, branchId })} className="rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.03]">View report</Link>
        <Link to={withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "expected", view: "list" } })} className="inline-flex items-center gap-2 rounded-full bg-white/85 py-1.5 pl-5 pr-1.5 text-sm font-semibold text-emerald-950 transition hover:bg-white">Open pipeline<span className="grid h-8 w-8 place-items-center rounded-full bg-black text-white"><ArrowUpRight className="h-4 w-4" /></span></Link>
      </div>
    </div>
  );
}

function Kpi({ label, value, chip, hint, to, loading }: { label: string; value: ReactNode; chip?: ReactNode; hint: string; to: string; loading: boolean }) {
  return (
    <Link to={to} className="group flex h-full min-h-[118px] flex-col justify-between rounded-[1.75rem] p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-foreground/70">{label}</span>
        <span className="dash-round-btn h-8 w-8 transition group-hover:scale-110"><ArrowUpRight className="h-4 w-4" /></span>
      </div>
      <div>
        {loading ? <Skeleton className="h-9 w-24 bg-foreground/10" /> : (
          <div className="flex items-end justify-between gap-2">
            <span className="text-3xl font-semibold tracking-tight text-foreground">{value}</span>
            {chip}
          </div>
        )}
        <p className="mt-1 text-[11px] text-foreground/45">{hint}</p>
      </div>
    </Link>
  );
}

const CARDS: CardDef[] = [
  { id: "hero", title: "Expected revenue", span: "s6", tall: true, chrome: false, render: ({ range, branchId }) => <HeroCard range={range} branchId={branchId} /> },
  { id: "kpi-pipeline", title: "Pipeline", span: "s3", render: ({ range, branchId }) => <PipelineKpi range={range} branchId={branchId} /> },
  { id: "kpi-followups", title: "Follow-ups", span: "s3", render: ({ branchId, range }) => <FollowUpKpi range={range} branchId={branchId} /> },
  { id: "kpi-won", title: "Won / Lost", span: "s3", render: ({ range, branchId }) => <WonLostKpi range={range} branchId={branchId} /> },
  { id: "kpi-revenue", title: "Revenue", span: "s3", render: ({ range, branchId }) => <RevenueKpi range={range} branchId={branchId} /> },
  { id: "alerts", title: "Lead health alerts", span: "s12", chrome: false, render: ({ range, branchId }) => <LeadHealthAlerts range={range} branchId={branchId} /> },
  { id: "calls", title: "Call overview", span: "s5", render: ({ range, branchId }) => <CallOverviewCard range={range} branchId={branchId} /> },
  { id: "stages", title: "Leads by stage", span: "s7", render: ({ range, branchId }) => <LeadsByStageCard range={range} branchId={branchId} /> },
  { id: "trends", title: "User trends", span: "s5", render: ({ range, branchId }) => <UserTrendsQuickPanel range={range} branchId={branchId} /> },
  { id: "ranking", title: "Ranking / activity", span: "s7", render: ({ range, branchId, tier }) => (tier === "rep" ? <MyRecentActivity /> : <UserRankingCard range={range} branchId={branchId} />) },
  { id: "targets", title: "Targets", span: "s12", show: (t) => t !== "full", render: ({ tier }) => (tier === "teamLead" ? <TeamTargetsCard /> : <MyTargetProgress />) },
  { id: "quick", title: "Quick access", span: "s12", render: () => <QuickAccessSection /> },
  { id: "chart-calls", title: "Call activity", span: "s6", render: ({ range, branchId }) => <CallActivityTrendChart range={range} branchId={branchId} /> },
  { id: "chart-sources", title: "Lead sources", span: "s6", render: ({ branchId }) => <LeadSourceDonutChart branchId={branchId} /> },
  { id: "chart-funnel", title: "Conversion funnel", span: "s6", render: ({ branchId }) => <ConversionFunnelChart branchId={branchId} /> },
  { id: "chart-pipeline", title: "Opportunity pipeline", span: "s6", render: ({ branchId }) => <OpportunityPipelineChart branchId={branchId} /> },
  { id: "chart-tasks", title: "Tasks & follow-ups", span: "s6", render: ({ branchId }) => <TaskFollowUpStatusChart branchId={branchId} /> },
  // cross-branch comparison by design: never scoped to one branch
  { id: "chart-branches", title: "Branch performance", span: "s6", show: (t) => t === "full", render: () => <BranchPerformanceChart /> },
  { id: "tools", title: "Tools", span: "s12", render: ({ tier }) => <ToolsSection tier={tier} /> },
];

function PipelineKpi({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const k = useDashboardKpis(range, branchId);
  return <Kpi label="Pipeline" value={k.open} hint="Open deals" loading={k.isLoading} to={withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "expected", view: "list" } })} />;
}
function FollowUpKpi({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const k = useDashboardKpis(range, branchId);
  return <Kpi label="Follow-ups" value={k.followUps} hint="Pending" loading={k.isLoading} to={withDashboardFilters("/follow-ups", { extraParams: branchId ? { branch: branchId } : undefined })} />;
}
function WonLostKpi({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const k = useDashboardKpis(range, branchId);
  const chip = k.won + k.lost > 0 ? <Chip tone={k.winRate >= 50 ? "good" : "bad"}>{k.winRate}% win</Chip> : undefined;
  return <Kpi label="Won" value={<>{k.won}<span className="ml-2 text-base font-medium text-rose-300">{k.lost} lost</span></>} chip={chip} hint="Deals closed this period" loading={k.isLoading} to={withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "closed_won", view: "list" } })} />;
}
function RevenueKpi({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const k = useDashboardKpis(range, branchId);
  const { formatCurrencyCompact } = useCurrency();
  const t = k.revenueTrend;
  const chip = typeof t === "number" && t !== 0 ? <Chip tone={t > 0 ? "good" : "bad"}>{t > 0 ? "+" : ""}{t}%</Chip> : undefined;
  return <Kpi label="Revenue" value={formatCurrencyCompact(k.revenue)} chip={chip} hint="This period" loading={k.isLoading} to={withDashboardFilters("/reports/sales-book", { range, branchId })} />;
}

/* ---------- page ---------- */

export default function DashboardV2() {
  const [range, setRange] = useState<DateRangeValue>(getDefaultDateRange());
  const [branchId, setBranchId] = useState<string>("all");
  const [editing, setEditing] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { tier } = useDashboardRoleTier();
  const firstName = (getUserInfo() as { firstName?: string } | null)?.firstName || "";

  const { data: branches = [] } = useQuery<Branch[]>({ queryKey: ["branches", "list"], queryFn: getBranches, staleTime: 1000 * 60 * 5 });
  const selectedBranchId = branchId !== "all" ? branchId : undefined;

  const available = CARDS.filter((c) => !c.show || c.show(tier));
  const { order, hidden, move, toggle, reset } = useDashboardLayout(available.map((c) => c.id));
  const byId = new Map(available.map((c) => [c.id, c]));
  const shown = order.filter((id) => !hidden.includes(id)).map((id) => byId.get(id)!).filter(Boolean);
  const tray = hidden.map((id) => byId.get(id)!).filter(Boolean);

  const onDrop = (e: DragEvent, to: string) => { e.preventDefault(); if (dragId) move(dragId, to); setDragId(null); setOverId(null); };

  return (
    <div className={`dash-canvas ${isDark ? "dark dash-dark" : "dash-light"} relative overflow-hidden rounded-[2rem] p-4 text-foreground animate-in fade-in duration-500 sm:p-7`}>
      <div className="relative z-10 space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">My Dashboard</h1>
            <p className="mt-1.5 text-sm text-foreground/55">{firstName ? `Welcome back, ${firstName}. ` : ""}Here&apos;s what&apos;s happening with your CRM today.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="dash-nav">
              <Select value={branchId} onValueChange={setBranchId}>
                <SelectTrigger className="dash-nav-btn h-9 w-[138px] border-0 text-xs focus:ring-0 focus:ring-offset-0"><SelectValue placeholder="Branch" /></SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <DateRangeDropdown value={range} onChange={setRange} variant="accent" presets={["allTime", "thisMonth", "lastMonth", "custom"]} />
            </div>
            <button
              onClick={() => setEditing((v) => !v)}
              aria-label={editing ? "Finish customizing" : "Customize dashboard"}
              className={`dash-round-btn h-11 ${editing ? "dash-round-on w-auto gap-2 px-4" : "w-11"}`}
            >
              {editing ? <><Check className="h-4 w-4" /><span className="text-sm font-medium">Done</span></> : <LayoutGrid className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>

        {editing && (
          <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.05] p-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-foreground/70">Drag cards to reorder. Use the eye to hide a card; hidden cards wait below so you can add them back.</p>
              <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-full bg-foreground/10 px-3 py-1.5 text-xs text-foreground/80 hover:bg-foreground/20"><RotateCcw className="h-3.5 w-3.5" /> Reset layout</button>
            </div>
            {tray.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {tray.map((c) => (
                  <button key={c.id} onClick={() => toggle(c.id)} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-foreground/25 px-3 py-1.5 text-xs text-foreground/80 hover:border-lime-300 hover:text-lime-500"><Plus className="h-3.5 w-3.5" />{c.title}</button>
                ))}
              </div>
            )}
          </div>
        )}

        <LostApprovalsPanel />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:grid-flow-dense">
          {shown.map((c) => (
            <div
              key={c.id}
              draggable={editing}
              onDragStart={() => setDragId(c.id)}
              onDragOver={(e) => { if (editing) { e.preventDefault(); setOverId(c.id); } }}
              onDrop={(e) => onDrop(e, c.id)}
              onDragEnd={() => { setDragId(null); setOverId(null); }}
              className={`relative min-w-0 sm:col-span-2 ${SPAN[c.span]} ${c.tall ? "lg:row-span-2" : ""} ${c.span === "s3" ? "sm:col-span-1" : ""} ${editing ? "cursor-grab" : ""} ${dragId === c.id ? "opacity-40" : ""} ${overId === c.id && dragId !== c.id ? "ring-2 ring-lime-300 rounded-[1.75rem]" : ""}`}
            >
              <div className={`h-full ${c.chrome === false ? "" : "dash-card"} ${editing ? "pointer-events-none select-none" : ""}`}>
                {c.render({ range, branchId: selectedBranchId, tier })}
              </div>
              {editing && (
                <div className="absolute inset-x-3 top-3 z-20 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] text-white backdrop-blur"><GripVertical className="h-3.5 w-3.5" />{c.title}</span>
                  <button onClick={() => toggle(c.id)} aria-label={`Hide ${c.title}`} className="rounded-full bg-black/70 p-1.5 text-white backdrop-blur hover:bg-rose-500"><EyeOff className="h-3.5 w-3.5" /></button>
                </div>
              )}
            </div>
          ))}
        </div>

        {shown.length === 0 && (
          <div className="rounded-2xl border border-dashed border-foreground/20 p-10 text-center text-foreground/60"><Eye className="mx-auto mb-2 h-6 w-6" />All cards are hidden. Press Customize to add some back.</div>
        )}
      </div>
    </div>
  );
}
