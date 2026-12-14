import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { getCallActivityTrend } from "@/services/analyticsService";
import { ChartHead, GlassTip } from "./dashChart";
import { AXIS_TICK } from "./chartColors";
import type { DateRangeValue } from "./DateRangeDropdown";

function formatDay(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function CallActivityTrendChart({ range, branchId }: { range: DateRangeValue; branchId?: string }) {
  const { data = [], isLoading } = useQuery({
    queryKey: ["call-activity-trend", range.period, range.startDate, range.endDate, branchId],
    queryFn: () =>
      getCallActivityTrend({
        period: range.period,
        startDate: range.period === "custom" ? range.startDate : undefined,
        endDate: range.period === "custom" ? range.endDate : undefined,
        branchId,
      }),
  });

  const chartData = data.map((d) => ({ ...d, label: formatDay(d.date) }));

  const chip = range.label ?? ({ allTime: "All time", thisMonth: "This month", last30: "Last 30 days", week: "This week", yesterday: "Yesterday", today: "Today", custom: "Custom" } as Record<string, string>)[range.period];

  return (
    <div>
      <ChartHead title="Call activity" chip={chip} to="/reports/call-analytics" />
      <div className="mb-2 flex gap-4 font-poppins text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#6ee7a8]" />Connected</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#a78bfa]" />Total calls</span>
      </div>
      {isLoading ? (
        <Skeleton className="h-[260px] w-full rounded-3xl" />
      ) : chartData.length === 0 ? (
        <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">No call activity in this range</div>
      ) : (
        <ResponsiveContainer width="100%" height={270} minWidth={1} minHeight={1}>
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="dashConnected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6ee7a8" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#6ee7a8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
            <Tooltip cursor={{ stroke: "#a78bfa", strokeOpacity: 0.4, strokeDasharray: "4 4" }} content={<GlassTip />} />
            <Area type="monotone" dataKey="total" name="Total" stroke="#a78bfa" strokeWidth={3} fill="url(#dashTotal)" activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }} />
            <Area type="monotone" dataKey="connected" name="Connected" stroke="#6ee7a8" strokeWidth={3} fill="url(#dashConnected)" activeDot={{ r: 6, strokeWidth: 3, stroke: "#fff" }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
