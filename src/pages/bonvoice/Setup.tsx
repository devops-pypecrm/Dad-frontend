import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Copy, Hash, PhoneCall, Plus, Trash2, Users, Webhook, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { SectionHeading } from "@/components/dashboard-v2/SectionHeading";
import { apiErrorMessage } from "@/lib/apiError";
import { getBranches } from "@/services/settingsService";
import {
  disconnectBonvoice, saveBonvoiceOptions, getBonvoiceAgents, getBonvoiceConfig, saveBonvoiceAgent, saveBonvoiceConfig, testBonvoice,
  type BonvoiceAgent, type BonvoiceNumber,
} from "@/services/bonvoiceService";

const CARD = "rounded-[10px] border border-border/60 bg-white p-4 sm:p-6 space-y-4";
const ACCENT_BTN = "rounded-[10px] bg-[hsl(var(--chart-5))] hover:bg-[hsl(var(--chart-5))]/90 text-white";

const SELECT = "h-9 rounded-[10px] border border-border/60 bg-white px-2 text-sm";

function AgentRow({ agent, numbers }: { agent: BonvoiceAgent; numbers: BonvoiceNumber[] }) {
  const qc = useQueryClient();
  const saved = agent.mapping?.agentNumber || "";
  const savedNumberId = agent.mapping?.numberId || "";
  const savedActive = agent.mapping?.isActive !== false;
  const [value, setValue] = useState(saved);
  const [numberId, setNumberId] = useState(savedNumberId);
  const [active, setActive] = useState(savedActive);
  const done = () => qc.invalidateQueries({ queryKey: ["bonvoice-agents"] });
  const save = useMutation({
    mutationFn: () => saveBonvoiceAgent(agent.id, { agentNumber: value, numberId: numberId || null, isActive: active }),
    onSuccess: () => { toast.success("Saved"); done(); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not save")),
  });
  const remove = useMutation({
    mutationFn: () => saveBonvoiceAgent(agent.id, { agentNumber: "" }),
    onSuccess: () => { toast.success("Removed. Profile phone will be used"); done(); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not remove")),
  });
  const dirty = value !== saved || numberId !== savedNumberId || active !== savedActive;
  const name = [agent.firstName, agent.lastName].filter(Boolean).join(" ");
  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-[180px] flex-1">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{agent.email}</p>
      </div>
      <Input
        className="w-44 rounded-[10px]"
        placeholder={agent.phone ? `Uses profile: ${agent.phone}` : "Agent number"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <select className={SELECT} value={numberId} onChange={(e) => setNumberId(e.target.value)} title="Number this agent calls from">
        <option value="">Auto (branch / default)</option>
        {numbers.map((n) => <option key={n.id} value={n.id}>{n.label || n.callerId} · {n.callerId}</option>)}
      </select>
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Switch checked={active} onCheckedChange={setActive} /> Active
      </label>
      <Button size="sm" variant="outline" className="rounded-[10px]" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>Save</Button>
      {saved && <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" title="Remove mapping" disabled={remove.isPending} onClick={() => remove.mutate()}><Trash2 className="h-4 w-4" /></Button>}
    </div>
  );
}

export default function BonvoiceSettingsPage() {
  const qc = useQueryClient();
  const config = useQuery({ queryKey: ["bonvoice-config"], queryFn: getBonvoiceConfig });
  const agents = useQuery({ queryKey: ["bonvoice-agents"], queryFn: getBonvoiceAgents, enabled: !!config.data?.configured });
  const branches = useQuery({ queryKey: ["branches", "list"], queryFn: getBranches });
  const [numbers, setNumbers] = useState<BonvoiceNumber[] | null>(null);
  const [agentSearch, setAgentSearch] = useState("");
  const [edits, setForm] = useState<{ username?: string; password: string; callerId?: string; channelId?: string }>({ password: "" });
  const form = {
    username: edits.username ?? config.data?.username ?? "",
    password: edits.password,
    callerId: edits.callerId ?? config.data?.callerId ?? "",
    channelId: edits.channelId ?? config.data?.channelId ?? "1",
  };

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["bonvoice-config"] });
    qc.invalidateQueries({ queryKey: ["bonvoice-status"] });
    qc.invalidateQueries({ queryKey: ["organisation"] });
  };

  const save = useMutation({
    mutationFn: () => saveBonvoiceConfig({ ...form, password: form.password || undefined, ...(numbers ? { numbers: numbers.filter((n) => n.callerId.trim()) } : {}) }),
    onSuccess: (r) => {
      setForm({ password: "" });
      setNumbers(null);
      if (r.test?.ok) toast.success("Connected to Bonvoice");
      else toast.error(`Saved, but Bonvoice login failed: ${r.test?.message || "unknown error"}`);
      refresh();
    },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not save")),
  });
  const options = useMutation({
    mutationFn: (createLeadsFromCalls: boolean) => saveBonvoiceOptions({ createLeadsFromCalls }),
    onSuccess: () => { toast.success("Saved"); refresh(); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not save")),
  });
  const test = useMutation({
    mutationFn: testBonvoice,
    onSuccess: (r) => { toast.success(r.message); refresh(); },
    onError: (e) => { toast.error(apiErrorMessage(e, "Connection failed")); refresh(); },
  });
  const disconnect = useMutation({
    mutationFn: disconnectBonvoice,
    onSuccess: () => { toast.success("Bonvoice disconnected"); setForm({ password: "" }); refresh(); },
    onError: (e) => toast.error(apiErrorMessage(e, "Could not disconnect")),
  });

  const copy = (text: string) => { navigator.clipboard.writeText(text); toast.success("Copied"); };
  const c = config.data;
  const numberList: BonvoiceNumber[] = numbers ?? c?.numbers ?? [];
  const setNumber = (i: number, patch: Partial<BonvoiceNumber>) => setNumbers(numberList.map((n, idx) => (idx === i ? { ...n, ...patch } : n)));
  const branchList: { id: string; name: string }[] = Array.isArray(branches.data) ? branches.data : [];
  const q = agentSearch.trim().toLowerCase();
  const agentList = (agents.data || []).filter((a) => !q || `${a.firstName} ${a.lastName || ""} ${a.email}`.toLowerCase().includes(q));

  return (
    <div className="bg-white min-h-screen space-y-6 sm:space-y-8 animate-in fade-in duration-500 font-poppins p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-medium tracking-tight text-foreground flex items-center gap-2">
            <PhoneCall strokeWidth={1.5} className="h-6 w-6 text-[hsl(var(--chart-5))]" /> Bonvoice
          </h1>
          <p className="text-gray-600 tracking-tight mt-0.5 text-[12px] sm:text-[14px] opacity-80">
            Connect your own Bonvoice account to call leads from the CRM. Calls, talk time and recordings are saved on the lead automatically.
          </p>
        </div>
      </div>

      {config.isLoading ? <Skeleton className="h-64 w-full max-w-3xl rounded-[10px]" /> : (
        <div className="max-w-4xl space-y-6">
          <div className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionHeading icon={<PhoneCall strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>Account</SectionHeading>
              {c?.configured && (c.connected
                ? <span className="flex items-center gap-1 text-xs text-green-600"><CheckCircle2 className="h-4 w-4" />Connected</span>
                : <span className="flex items-center gap-1 text-xs text-red-500"><XCircle className="h-4 w-4" />Not connected{c.lastError ? `: ${c.lastError}` : ""}</span>)}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Bonvoice username</Label>
                <Input className="rounded-[10px]" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="off" /></div>
              <div className="space-y-1.5"><Label>Bonvoice password</Label>
                <Input className="rounded-[10px]" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={c?.hasPassword ? "Saved. Type to change" : ""} autoComplete="new-password" /></div>
              <div className="space-y-1.5"><Label>Caller ID (your Bonvoice number)</Label>
                <Input className="rounded-[10px]" value={form.callerId} onChange={(e) => setForm({ ...form, callerId: e.target.value })} placeholder="e.g. 4843518123" />
                <p className="text-[11px] text-muted-foreground">The number customers and agents see when Bonvoice calls them.</p></div>
              <div className="space-y-1.5"><Label>Channel ID</Label>
                <Input className="rounded-[10px]" value={form.channelId} onChange={(e) => setForm({ ...form, channelId: e.target.value })} />
                <p className="text-[11px] text-muted-foreground">Leave as 1 unless Bonvoice gave you a different one.</p></div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button className={ACCENT_BTN} disabled={save.isPending || !form.username || !form.callerId || (!form.password && !c?.hasPassword)} onClick={() => save.mutate()}>
                {save.isPending ? "Connecting…" : c?.configured ? "Save & reconnect" : "Connect"}
              </Button>
              {c?.configured && <Button variant="outline" className="rounded-[10px]" disabled={test.isPending} onClick={() => test.mutate()}>Test connection</Button>}
              {c?.configured && <Button variant="ghost" className="rounded-[10px] text-destructive" disabled={disconnect.isPending}
                onClick={() => confirm("Disconnect Bonvoice? Calling from the CRM will stop until it is connected again.") && disconnect.mutate()}>Disconnect</Button>}
            </div>
          </div>

          {c?.configured && (
            <div className={CARD}>
              <SectionHeading icon={<PhoneCall strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>Incoming calls</SectionHeading>
              <label className="flex items-start gap-3">
                <Switch checked={!!c.createLeadsFromCalls} disabled={options.isPending} onCheckedChange={(v) => options.mutate(v)} />
                <span className="text-sm">
                  Create a lead from incoming calls
                  <span className="block text-xs text-muted-foreground">
                    When a new number phones your Bonvoice number, a lead is created. It goes to the agent who answered, or to your assignment rules if nobody did.
                    Missed calls also notify the owner. Needs the call-updates address below to be set in your Bonvoice panel.
                  </span>
                </span>
              </label>
            </div>
          )}

          {c?.configured && (
            <div className={CARD}>
              <SectionHeading icon={<Hash strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>More Bonvoice numbers</SectionHeading>
              <p className="text-xs text-muted-foreground">
                Optional. If your branches or teams use different Bonvoice numbers, add them here. A call uses the agent's own number if one is set below,
                otherwise the number of the lead's branch, otherwise the main Caller ID above.
              </p>
              <div className="space-y-2">
                {numberList.map((n, i) => (
                  <div key={n.id} className="flex flex-wrap items-center gap-2">
                    <Input className="w-36 rounded-[10px]" placeholder="Name (e.g. Kochi)" value={n.label} onChange={(e) => setNumber(i, { label: e.target.value })} />
                    <Input className="w-40 rounded-[10px]" placeholder="Bonvoice number" value={n.callerId} onChange={(e) => setNumber(i, { callerId: e.target.value })} />
                    <Input className="w-16 rounded-[10px]" placeholder="Ch." title="Channel ID" value={n.channelId} onChange={(e) => setNumber(i, { channelId: e.target.value })} />
                    <select className={SELECT} value={n.branchId || ""} onChange={(e) => setNumber(i, { branchId: e.target.value || null })}>
                      <option value="">Any branch</option>
                      {branchList.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => setNumbers(numberList.filter((_, idx) => idx !== i))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="rounded-[10px]" onClick={() => setNumbers([...numberList, { id: `n${Date.now()}`, label: "", callerId: "", channelId: "1", branchId: null }])}>
                  <Plus className="mr-1 h-4 w-4" /> Add number
                </Button>
                {numbers && <Button size="sm" className={ACCENT_BTN} disabled={save.isPending} onClick={() => save.mutate()}>Save numbers</Button>}
              </div>
            </div>
          )}

          {c?.configured && (
            <div className={CARD}>
              <SectionHeading icon={<Users strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>Agent phone numbers</SectionHeading>
              <p className="text-xs text-muted-foreground">
                When someone clicks "Call via Bonvoice", Bonvoice first rings this number, then connects the customer. If left empty, the phone number on the user's profile is used.
              </p>
              <Input className="max-w-xs rounded-[10px]" placeholder="Search agents" value={agentSearch} onChange={(e) => setAgentSearch(e.target.value)} />
              <div className="divide-y divide-border/50">
                {agents.isLoading ? <Skeleton className="h-24 w-full rounded-[10px]" /> : agentList.map((a) => (
                  <AgentRow key={`${a.id}:${a.mapping?.agentNumber || ""}:${a.mapping?.numberId || ""}:${a.mapping?.isActive}`} agent={a} numbers={c?.numbers || []} />
                ))}
              </div>
            </div>
          )}

          {c?.webhookUrl && (
            <div className={CARD}>
              <SectionHeading icon={<Webhook strokeWidth={1.25} className="h-5 w-5 text-[hsl(var(--chart-5))]" />}>Call updates (recommended)</SectionHeading>
              <p className="text-xs text-muted-foreground">
                Paste this address into your Bonvoice panel as the webhook / call-event URL. It saves calls the moment they end, including incoming calls and calls dialled from Bonvoice directly.
                Without it, calls made from the CRM are still updated, a few minutes after they end.
              </p>
              <div className="flex gap-2">
                <Input readOnly value={c.webhookUrl} className="rounded-[10px] font-mono text-xs" />
                <Button variant="outline" className="rounded-[10px]" onClick={() => copy(c.webhookUrl!)}><Copy className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
