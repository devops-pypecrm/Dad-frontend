import { useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Copy, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { apiErrorMessage } from "@/lib/apiError";
import { removeMeetScript, saveMeetScript } from "@/services/schedulingService";

const SCRIPT = `// PypeCRM: creates Google Calendar events with a Meet link. Free.
// Set a long random SECRET below and use the same one in PypeCRM.
const SECRET = 'PASTE_A_LONG_RANDOM_SECRET';

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return out({ error: 'unauthorized' });
    if (d.action === 'ping') return out({ ok: true });
    if (d.action === 'delete') {
      try { Calendar.Events.remove('primary', d.eventId, { sendUpdates: 'none' }); } catch (err) {}
      return out({ ok: true });
    }
    if (d.action === 'busy') {
      const r = Calendar.Freebusy.query({ timeMin: d.from, timeMax: d.to, items: [{ id: 'primary' }] });
      return out({ busy: (r.calendars.primary.busy || []) });
    }
    const ev = Calendar.Events.insert({
      summary: d.summary,
      description: d.description,
      start: { dateTime: d.start },
      end: { dateTime: d.end },
      attendees: [{ email: d.attendeeEmail, displayName: d.attendeeName }],
      conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } }
    }, 'primary', { conferenceDataVersion: 1, sendUpdates: 'none' });
    return out({ eventId: ev.id, meetUrl: ev.hangoutLink });
  } catch (err) {
    return out({ error: String(err) });
  }
}`;

export default function MeetScriptCard({ connected, isAdmin, onChanged }: { connected: boolean; isAdmin: boolean; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try { await saveMeetScript({ url, secret, shared }); toast.success("Connected. Meet links will use your script"); setSecret(""); onChanged(); }
    catch (e) { toast.error(apiErrorMessage(e, "Could not connect")); }
    finally { setBusy(false); }
  };

  return (
    <div className="rounded-[10px] border border-border/60 bg-card p-4 space-y-3">
      <button className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen(!open)}>
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-muted"><Code2 className="h-5 w-5 text-muted-foreground" /></span>
          <span>
            <span className="block text-sm font-medium">Free Meet links with Google Apps Script {connected && <span className="ml-1 text-xs text-green-600">Connected</span>}</span>
            <span className="block text-xs text-muted-foreground">No Google sign-in approval needed. Paste a small script from your own Google account.</span>
          </span>
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            <li>Open script.google.com while signed in to the Google account whose calendar should hold the meetings, and click New project.</li>
            <li>Paste the script below. Change the SECRET to a long random text.</li>
            <li>In the left menu click Services (+), add "Google Calendar API", and keep the default name Calendar.</li>
            <li>Click Deploy, New deployment, type Web app. Execute as: Me. Who has access: Anyone. Approve the permissions it asks for.</li>
            <li>Copy the Web app URL and paste it below with the same secret.</li>
          </ol>
          <div className="relative">
            <pre className="max-h-56 overflow-auto rounded-[10px] bg-muted p-3 text-[11px] leading-snug">{SCRIPT}</pre>
            <Button size="sm" variant="outline" className="absolute right-2 top-2 h-7 rounded-[8px]" onClick={() => { navigator.clipboard.writeText(SCRIPT); toast.success("Script copied"); }}>
              <Copy className="mr-1 h-3.5 w-3.5" /> Copy
            </Button>
          </div>
          <Input className="rounded-[10px]" placeholder="Web app URL (https://script.google.com/macros/s/…/exec)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Input className="rounded-[10px]" type="password" placeholder="Secret (same as in the script)" value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete="new-password" />
          {isAdmin && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Switch checked={shared} onCheckedChange={setShared} /> Use this script for everyone in my organisation
            </label>
          )}
          <div className="flex gap-2">
            <Button size="sm" disabled={busy || !url || !secret} onClick={save}>{busy ? "Checking…" : "Save and test"}</Button>
            {connected && <Button size="sm" variant="outline" onClick={async () => { await removeMeetScript(); toast.success("Removed"); onChanged(); }}>Remove</Button>}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Meetings are created on the Google account that owns the script, and invitees get the link in our confirmation email.
            Google allows roughly 5,000 new events a day per account, which is plenty for normal use.
          </p>
        </div>
      )}
    </div>
  );
}
