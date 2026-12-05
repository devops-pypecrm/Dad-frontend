import type { ReactNode } from "react";
import { CalendarClock } from "lucide-react";

export default function SchedulingHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[hsl(var(--chart-5))]/10">
          <CalendarClock strokeWidth={1.5} className="h-5 w-5 text-[hsl(var(--chart-5))]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-3xl font-medium font-poppins tracking-tight text-foreground">{title}</h1>
          <p className="text-gray-600 tracking-tight font-poppins mt-0.5 text-[12px] sm:text-[14px] opacity-80">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  );
}
