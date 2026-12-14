import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, ExternalLink, Pencil, Plus, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiErrorMessage } from "@/lib/apiError";
import {
  bookingPageUrl, createEventType, deleteEventType, disconnectGoogleScheduling,
  getEventTypes, getGoogleSchedulingAuthUrl, getGoogleSchedulingStatus, getSchedulingProfile, updateEventType,
  type EventType, type LocationType,
} from "@/services/schedulingService";
import SchedulingHeader from "./SchedulingHeader";
import MeetScriptCard from "@/components/scheduling/MeetScriptCard";
import { getUserInfo, isAdmin as isAdminUser } from "@/lib/utils";


const LOCATIONS: { value: LocationType; label: string }[] = [
  { value: "google_meet", label: "Google Meet" },
  { value: "phone", label: "Phone call" },
  { value: "in_person", label: "In person" },
  { value: "custom", label: "Custom / other" },
];

const blank = {
  title: "", description: "", durationMin: 30, locationType: "google_meet" as LocationType, locationDetail: "",
  bufferBeforeMin: 0, bufferAfterMin: 0, minNoticeMin: 240, maxDaysAhead: 60, dailyLimit: "" as number | "",
};

export default function EventTypesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<EventType | "new" | null>(null);
  const [form, setForm] = useState({ ...blank });

  const types = useQuery({ queryKey: ["sched-event-types"], queryFn: getEventTypes });
  const profile = useQuery({ queryKey: ["sched-profile"], queryFn: getSchedulingProfile });
  const google = useQuery({ queryKey: ["sched-google"], queryFn: getGoogleSchedulingStatus });

  const refresh = () => qc.invalidateQueries({ queryKey: ["sched-event-types"] });

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form, dailyLimit: form.dailyLimit === "" ? null : Number(form.dailyLimit) } as Partial<EventType>;
      return editing === "new" ? createEventType(payload) : updateEventType((editing as EventType).id, payload);
    },
    onSuccess: () => { toast.success("Saved"); setEditing(null); refresh(); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not save")),
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateEventType(id, { isActive }),
    onSuccess: refresh, onError: (e) => toast.error(apiErrorMessage(e, "Could not update")),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteEventType(id),
    onSuccess: () => { toast.success("Deleted"); refresh(); }, onError: (e) => toast.error(apiErrorMessage(e, "Could not delete")),
  });

  const openEdit = (t: EventType | "new") => {
    setEditing(t);
    setForm(t === "new" ? { ...blank } : {
      title: t.title, description: t.description || "", durationMin: t.durationMin, locationType: t.locationType,
      locationDetail: t.locationDetail || "", bufferBeforeMin: t.bufferBeforeMin, bufferAfterMin: t.bufferAfterMin,
      minNoticeMin: t.minNoticeMin, maxDaysAhead: t.maxDaysAhead, dailyLimit: t.dailyLimit ?? "",
    });
  };

  const copy = (url: string) => { navigator.clipboard.writeText(url); toast.success("Link copied"); };
  const connectGoogle = async () => {
    try { window.location.href = await getGoogleSchedulingAuthUrl(); }
    catch (e) { toast.error(apiErrorMessage(e, "Google is not set up yet")); }
  };
  const num = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value === "" ? "" : Number(e.target.value) });

  return (
    <div className="bg-white min-h-screen space-y-6 sm:space-y-8 animate-in fade-in duration-500 font-poppins p-4 sm:p-6">
      <SchedulingHeader title="Event Types" subtitle="Meetings people can book with you. Share the link and they pick a time."
        action={<Button onClick={() => openEdit("new")} className="gap-1.5 rounded-[10px] bg-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/90 text-white"><Plus className="h-4 w-4" />New event type</Button>} />

      {profile.data && (
        <div className="rounded-[10px] border border-border/60 bg-card p-4 flex flex-wrap items-center gap-3 justify-between">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Your booking page</p>
            <p className="text-sm font-medium truncate">{bookingPageUrl(profile.data.slug)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => copy(bookingPageUrl(profile.data!.slug))}><Copy className="h-3.5 w-3.5 mr-1" />Copy</Button>
            <Button variant="outline" size="sm" onClick={() => window.open(bookingPageUrl(profile.data!.slug), "_blank")}><ExternalLink className="h-3.5 w-3.5 mr-1" />Open</Button>
          </div>
        </div>
      )}

      <div className="rounded-[10px] border border-border/60 bg-card p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-muted"><Video className="h-5 w-5 text-muted-foreground" /></div>
          <div>
            <p className="text-sm font-medium">Google Calendar & Meet</p>
            <p className="text-xs text-muted-foreground">
              {google.data?.connected
                ? `Connected as ${google.data.email}. Bookings get a Meet link and block busy times.`
                : "Connect to add a Meet link to every booking and avoid double-booking against your Google calendar."}
            </p>
          </div>
        </div>
        {google.data?.connected ? (
          <Button variant="outline" size="sm" onClick={async () => { await disconnectGoogleScheduling(); google.refetch(); }}>Disconnect</Button>
        ) : (
          <Button size="sm" onClick={connectGoogle}>Connect Google</Button>
        )}
      </div>

      <MeetScriptCard connected={!!google.data?.scriptConnected} isAdmin={isAdminUser(getUserInfo())} onChanged={() => google.refetch()} />

      {types.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (types.data?.length ?? 0) === 0 ? (
        <div className="rounded-[10px] border border-dashed border-border p-10 text-center">
          <p className="text-sm text-muted-foreground mb-3">No event types yet. Create one, for example a 30 minute intro call.</p>
          <Button onClick={() => openEdit("new")}>Create event type</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {types.data!.map((t) => (
            <div key={t.id} className="rounded-[10px] border border-border/60 bg-card overflow-hidden" style={{ borderTop: `4px solid ${t.color}` }}>
              <div className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.durationMin} min · {LOCATIONS.find((l) => l.value === t.locationType)?.label}</p>
                  </div>
                  <Switch checked={t.isActive} onCheckedChange={(v) => toggle.mutate({ id: t.id, isActive: v })} />
                </div>
                {t.description && <p className="text-xs text-muted-foreground line-clamp-2">{t.description}</p>}
                <div className="flex gap-1 pt-2">
                  <Button variant="outline" size="sm" disabled={!profile.data}
                    onClick={() => copy(bookingPageUrl(profile.data!.slug, t.slug))}><Copy className="h-3.5 w-3.5 mr-1" />Link</Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => confirm(`Delete "${t.title}"?`) && remove.mutate(t.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                </div>
                {!t.isActive && <p className="text-[11px] text-amber-600">Off: not bookable</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing === "new" ? "New event type" : "Edit event type"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="30 min intro call" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Duration (min)</Label><Input type="number" min={5} max={480} value={form.durationMin} onChange={num("durationMin")} /></div>
              <div>
                <Label>Where</Label>
                <Select value={form.locationType} onValueChange={(v) => setForm({ ...form, locationType: v as LocationType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{LOCATIONS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {form.locationType !== "google_meet" && (
              <div><Label>Details (phone number, address or link)</Label><Input value={form.locationDetail} onChange={(e) => setForm({ ...form, locationDetail: e.target.value })} /></div>
            )}
            {form.locationType === "google_meet" && !google.data?.connected && !google.data?.scriptConnected && (
              <p className="text-xs text-amber-600">Connect Google above to get a Meet link automatically. Without it, bookings are confirmed without a link.</p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Buffer before (min)</Label><Input type="number" min={0} value={form.bufferBeforeMin} onChange={num("bufferBeforeMin")} /></div>
              <div><Label>Buffer after (min)</Label><Input type="number" min={0} value={form.bufferAfterMin} onChange={num("bufferAfterMin")} /></div>
              <div><Label>Minimum notice (min)</Label><Input type="number" min={0} value={form.minNoticeMin} onChange={num("minNoticeMin")} /></div>
              <div><Label>Bookable days ahead</Label><Input type="number" min={1} max={365} value={form.maxDaysAhead} onChange={num("maxDaysAhead")} /></div>
              <div><Label>Max bookings per day</Label><Input type="number" min={1} value={form.dailyLimit} onChange={num("dailyLimit")} placeholder="No limit" /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.title.trim() || save.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
