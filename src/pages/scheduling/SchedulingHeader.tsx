import type { ReactNode } from "react";

export default function SchedulingHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
      <div>
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-muted text-lg leading-none">🗓️</div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
        </div>
        <p className="text-gray-500 text-xs sm:text-sm mt-1 ml-11 hidden sm:block">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
