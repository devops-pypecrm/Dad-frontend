import { useQuery } from "@tanstack/react-query";
import { getDashboardStats, getSalesForecast } from "@/services/analyticsService";
import type { DateRangeValue } from "./DateRangeDropdown";

interface StatsData {
  activeOpportunities: number;
  pendingFollowUps: number;
  opportunities: { won: number; lost: number };
  revenueThisMonth: number;
  winRate: number;
  trends: { revenue: number };
}

/** Same queries (and cache keys) as QuickStatsBar, so the KPI cards show exactly the existing dashboard data. */
export function useDashboardKpis(range: DateRangeValue, branchId?: string) {
  const stats = useQuery<StatsData>({
    queryKey: ["dashboard-v2-stats", range.startDate, range.endDate, branchId],
    queryFn: () => getDashboardStats(branchId, undefined, range.startDate, range.endDate),
  });
  const forecast = useQuery<{ totalPipeline: number }>({
    queryKey: ["dashboard-v2-forecast", range.startDate, range.endDate, branchId],
    queryFn: () => getSalesForecast(branchId, undefined, range.startDate, range.endDate),
  });
  return {
    isLoading: stats.isLoading || forecast.isLoading,
    totalPipeline: forecast.data?.totalPipeline ?? 0,
    open: stats.data?.activeOpportunities ?? 0,
    followUps: stats.data?.pendingFollowUps ?? 0,
    won: stats.data?.opportunities?.won ?? 0,
    lost: stats.data?.opportunities?.lost ?? 0,
    revenue: stats.data?.revenueThisMonth ?? 0,
    winRate: stats.data?.winRate ?? 0,
    revenueTrend: stats.data?.trends?.revenue,
  };
}
