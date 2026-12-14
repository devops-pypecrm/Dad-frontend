import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell, LabelList } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { getOpportunityPipelineValue } from "@/services/analyticsService";
import { useCurrency } from "@/contexts/CurrencyContext";
import { BarGradients, ChartHead, GlassTip } from "./dashChart";
import { AXIS_TICK, pickActive } from "./chartColors";

export function OpportunityPipelineChart({ branchId }: { branchId?: string } = {}) {
  const { formatCurrencyCompact, formatCurrency } = useCurrency();
  const [hover, setHover] = useState<number | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ["opportunity-pipeline-value", branchId],
    queryFn: () => getOpportunityPipelineValue({ branchId }),
  });

  const hasData = data.some((d) => d.count > 0);
  const hi = pickActive(hover, data.map((d) => d.value));

  return (
    <div>
      <ChartHead title="Pipeline value" chip="Live" to="/opportunities" />
      {isLoading ? (
        <Skeleton className="h-[260px] w-full rounded-3xl" />
      ) : !hasData ? (
        <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">No opportunities yet</div>
      ) : (
        <ResponsiveContainer width="100%" height={270} minWidth={1} minHeight={1}>
          <BarChart
            data={data}
            margin={{ top: 24, right: 8, left: 8, bottom: 0 }}
            barCategoryGap="18%"
            onMouseMove={(s) => { const i = Number(s?.activeTooltipIndex); setHover(Number.isFinite(i) ? i : null); }}
            onMouseLeave={() => setHover(null)}
          >
            <BarGradients />
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={false}
              content={<GlassTip format={(v, item) => `${formatCurrency(v)} · ${item.payload?.count ?? 0} deals`} />}
            />
            <Bar dataKey="value" radius={16} maxBarSize={72} minPointSize={14}>
              {data.map((e, i) => <Cell key={e.id} fill={i === hi ? "url(#dashBarOn)" : "url(#dashBarOff)"} />)}
              <LabelList
                dataKey="value"
                position="top"
                fontSize={11}
                style={{ fontFamily: "Poppins, sans-serif" }}
                fill="hsl(var(--foreground))"
                formatter={(v: React.ReactNode) => formatCurrencyCompact(typeof v === "number" ? v : 0)}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
