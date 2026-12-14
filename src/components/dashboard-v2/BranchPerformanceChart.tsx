import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, LabelList } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { getBranchPerformance } from "@/services/analyticsService";
import { ChartHead, GlassTip } from "./dashChart";
import { AXIS_TICK } from "./chartColors";

export function BranchPerformanceChart() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["branch-performance"],
    queryFn: getBranchPerformance,
  });

  if (!isLoading && data.length < 2) return null;

  return (
    <div>
      <ChartHead
        title="Branch performance"
        chip="All branches"
        to="/reports/analytics"
      />
      <div className="mb-2 flex gap-4 font-poppins text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#a78bfa]" />Total leads</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#6ee7a8]" />Converted</span>
      </div>
      {isLoading ? (
        <Skeleton className="h-[240px] w-full rounded-3xl" />
      ) : (
        <ResponsiveContainer width="100%" height={250} minWidth={1} minHeight={1}>
          <BarChart data={data} margin={{ top: 20, right: 8, left: 8, bottom: 0 }} barGap={6} barCategoryGap="22%">
            <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip cursor={false} content={<GlassTip />} />
            <Bar dataKey="totalLeads" name="Total Leads" fill="#a78bfa" radius={14} maxBarSize={36} minPointSize={10}>
              <LabelList dataKey="totalLeads" position="top" fontSize={11} style={{ fontFamily: "Poppins, sans-serif" }} fill="hsl(var(--foreground))" />
            </Bar>
            <Bar dataKey="convertedLeads" name="Converted" fill="#6ee7a8" radius={14} maxBarSize={36} minPointSize={10}>
              <LabelList dataKey="convertedLeads" position="top" fontSize={11} style={{ fontFamily: "Poppins, sans-serif" }} fill="hsl(var(--foreground))" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
