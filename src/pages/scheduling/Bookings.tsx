import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiErrorMessage } from "@/lib/apiError";
import { cancelBooking, getBookings } from "@/services/schedulingService";
import SchedulingHeader from "./SchedulingHeader";

type Scope = "upcoming" | "past" | "cancelled";

const fmt = (iso: string) =>
  new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export default function BookingsPage() {
  const qc = useQueryClient();
  const [scope, setScope] = useState<Scope>("upcoming");
  const { data, isLoading } = useQuery({ queryKey: ["sched-bookings", scope], queryFn: () => getBookings(scope) });
  const cancel = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => { toast.success("Cancelled. The invitee was emailed."); qc.invalidateQueries({ queryKey: ["sched-bookings"] }); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not cancel")),
  });

  return (
    <div className="bg-white min-h-screen space-y-6 sm:space-y-8 animate-in fade-in duration-500 font-poppins p-4 sm:p-6">
      <SchedulingHeader title="Bookings" subtitle="Meetings people booked through your links." />
      <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
        <TabsList>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (data?.length ?? 0) === 0 ? (
        <div className="rounded-[10px] border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Nothing here yet.</div>
      ) : (
        <div className="space-y-3 max-w-4xl">
          {data!.map((b) => (
            <div key={b.id} className="rounded-[10px] border border-border/60 bg-card p-4 flex flex-wrap items-center gap-4 justify-between" style={{ borderLeft: `4px solid ${b.eventType.color}` }}>
              <div className="min-w-0">
                <p className="font-semibold">{b.inviteeName} <span className="font-normal text-muted-foreground text-sm">· {b.eventType.title}</span></p>
                <p className="text-sm">{fmt(b.startTime)}</p>
                <p className="text-xs text-muted-foreground">{b.inviteeEmail}{b.inviteePhone ? ` · ${b.inviteePhone}` : ""} · their timezone {b.inviteeTimezone}</p>
                {b.notes && <p className="text-xs mt-1 text-muted-foreground">“{b.notes}”</p>}
                {b.cancelReason && <p className="text-xs mt-1 text-amber-600">Reason: {b.cancelReason}</p>}
              </div>
              <div className="flex gap-2">
                {b.meetUrl && <Button size="sm" variant="outline" onClick={() => window.open(b.meetUrl!, "_blank")}><Video className="h-3.5 w-3.5 mr-1" />Join</Button>}
                {scope === "upcoming" && <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => confirm(`Cancel the meeting with ${b.inviteeName}?`) && cancel.mutate(b.id)}>Cancel</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
