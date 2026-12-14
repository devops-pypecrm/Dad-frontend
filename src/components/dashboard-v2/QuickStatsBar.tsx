import { Link } from "react-router-dom";
import { useChristmasTheme } from "@/hooks/useChristmasTheme";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { getDashboardStats, getSalesForecast } from "@/services/analyticsService";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Skeleton } from "@/components/ui/skeleton";
import type { DateRangeValue } from "./DateRangeDropdown";
import { withDashboardFilters } from "./dashboardLinks";

interface DashboardStatsData {
  activeOpportunities: number;
  pendingFollowUps: number;
  opportunities: {
    won: number;
    lost: number;
  };
  revenueThisMonth: number;
  winRate: number;
  trends: {
    revenue: number;
  };
}

interface SalesForecastData {
  totalPipeline: number;
}

function TrendBadge({ changePct }: { changePct: number }) {
  if (changePct === 0) return null;
  const isUp = changePct > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
        isUp ? "text-emerald-600" : "text-destructive"
      }`}
    >
      {isUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {Math.abs(changePct)}%
    </span>
  );
}

export function QuickStatsBar({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const { formatCurrencyCompact } = useCurrency();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStatsData>({
    queryKey: ["dashboard-v2-stats", range.startDate, range.endDate, branchId],
    queryFn: () => getDashboardStats(branchId, undefined, range.startDate, range.endDate),
  });

  const { data: forecast, isLoading: forecastLoading } = useQuery<SalesForecastData>({
    queryKey: ["dashboard-v2-forecast", range.startDate, range.endDate, branchId],
    queryFn: () => getSalesForecast(branchId, undefined, range.startDate, range.endDate),
  });

  const xmas = useChristmasTheme();
  const isLoading = statsLoading || forecastLoading;
  const won = stats?.opportunities?.won || 0;
  const lost = stats?.opportunities?.lost || 0;
  const winRate = stats?.winRate ?? 0;

  const tiles = [
    {
      label: "Exp. Revenue",
      value: formatCurrencyCompact(forecast?.totalPipeline || 0),
      to: withDashboardFilters("/reports/expected-revenue", { range, branchId }),
      accent: "bg-[hsl(var(--chart-1))]",
    },
    {
      label: "Pipeline",
      value: stats?.activeOpportunities || 0,
      // List view + stage=expected: the Dashboard's "Pipeline" figure is the open/expected
      // deal count, so the linked page should land on exactly that filtered list, not the
      // full Kanban board (which stays the sidebar nav's default, unaffected by this).
      to: withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "expected", view: "list" } }),
      accent: "bg-[hsl(var(--chart-2))]",
    },
    {
      label: "Follow-ups",
      value: stats?.pendingFollowUps || 0,
      // FollowUpsPage's URL-driven filters use `branch`, not `branchId`.
      to: withDashboardFilters("/follow-ups", { extraParams: branchId ? { branch: branchId } : undefined }),
      accent: "bg-[hsl(var(--chart-3))]",
    },
    {
      label: "Won",
      value: won,
      to: withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "closed_won", view: "list" } }),
      accent: "bg-emerald-500",
    },
    {
      label: "Lost Deals",
      value: lost,
      to: withDashboardFilters("/opportunities", { range, branchId, extraParams: { stage: "closed_lost", view: "list" } }),
      accent: "bg-destructive",
    },
    {
      label: "Revenue",
      value: formatCurrencyCompact(stats?.revenueThisMonth || 0),
      to: withDashboardFilters("/reports/sales-book", { range, branchId }),
      accent: "bg-[hsl(var(--chart-4))]",
      trend: stats?.trends?.revenue,
    },
  ];

  // Christmas theme: sleek separate tiles instead of one divided strip
  if (xmas) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {tiles.map((tile) => (
            <Link
              key={tile.label}
              to={tile.to}
              className="group relative flex flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[hsl(var(--chart-5))]/50 hover:shadow-md"
            >
              <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${tile.accent}`} />
                {tile.label}
              </span>
              {isLoading ? (
                <Skeleton className="h-8 w-20 rounded-md" />
              ) : (
                <div className="flex items-end justify-between gap-2">
                  <span className="text-2xl font-semibold tracking-tight text-foreground">{tile.value}</span>
                  {typeof tile.trend === "number" && <TrendBadge changePct={tile.trend} />}
                </div>
              )}
            </Link>
          ))}
        </div>
        {!isLoading && (won > 0 || lost > 0) && (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2.5">
            <span className="shrink-0 text-[11px] text-muted-foreground">Win Rate (this month)</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-destructive/20">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${winRate}%` }} />
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-emerald-600">{winRate}%</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-[10px] bg-card border border-border overflow-hidden">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 divide-x-0 sm:divide-x divide-border">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            to={tile.to}
            className="group relative flex flex-col items-center justify-center gap-1 px-4 py-4 overflow-hidden hover:bg-[hsl(var(--chart-5))]/5 transition-colors"
          >
            <span className={`absolute top-0 left-0 right-0 h-0.5 ${tile.accent} opacity-70`} />
            <span className="text-xs font-poppins text-muted-foreground group-hover:text-[hsl(var(--chart-5))] transition-colors">
              {tile.label}
            </span>
            {isLoading ? (
              <Skeleton className="h-7 w-16 rounded-md" />
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-medium font-poppins text-black">
                  {tile.value}
                </span>
                {typeof tile.trend === "number" && <TrendBadge changePct={tile.trend} />}
              </div>
            )}
          </Link>
        ))}
      </div>

      {!isLoading && (won > 0 || lost > 0) && (
        <div className="flex items-center gap-3 px-4 py-2.5 border-t border-border bg-muted/20">
          <span className="text-[11px] font-poppins text-muted-foreground shrink-0">Win Rate (this month)</span>
          <div className="flex-1 h-1.5 rounded-full bg-destructive/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${winRate}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold font-poppins text-emerald-600 shrink-0">
            {winRate}%
          </span>
        </div>
      )}
    </div>
  );
}
