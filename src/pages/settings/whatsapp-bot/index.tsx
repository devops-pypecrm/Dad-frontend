import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Bot, Loader2, ShieldAlert, Smartphone, MessageCircle, Pause, Play, LogOut } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  getWaBotSettings, updateWaBotSettings, acknowledgeWaBotRisk, connectWaBot, getWaBotConnection, disconnectWaBot,
  getWaBotChats, getWaBotChatMessages, setWaBotChatPaused, type WaBotSettings,
} from '@/services/waBotService';

type Err = { response?: { data?: { message?: string } } };
const errMsg = (e: Err) => e?.response?.data?.message || 'Something went wrong';

const RISKS = [
  'This uses an unofficial connection to WhatsApp, not the official WhatsApp Business API. WhatsApp does not permit it, and the number can be restricted or permanently banned at any time, with no notice.',
  'Use a spare number and SIM that you can afford to lose. Do not use your main business number.',
  'The bot only answers people who message you first. It never starts a conversation. Keep it that way.',
  'Replies are written by AI and can be wrong. Do not rely on it for prices, promises or anything legal.',
  'If WhatsApp shows any warning, stop the bot straight away.',
];

function RiskNotice({ onAccept, busy }: { onAccept: () => void; busy: boolean }) {
  const [checked, setChecked] = useState(false);
  return (
    <Card className="border-amber-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-amber-600" /> Please read before you start</CardTitle>
        <CardDescription>You need to accept these points once before the bot can be connected.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="list-disc space-y-2 pl-5 text-sm">{RISKS.map((r) => <li key={r}>{r}</li>)}</ul>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          I understand the risk and want to continue with a number I can afford to lose.
        </label>
        <Button disabled={!checked || busy} onClick={onAccept}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}I accept</Button>
      </CardContent>
    </Card>
  );
}

function ConnectionCard({ s }: { s: WaBotSettings }) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(s.status === 'connecting' || s.status === 'qr');
  const { data: conn } = useQuery({
    queryKey: ['wa-bot-connection'], queryFn: getWaBotConnection,
    refetchInterval: active || s.status !== 'connected' ? 3000 : 15000,
  });
  useEffect(() => { if (conn?.status === 'connected' && s.status !== 'connected') qc.invalidateQueries({ queryKey: ['wa-bot-settings'] }); }, [conn?.status, s.status, qc]);
  const start = useMutation({ mutationFn: () => connectWaBot(phone || undefined), onSuccess: () => { setActive(true); toast.success('Starting. A QR code will appear in a few seconds.'); }, onError: (e: Err) => toast.error(errMsg(e)) });
  const stop = useMutation({ mutationFn: disconnectWaBot, onSuccess: () => { setActive(false); qc.invalidateQueries({ queryKey: ['wa-bot-settings'] }); qc.invalidateQueries({ queryKey: ['wa-bot-connection'] }); toast.success('Disconnected') }, onError: (e: Err) => toast.error(errMsg(e)) });
  const status = conn?.status || s.status;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Smartphone className="h-5 w-5" /> WhatsApp number</CardTitle>
        <CardDescription>Link the spare number, like WhatsApp Web. The login is saved on the server so it stays connected.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {conn && !conn.serviceUp && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">The WhatsApp bot service is not running on the server. {conn.error}</p>}
        {s.lastError && status !== 'connected' && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{s.lastError}</p>}
        {status === 'connected' ? (
          <div className="flex items-center justify-between">
            <p className="text-sm">Connected as <b>+{s.connectedNumber || conn?.number}</b></p>
            <Button variant="outline" size="sm" disabled={stop.isPending} onClick={() => { if (confirm('Disconnect and log this number out of the bot?')) stop.mutate(); }}><LogOut className="mr-2 h-4 w-4" />Disconnect</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {conn?.qr && (
              <div className="space-y-2">
                <img src={conn.qr} alt="WhatsApp QR code" className="h-56 w-56 rounded-md border" />
                <p className="text-sm text-muted-foreground">On the spare phone: WhatsApp → Linked devices → Link a device → scan this code.</p>
              </div>
            )}
            {conn?.pairingCode && (
              <p className="text-sm">Or enter this code on the phone (Link with phone number instead): <b className="text-lg tracking-widest">{conn.pairingCode}</b></p>
            )}
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <Label htmlFor="pairPhone">Phone number for a pairing code (optional)</Label>
                <Input id="pairPhone" placeholder="e.g. 919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-64" />
              </div>
              <Button disabled={start.isPending} onClick={() => start.mutate()}>{start.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{active ? 'Restart' : 'Connect number'}</Button>
            </div>
            {active && !conn?.qr && <p className="text-sm text-muted-foreground">Waiting for the QR code…</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SettingsCard({ s }: { s: WaBotSettings }) {
  const qc = useQueryClient();
  const [f, setF] = useState(s);
  const save = useMutation({
    mutationFn: (d: Partial<WaBotSettings>) => updateWaBotSettings(d),
    onSuccess: (d) => { qc.setQueryData(['wa-bot-settings'], d); setF(d); toast.success('Saved'); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const num = (k: keyof WaBotSettings, v: string) => setF({ ...f, [k]: v === '' ? 0 : Number(v) } as WaBotSettings);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Bot className="h-5 w-5" /> Bot behaviour</CardTitle>
        <CardDescription>Uses the AI provider chosen in AI Insights settings. Every chat becomes a lead in the CRM.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <Label>Bot is on</Label>
            <p className="text-sm text-muted-foreground">{s.status === 'connected' ? 'Replies to new messages automatically.' : 'Connect a number first.'}</p>
          </div>
          <Switch checked={s.enabled} disabled={s.status !== 'connected' || save.isPending} onCheckedChange={(v) => save.mutate({ enabled: v })} />
        </div>
        <div>
          <Label>Business name</Label>
          <Input value={f.businessName} onChange={(e) => setF({ ...f, businessName: e.target.value })} placeholder="Used in the prompt as {business}" />
        </div>
        <div>
          <Label>Instructions for the AI</Label>
          <Textarea rows={9} value={f.systemPrompt || f.defaultPrompt} onChange={(e) => setF({ ...f, systemPrompt: e.target.value })} />
          <p className="mt-1 text-xs text-muted-foreground">Say who you are, what you sell and what the bot must not do. Use {'{business}'} for the business name.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><Label>New chats per day (max)</Label><Input type="number" value={f.dailyChatCap} onChange={(e) => num('dailyChatCap', e.target.value)} /></div>
          <div><Label>Wait before reply, from (sec)</Label><Input type="number" value={f.minDelaySec} onChange={(e) => num('minDelaySec', e.target.value)} /></div>
          <div><Label>Wait before reply, to (sec)</Label><Input type="number" value={f.maxDelaySec} onChange={(e) => num('maxDelaySec', e.target.value)} /></div>
          <div><Label>Messages remembered per chat</Label><Input type="number" value={f.historyLimit} onChange={(e) => num('historyLimit', e.target.value)} /></div>
          <div><Label>Max reply length (tokens)</Label><Input type="number" value={f.maxReplyTokens} onChange={(e) => num('maxReplyTokens', e.target.value)} /></div>
          <div><Label>Pause after you reply (hours)</Label><Input type="number" value={f.pauseHoursOnHuman} onChange={(e) => num('pauseHoursOnHuman', e.target.value)} /></div>
        </div>
        <div>
          <Label>Alert my WhatsApp when a lead is serious (optional)</Label>
          <Input value={f.notifyPhone} onChange={(e) => setF({ ...f, notifyPhone: e.target.value })} placeholder="Your own number, e.g. 919876543210" className="max-w-sm" />
          <p className="mt-1 text-xs text-muted-foreground">The lead&apos;s owner always gets an in-app alert as well.</p>
        </div>
        <Button disabled={save.isPending} onClick={() => save.mutate({ ...f, systemPrompt: f.systemPrompt === f.defaultPrompt ? '' : f.systemPrompt })}>
          {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save settings
        </Button>
      </CardContent>
    </Card>
  );
}

function ChatsCard() {
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const { data: chats } = useQuery({ queryKey: ['wa-bot-chats'], queryFn: getWaBotChats, refetchInterval: 15000 });
  const { data: thread } = useQuery({ queryKey: ['wa-bot-thread', open], queryFn: () => getWaBotChatMessages(open as string), enabled: !!open, refetchInterval: 10000 });
  const toggle = useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) => setWaBotChatPaused(id, paused),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wa-bot-chats'] }); qc.invalidateQueries({ queryKey: ['wa-bot-thread'] }); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const isPaused = (c: { paused: boolean; pausedUntil: string | null }) => c.paused || (!!c.pausedUntil && new Date(c.pausedUntil) > new Date());

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><MessageCircle className="h-5 w-5" /> Chats</CardTitle>
        <CardDescription>If you reply from the phone yourself, the bot pauses that chat automatically. You can also pause or resume it here.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {!chats?.length && <p className="text-sm text-muted-foreground">No chats yet.</p>}
        {chats?.map((c) => (
          <div key={c.id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button className="text-left" onClick={() => setOpen(open === c.id ? null : c.id)}>
                <p className="font-medium">{c.collected?.name || c.name || `+${c.phone}`} {c.isSerious && <span className="ml-1 rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-700">Serious</span>}</p>
                <p className="text-xs text-muted-foreground">+{c.phone}{c.collected?.need ? ` · ${c.collected.need}` : ''}{isPaused(c) ? ` · Bot paused (${c.pauseReason?.replace(/_/g, ' ') || 'paused'})` : ''}</p>
              </button>
              <div className="flex gap-2">
                {c.leadId && <Link to={`/leads/${c.leadId}`}><Button size="sm" variant="outline">Open lead</Button></Link>}
                <Button size="sm" variant="outline" onClick={() => toggle.mutate({ id: c.id, paused: !isPaused(c) })}>
                  {isPaused(c) ? <><Play className="mr-1 h-3.5 w-3.5" />Resume bot</> : <><Pause className="mr-1 h-3.5 w-3.5" />Pause bot</>}
                </Button>
              </div>
            </div>
            {open === c.id && (
              <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto rounded-md bg-muted/40 p-3">
                {thread?.messages.map((m) => (
                  <div key={m.id} className={`flex ${m.direction === 'in' ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-[80%] rounded-lg px-3 py-1.5 text-sm ${m.direction === 'in' ? 'bg-white' : m.byBot ? 'bg-green-100' : 'bg-blue-100'}`}>
                      {m.text}
                      <div className="text-[10px] text-muted-foreground">{m.direction === 'in' ? 'Customer' : m.byBot ? 'Bot' : 'You'}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function WhatsAppBotSettingsPage() {
  const qc = useQueryClient();
  const { data: s, isLoading } = useQuery({ queryKey: ['wa-bot-settings'], queryFn: getWaBotSettings });
  const ack = useMutation({ mutationFn: acknowledgeWaBotRisk, onSuccess: (d) => qc.setQueryData(['wa-bot-settings'], d), onError: (e: Err) => toast.error(errMsg(e)) });

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <div>
        <Link to="/settings" className="mb-2 inline-flex items-center text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="mr-1 h-4 w-4" />Settings</Link>
        <h1 className="text-2xl font-bold">WhatsApp auto-reply bot</h1>
        <p className="text-muted-foreground">An AI that answers people who message your spare WhatsApp number, asks what they need and saves them as leads.</p>
      </div>
      {isLoading || !s ? <Loader2 className="h-6 w-6 animate-spin" /> : !s.riskAcknowledgedAt ? (
        <RiskNotice onAccept={() => ack.mutate()} busy={ack.isPending} />
      ) : (
        <>
          {s.status === 'banned_suspected' && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">WhatsApp refused the connection. The number may be restricted, so the bot has been stopped. Do not reconnect until you have checked the phone.</p>}
          <ConnectionCard s={s} />
          <SettingsCard s={s} />
          <ChatsCard />
        </>
      )}
    </div>
  );
}
