import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Clock, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageLoader } from "@/components/ui/page-loader";
import { apiErrorMessage } from "@/lib/apiError";
import {
  getPublicEventType, getPublicHost, getPublicSlots, publicBook,
  type PublicEventType,
} from "@/services/schedulingService";

const myTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const dayKey = (iso: string, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const timeLabel = (iso: string, tz: string) => new Intl.DateTimeFormat(undefined, { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const dayLabel = (key: string) => new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${key}T12:00:00`));

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[hsl(var(--background))] px-4 py-10 font-poppins"><div className="mx-auto max-w-3xl">{children}</div></div>;
}

/** /book/:hostSlug lists the host's event types */
export function PublicHostPage() {
  const { hostSlug = "" } = useParams();
  const [data, setData] = useState<Awaited<ReturnType<typeof getPublicHost>> | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { getPublicHost(hostSlug).then(setData).catch(() => setMissing(true)); }, [hostSlug]);
  if (missing) return <Shell><p className="text-center text-muted-foreground">This booking page does not exist.</p></Shell>;
  if (!data) return <PageLoader text="Loading…" />;
  return (
    <Shell>
      <h1 className="text-2xl font-semibold">{data.host.name}</h1>
      <p className="text-sm text-muted-foreground mb-6">Pick a meeting type to see available times.</p>
      <div className="space-y-3">
        {data.eventTypes.length === 0 && <p className="text-sm text-muted-foreground">No meeting types are open for booking.</p>}
        {data.eventTypes.map((t: PublicEventType) => (
          <Link key={t.slug} to={`/book/${hostSlug}/${t.slug}`} className="block rounded-[1rem] border border-border/60 bg-card p-4 hover:shadow-md transition-all" style={{ borderLeft: `4px solid ${t.color}` }}>
            <p className="font-semibold">{t.title}</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Clock className="h-3 w-3" />{t.durationMin} min</p>
            {t.description && <p className="text-xs text-muted-foreground mt-1">{t.description}</p>}
          </Link>
        ))}
      </div>
    </Shell>
  );
}

/** Reusable slot picker, used for booking and rescheduling */
export function SlotPicker({ hostSlug, eventSlug, onPick }: { hostSlug: string; eventSlug: string; onPick: (iso: string, tz: string) => void }) {
  const [tz, setTz] = useState(myTz());
  const [slots, setSlots] = useState<string[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const from = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const to = new Date(Date.now() + 46 * 86400000).toISOString().slice(0, 10);
    getPublicSlots(hostSlug, eventSlug, from, to).then((r) => setSlots(r.slots)).catch((e) => setErr(apiErrorMessage(e, "Could not load times")));
  }, [hostSlug, eventSlug]);

  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    (slots || []).forEach((s) => { const k = dayKey(s, tz); m.set(k, [...(m.get(k) || []), s]); });
    return m;
  }, [slots, tz]);
  const days = [...byDay.keys()].sort();
  const activeDay = day && byDay.has(day) ? day : days[0];

  if (err) return <p className="text-sm text-destructive">{err}</p>;
  if (!slots) return <p className="text-sm text-muted-foreground">Loading times…</p>;
  if (days.length === 0) return <p className="text-sm text-muted-foreground">No times are open right now. Please check back later.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        Times shown in
        <Input className="h-8 w-56 text-xs" value={tz} onChange={(e) => setTz(e.target.value)} onBlur={() => { try { new Intl.DateTimeFormat(undefined, { timeZone: tz }); } catch { setTz(myTz()); } }} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => (
          <button key={d} onClick={() => setDay(d)} className={`shrink-0 rounded-[10px] border px-3 py-2 text-xs ${d === activeDay ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border/60"}`}>
            {new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00`))}
          </button>
        ))}
      </div>
      {activeDay && (
        <div>
          <p className="text-sm font-medium mb-2">{dayLabel(activeDay)}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {(byDay.get(activeDay) || []).map((s) => (
              <Button key={s} variant="outline" size="sm" className="rounded-[10px]" onClick={() => onPick(s, tz)}>{timeLabel(s, tz)}</Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** /book/:hostSlug/:eventSlug */
export function PublicEventPage() {
  const { hostSlug = "", eventSlug = "" } = useParams();
  const [info, setInfo] = useState<Awaited<ReturnType<typeof getPublicEventType>> | null>(null);
  const [missing, setMissing] = useState(false);
  const [picked, setPicked] = useState<{ iso: string; tz: string } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ token: string; startTime: string; meetUrl: string | null } | null>(null);

  useEffect(() => { getPublicEventType(hostSlug, eventSlug).then(setInfo).catch(() => setMissing(true)); }, [hostSlug, eventSlug]);
  if (missing) return <Shell><p className="text-center text-muted-foreground">This meeting type is not available.</p></Shell>;
  if (!info) return <PageLoader text="Loading…" />;
  const et = info.eventType;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!picked) return;
    setBusy(true); setErr("");
    try {
      const r = await publicBook(hostSlug, eventSlug, { ...form, start: picked.iso, timezone: picked.tz });
      setDone(r);
    } catch (ex) {
      setErr(apiErrorMessage(ex, "Could not book this time"));
      if ((ex as { response?: { status?: number } })?.response?.status === 409) setPicked(null);
    } finally { setBusy(false); }
  };

  if (done && picked) {
    return (
      <Shell>
        <div className="rounded-[1.5rem] bg-card p-8 text-center space-y-3 shadow-sm">
          <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
          <h1 className="text-xl font-semibold">You are booked</h1>
          <p className="text-sm">{et.title} with {info.host.name}</p>
          <p className="text-sm font-medium">{new Intl.DateTimeFormat(undefined, { timeZone: picked.tz, dateStyle: "full", timeStyle: "short" }).format(new Date(done.startTime))}</p>
          {done.meetUrl && <a href={done.meetUrl} className="inline-flex items-center gap-1 text-sm text-primary underline"><Video className="h-4 w-4" />Google Meet link</a>}
          <p className="text-xs text-muted-foreground">A confirmation was sent to {form.email}.</p>
          <Link to={`/booking/${done.token}`} className="text-xs underline text-muted-foreground">Reschedule or cancel</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="rounded-[1.5rem] bg-card p-6 sm:p-8 shadow-sm space-y-6" style={{ borderTop: `4px solid ${et.color}` }}>
        <div>
          <p className="text-sm text-muted-foreground">{info.host.name}</p>
          <h1 className="text-2xl font-semibold">{et.title}</h1>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Clock className="h-3 w-3" />{et.durationMin} min{et.locationType === "google_meet" ? " · Google Meet" : ""}</p>
          {et.description && <p className="text-sm text-muted-foreground mt-2">{et.description}</p>}
        </div>
        {!picked ? (
          <SlotPicker hostSlug={hostSlug} eventSlug={eventSlug} onPick={(iso, tz) => setPicked({ iso, tz })} />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <p className="text-sm font-medium">
              {new Intl.DateTimeFormat(undefined, { timeZone: picked.tz, dateStyle: "full", timeStyle: "short" }).format(new Date(picked.iso))}
              <button type="button" className="ml-2 text-xs underline text-muted-foreground" onClick={() => setPicked(null)}>change</button>
            </p>
            <div><Label>Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Email</Label><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>Phone (optional)</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>Anything we should know? (optional)</Label><Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Booking…" : "Confirm booking"}</Button>
          </form>
        )}
        {err && !picked && <p className="text-sm text-destructive">{err}</p>}
      </div>
    </Shell>
  );
}
