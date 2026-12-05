import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { apiErrorMessage } from "@/lib/apiError";
import { cancelPublicBooking, getPublicBooking, reschedulePublicBooking, type PublicBooking } from "@/services/schedulingService";
import { SlotPicker } from "./PublicBooking";

/** /booking/:token — invitee cancels or reschedules */
export default function ManageBookingPage() {
  const { token = "" } = useParams();
  const [b, setB] = useState<PublicBooking | null>(null);
  const [missing, setMissing] = useState(false);
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = (t = token) => getPublicBooking(t).then(setB).catch(() => setMissing(true));
  useEffect(() => { load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (missing) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Booking not found.</div>;
  if (!b) return <PageLoader text="Loading…" />;
  const when = new Intl.DateTimeFormat(undefined, { timeZone: b.inviteeTimezone, dateStyle: "full", timeStyle: "short" }).format(new Date(b.startTime));

  const cancel = async () => {
    if (!confirm("Cancel this meeting?")) return;
    setBusy(true);
    try { await cancelPublicBooking(token); setMsg("Your booking was cancelled."); await load(); }
    catch (e) { setMsg(apiErrorMessage(e, "Could not cancel")); } finally { setBusy(false); }
  };
  const reschedule = async (iso: string) => {
    setBusy(true);
    try { const r = await reschedulePublicBooking(token, iso); window.location.href = `/booking/${r.token}`; }
    catch (e) { setMsg(apiErrorMessage(e, "Could not reschedule")); setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] px-4 py-10 font-poppins">
      <div className="mx-auto max-w-xl rounded-[1.5rem] bg-card p-6 sm:p-8 shadow-sm space-y-4" style={{ borderTop: `4px solid ${b.eventType.color}` }}>
        <h1 className="text-xl font-semibold">{b.eventType.title} with {b.host.name}</h1>
        <p className="text-sm">{when}</p>
        {b.status === "cancelled" ? <p className="text-sm text-amber-600">This booking is cancelled.</p> : (
          <>
            {b.meetUrl && <a className="text-sm underline text-primary" href={b.meetUrl}>Google Meet link</a>}
            {mode === "view" ? (
              <div className="flex gap-2 pt-2">
                <Button variant="outline" disabled={busy} onClick={() => setMode("reschedule")}>Reschedule</Button>
                <Button variant="outline" disabled={busy} onClick={cancel}>Cancel meeting</Button>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-sm font-medium">Pick a new time</p>
                <SlotPicker hostSlug={b.hostSlug} eventSlug={b.eventType.slug} onPick={(iso) => reschedule(iso)} />
                <Button variant="ghost" size="sm" onClick={() => setMode("view")}>Back</Button>
              </div>
            )}
          </>
        )}
        {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      </div>
    </div>
  );
}
