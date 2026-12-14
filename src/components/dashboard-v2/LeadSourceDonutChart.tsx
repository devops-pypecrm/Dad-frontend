import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { getLeadSourceAnalytics } from "@/services/analyticsService";
import { ChartHead, GlassTip } from "./dashChart";
import { DASH_PALETTE } from "./chartColors";

const SOURCE_LABELS: Record<string, string> = {
  website: "Website",
  referral: "Referral",
  social: "Social",
  paid_ad: "Paid Ad",
  import: "Import",
  api: "API",
  manual: "Manual",
  whatsapp: "WhatsApp",
  meta_leadgen: "Meta Lead Ads",
  cold_call: "Cold Call",
};

export function LeadSourceDonutChart({ branchId }: { branchId?: string }) {
  const { data: raw, isLoading } = useQuery({
    queryKey: ["lead-source-analytics-v2", branchId],
    queryFn: () => getLeadSourceAnalytics(branchId),
  });

  const data = useMemo(() => {
    const items = (Array.isArray(raw) ? raw : [])
      .map((item: { source?: string; count?: number }) => ({
        id: item.source || "unknown",
        name: SOURCE_LABELS[item.source || ""] || item.source || "Unknown",
        value: Number(item.count || 0),
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);

    const maxSlices = DASH_PALETTE.length;
    if (items.length <= maxSlices) return items;
    const top = items.slice(0, maxSlices - 1);
    const other = items.slice(maxSlices - 1).reduce((sum, i) => sum + i.value, 0);
    return [...top, { id: "Other", name: "Other", value: other }];
  }, [raw]);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div>
      <ChartHead title="Lead sources" chip="All time" to="/leads" />
      {isLoading ? (
        <Skeleton className="h-[240px] w-full rounded-3xl" />
      ) : data.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">No lead source data yet</div>
      ) : (
        <div className="flex flex-wrap items-center gap-6 sm:flex-nowrap">
          <div className="relative mx-auto h-[210px] w-[210px] shrink-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={68} outerRadius={100} paddingAngle={4} cornerRadius={9} stroke="none">
                  {data.map((entry, i) => <Cell key={entry.id} fill={DASH_PALETTE[i % DASH_PALETTE.length]} />)}
                </Pie>
                <Tooltip content={<GlassTip format={(v) => `${v} leads`} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-poppins text-xs text-muted-foreground">Total</span>
              <span className="font-poppins text-3xl font-semibold text-foreground">{total.toLocaleString()}</span>
            </div>
          </div>
          <ul className="grid flex-1 grid-cols-2 gap-x-5 gap-y-3">
            {data.map((d, i) => (
              <li key={d.id} className="flex items-stretch gap-2.5">
                <span className="w-1 shrink-0 rounded-full" style={{ backgroundColor: DASH_PALETTE[i % DASH_PALETTE.length] }} />
                <div className="min-w-0">
                  <p className="truncate font-poppins text-[11px] text-muted-foreground">{d.name}</p>
                  <p className="font-poppins text-sm font-semibold text-foreground">{Math.round((d.value / total) * 100)}%</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
