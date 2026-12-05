import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiErrorMessage } from "@/lib/apiError";
import { getSchedulingProfile, updateSchedulingProfile, type DateOverride, type SchedulingProfile, type WeeklyHours } from "@/services/schedulingService";
import SchedulingHeader from "./SchedulingHeader";

const DAYS = [
  { k: "1", n: "Monday" }, { k: "2", n: "Tuesday" }, { k: "3", n: "Wednesday" }, { k: "4", n: "Thursday" },
  { k: "5", n: "Friday" }, { k: "6", n: "Saturday" }, { k: "0", n: "Sunday" },
];

export default function AvailabilityPage() {
  const { data, isLoading } = useQuery({ queryKey: ["sched-profile"], queryFn: getSchedulingProfile });
  if (isLoading || !data) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  return <AvailabilityForm data={data} />;
}

function AvailabilityForm({ data }: { data: SchedulingProfile }) {
  const qc = useQueryClient();
  const [weekly, setWeekly] = useState<WeeklyHours>(data.weekly || {});
  const [tz, setTz] = useState(data.timezone);
  const [slug, setSlug] = useState(data.slug);
  const [overrides, setOverrides] = useState<DateOverride[]>(data.overrides || []);

  const save = useMutation({
    mutationFn: () => updateSchedulingProfile({ weekly, timezone: tz, slug, overrides }),
    onSuccess: () => { toast.success("Availability saved"); qc.invalidateQueries({ queryKey: ["sched-profile"] }); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not save")),
  });

  const setDay = (k: string, v: { start: string; end: string }[]) => setWeekly({ ...weekly, [k]: v });
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  const timezones: string[] = intl.supportedValuesOf ? intl.supportedValuesOf("timeZone") : [tz];

  return (
    <div className="bg-white min-h-screen space-y-6 sm:space-y-8 animate-in fade-in duration-500 font-poppins p-4 sm:p-6">
      <SchedulingHeader title="Availability" subtitle="Set the hours people can book you."
        action={<Button onClick={() => save.mutate()} disabled={save.isPending}>Save changes</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 max-w-3xl">
        <div>
          <Label>Timezone</Label>
          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={tz} onChange={(e) => setTz(e.target.value)}>
            {!timezones.includes(tz) && <option value={tz}>{tz}</option>}
            {timezones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
        <div>
          <Label>Booking link name</Label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
          <p className="text-[11px] text-muted-foreground mt-1">/book/{slug || "your-name"}</p>
        </div>
      </div>

      <div className="rounded-[10px] border border-border/60 bg-card divide-y divide-border/50 max-w-3xl">
        {DAYS.map(({ k, n }) => {
          const ivs = weekly[k] || [];
          const on = ivs.length > 0;
          return (
            <div key={k} className="flex flex-wrap items-start gap-3 p-4">
              <div className="w-32 flex items-center gap-2 pt-2">
                <Switch checked={on} onCheckedChange={(v) => setDay(k, v ? [{ start: "09:00", end: "17:00" }] : [])} />
                <span className="text-sm font-medium">{n}</span>
              </div>
              <div className="flex-1 space-y-2">
                {!on && <p className="text-sm text-muted-foreground pt-2">Unavailable</p>}
                {ivs.map((iv, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input type="time" className="w-32" value={iv.start} onChange={(e) => setDay(k, ivs.map((x, j) => j === i ? { ...x, start: e.target.value } : x))} />
                    <span className="text-muted-foreground">to</span>
                    <Input type="time" className="w-32" value={iv.end} onChange={(e) => setDay(k, ivs.map((x, j) => j === i ? { ...x, end: e.target.value } : x))} />
                    <Button variant="ghost" size="sm" onClick={() => setDay(k, ivs.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                ))}
                {on && <Button variant="ghost" size="sm" onClick={() => setDay(k, [...ivs, { start: "13:00", end: "17:00" }])}><Plus className="h-3.5 w-3.5 mr-1" />Add hours</Button>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="max-w-3xl space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Date overrides</h2>
          <p className="text-xs text-muted-foreground">Block a day off or set special hours for one date.</p>
        </div>
        {overrides.map((o, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-[10px] border border-border/60 bg-card p-3">
            <Input type="date" className="w-44" value={o.date} onChange={(e) => setOverrides(overrides.map((x, j) => j === i ? { ...x, date: e.target.value } : x))} />
            {o.intervals.length === 0 ? <span className="text-sm text-muted-foreground">Day off</span> : (
              <>
                <Input type="time" className="w-32" value={o.intervals[0].start} onChange={(e) => setOverrides(overrides.map((x, j) => j === i ? { ...x, intervals: [{ ...x.intervals[0], start: e.target.value }] } : x))} />
                <span className="text-muted-foreground">to</span>
                <Input type="time" className="w-32" value={o.intervals[0].end} onChange={(e) => setOverrides(overrides.map((x, j) => j === i ? { ...x, intervals: [{ ...x.intervals[0], end: e.target.value }] } : x))} />
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => setOverrides(overrides.map((x, j) => j === i ? { ...x, intervals: x.intervals.length ? [] : [{ start: "09:00", end: "13:00" }] } : x))}>
              {o.intervals.length ? "Make day off" : "Set hours"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOverrides(overrides.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setOverrides([...overrides, { date: new Date().toISOString().slice(0, 10), intervals: [] }])}>
          <Plus className="h-3.5 w-3.5 mr-1" />Add override
        </Button>
      </div>
    </div>
  );
}
