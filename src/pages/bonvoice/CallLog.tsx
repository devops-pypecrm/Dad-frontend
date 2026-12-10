import { useState, Fragment } from "react";
import { CallAiBody, CallAiToggleButton } from "@/components/calls/CallAiSummary";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, Clock, PhoneCall, PhoneMissed, PhoneOff, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/dashboard-v2/SectionHeading";
import { DateRangeDropdown, getDefaultDateRange, type DateRangeValue } from "@/components/dashboard-v2/DateRangeDropdown";
import { getBonvoiceCalls, getBonvoiceStatus, type BonvoiceCall } from "@/services/bonvoiceService";
import { formatIST } from "@/lib/dateUtils";
import { getUserInfo, isAdmin } from "@/lib/utils";

const fmtTalk = (secs: number) => {
  if (!secs) return "0s";
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`;
};

function statusOf(c: BonvoiceCall): { label: string; cls: string } {
  if (c.callStatus === "initiated" || c.callStatus === "answered") return { label: "In progress", cls: "bg-blue-50 text-blue-600" };
  if (c.callStatus === "failed") return { label: "Agent didn't answer", cls: "bg-amber-50 text-amber-700" };
  if ((c.hardwareDuration || 0) > 0) return { label: "Connected", cls: "bg-green-50 text-green-700" };
  if (c.callStatus === "missed") return { label: "Missed", cls: "bg-red-50 text-red-600" };
  return { label: "Not answered", cls: "bg-gray-100 text-gray-600" };
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="rounded-[10px] border border-border/60 bg-white p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
      <p className="mt-1 text-2xl font-medium tracking-tight">{value}</p>
    </div>
  );
}

export default function BonvoiceCallLogPage() {
  const admin = isAdmin(getUserInfo());
  const [range, setRange] = useState<DateRangeValue>(getDefaultDateRange());
  const [page, setPage] = useState(1);
  const [aiOpen, setAiOpen] = useState<Set<string>>(new Set());
  const toggleAi = (id: string) => setAiOpen((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const today = format(new Date(), "yyyy-MM-dd");
  const startDate = range.period === "allTime" ? undefined : range.startDate || today;
  const endDate = range.period === "allTime" ? undefined : range.endDate || today;

  const status = useQuery({ queryKey: ["bonvoice-status"], queryFn: getBonvoiceStatus, retry: false });
  const calls = useQuery({
    queryKey: ["bonvoice-calls", startDate, endDate, page],
    queryFn: () => getBonvoiceCalls({ startDate, endDate, page, limit: 50 }),
  });
  const d = calls.data;
  const pages = d ? Math.max(1, Math.ceil(d.total / d.limit)) : 1;

  return (
    <div className="bg-white min-h-screen space-y-6 sm:space-y-8 animate-in fade-in duration-500 font-poppins p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-medium tracking-tight text-foreground flex items-center gap-2">
            <PhoneCall strokeWidth={1.5} className="h-6 w-6 text-[hsl(var(--chart-5))]" /> Bonvoice Call Log
          </h1>
          <p className="text-gray-600 tracking-tight mt-0.5 text-[12px] sm:text-[14px] opacity-80">
            Every call made or received through Bonvoice, with talk time and recordings.
          </p>
        </div>
        <DateRangeDropdown value={range} onChange={(v) => { setRange(v); setPage(1); }} variant="accent" />
      </div>

      {status.data && !status.data.enabled && (
        <div className="rounded-[10px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 flex flex-wrap items-center justify-between gap-3">
          <span>Bonvoice is not connected yet, so calls can't be placed from the CRM.</span>
          {admin && <Button asChild size="sm" variant="outline" className="rounded-[10px]"><Link to="/bonvoice/setup"><Settings2 className="h-4 w-4 mr-1" />Connect Bonvoice</Link></Button>}
        </div>
      )}

      {calls.isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-[10px]" />)}</div>
          <Skeleton className="h-72 w-full rounded-[10px]" />
        </div>
      ) : calls.isError ? (
        <div className="rounded-[10px] border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-red-500">Could not load calls. Please try again.</div>
      ) : d && (
        <>
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            <Stat icon={<PhoneCall className="h-4 w-4" />} label="Total calls" value={d.summary.total} />
            <Stat icon={<ArrowUpRight className="h-4 w-4 text-green-600" />} label="Connected" value={d.summary.connected} />
            <Stat icon={<PhoneOff className="h-4 w-4 text-gray-500" />} label="Not connected" value={d.summary.notConnected} />
            <Stat icon={<Clock className="h-4 w-4 text-[hsl(var(--chart-5))]" />} label="Talk time" value={fmtTalk(d.summary.talkSeconds)} />
          </div>

          <div className="rounded-[10px] border border-border/60 bg-white p-4 sm:p-6 space-y-4">
            <SectionHeading icon={<PhoneMissed strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>Calls</SectionHeading>
            {d.items.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No Bonvoice calls in this period. Use the Bonvoice call button on a lead to place one.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground border-b border-border/60">
                      <th className="py-2 pr-4 font-normal">When</th>
                      <th className="py-2 pr-4 font-normal">Lead</th>
                      <th className="py-2 pr-4 font-normal">Number</th>
                      <th className="py-2 pr-4 font-normal">Agent</th>
                      <th className="py-2 pr-4 font-normal">Status</th>
                      <th className="py-2 pr-4 font-normal">Talk time</th>
                      <th className="py-2 pr-4 font-normal">Recording</th>
                      <th className="py-2 font-normal">AI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((c) => {
                      const st = statusOf(c);
                      return (
                        <Fragment key={c.id}>
                        <tr className="border-b border-border/40 last:border-0">
                          <td className="py-2.5 pr-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              {c.direction === "inbound" ? <ArrowDownLeft className="h-3.5 w-3.5 text-blue-500" /> : <ArrowUpRight className="h-3.5 w-3.5 text-green-600" />}
                              {formatIST(c.date, "d MMM, h:mm a")}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4">
                            {c.lead ? <Link to={`/leads/${c.lead.id}`} className="hover:underline text-[hsl(var(--chart-5))]">{[c.lead.firstName, c.lead.lastName].filter(Boolean).join(" ")}</Link> : <span className="text-muted-foreground">Not in CRM</span>}
                          </td>
                          <td className="py-2.5 pr-4 whitespace-nowrap">{c.phoneNumber || "—"}</td>
                          <td className="py-2.5 pr-4 whitespace-nowrap">{c.createdBy ? [c.createdBy.firstName, c.createdBy.lastName].filter(Boolean).join(" ") : "—"}</td>
                          <td className="py-2.5 pr-4"><span className={`rounded-full px-2 py-0.5 text-xs whitespace-nowrap ${st.cls}`}>{st.label}</span></td>
                          <td className="py-2.5 pr-4 whitespace-nowrap">{fmtTalk(c.hardwareDuration || 0)}</td>
                          <td className="py-2.5 pr-4">{c.recordingUrl ? <audio controls preload="none" src={c.recordingUrl} className="h-8 w-48" /> : <span className="text-muted-foreground">—</span>}</td>
                          <td className="py-2.5">{c.recordingUrl ? <CallAiToggleButton open={aiOpen.has(c.id)} onClick={() => toggleAi(c.id)} /> : null}</td>
                        </tr>
                        {aiOpen.has(c.id) && (
                          <tr><td colSpan={8} className="pb-3"><CallAiBody interactionId={c.id} hasRecording={!!c.recordingUrl} /></td></tr>
                        )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {pages > 1 && (
              <div className="flex items-center justify-end gap-2 text-xs">
                <Button size="sm" variant="outline" className="rounded-[10px]" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="text-muted-foreground">Page {page} of {pages}</span>
                <Button size="sm" variant="outline" className="rounded-[10px]" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
