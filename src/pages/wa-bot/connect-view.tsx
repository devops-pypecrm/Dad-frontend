import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogOut, Smartphone, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { WA } from '@/components/WhatsApp/inbox/wa';
import { getWaBotSettings, updateWaBotSettings, connectWaBot, getWaBotConnection, disconnectWaBot, getWaMine, updateWaMine, connectWaMine, getWaMineConnection, disconnectWaMine } from '@/services/waBotService';
import { WaPage, WaCard, WaButton, WaInput, WaLabel, WaSwitch } from './shared';
import { errMsg, type Err } from './util';

const STEPS = [
  'Open WhatsApp on the phone you want to link',
  'Tap the menu (⋮) or Settings, then Linked devices',
  'Tap Link a device',
  'Point the phone at the code on this screen',
];

function Notice({ tone, children }: { tone: 'red' | 'amber'; children: React.ReactNode }) {
  const c = tone === 'red' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200';
  return <div className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${c}`}><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div>{children}</div></div>;
}

export function ConnectView({ mine = false }: { mine?: boolean }) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState<'qr' | 'code'>('qr');
  const [active, setActive] = useState(false);
  const sKey = mine ? 'wa-mine' : 'wa-bot-settings';
  const cKey = mine ? 'wa-mine-connection' : 'wa-bot-connection';
  const { data: s } = useQuery({ queryKey: [sKey], queryFn: (mine ? getWaMine : getWaBotSettings) as () => Promise<{ status: string; enabled: boolean; connectedNumber: string | null; lastError: string | null }> });
  const { data: conn } = useQuery({ queryKey: [cKey], queryFn: mine ? getWaMineConnection : getWaBotConnection, refetchInterval: (q) => (q.state.data?.status === 'connected' ? 15000 : 3000) });
  const status = conn?.status || s?.status;
  const connected = status === 'connected';

  useEffect(() => { if (conn?.status && s && conn.status !== s.status) qc.invalidateQueries({ queryKey: [sKey] }); }, [conn?.status, s, qc, sKey]);

  const start = useMutation({
    mutationFn: () => (mine ? connectWaMine : connectWaBot)(mode === 'code' ? phone : undefined),
    onSuccess: () => { setActive(true); toast.success(mode === 'code' ? 'Getting your pairing code…' : 'Getting the QR code…'); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const stop = useMutation({
    mutationFn: mine ? disconnectWaMine : disconnectWaBot,
    onSuccess: () => { setActive(false); qc.invalidateQueries({ queryKey: [sKey] }); qc.invalidateQueries({ queryKey: [cKey] }); toast.success('Disconnected'); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const toggle = useMutation({ mutationFn: (v: boolean) => (mine ? updateWaMine({ enabled: v }) : updateWaBotSettings({ enabled: v })), onSuccess: () => qc.invalidateQueries({ queryKey: [sKey] }), onError: (e: Err) => toast.error(errMsg(e)) });

  return (
    <WaPage wide title={mine ? 'My WhatsApp' : 'Connect WhatsApp'} subtitle={mine ? 'Link your own WhatsApp so we can message people right after your first call with them.' : 'Link a spare number to the auto-reply bot, the same way you link WhatsApp Web.'}>
      {conn && !conn.serviceUp && <Notice tone="red">The bot service is not running on the server. {conn.error}</Notice>}
      {status === 'banned_suspected' && <Notice tone="red">WhatsApp refused the connection. The number may be restricted, so the bot was stopped. Check the phone before connecting again.</Notice>}
      {s?.lastError && !connected && status !== 'banned_suspected' && <Notice tone="amber">{s.lastError}</Notice>}

      {connected ? (
        <>
          <WaCard>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ background: WA.unread }}><CheckCircle2 className="h-8 w-8 text-white" /></div>
              <div className="min-w-0 flex-1">
                <div className="text-xs uppercase tracking-wide" style={{ color: WA.sub }}>Connected number</div>
                <div className="text-2xl font-light">+{s?.connectedNumber || conn?.number}</div>
              </div>
              <WaButton variant="ghost" busy={stop.isPending} onClick={() => { if (confirm('Disconnect and log this number out of the bot?')) stop.mutate(); }}><LogOut className="h-4 w-4" />Disconnect</WaButton>
            </div>
          </WaCard>
          <WaCard>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-medium">{mine ? 'Message new callers from my number' : 'Reply automatically'}</div>
                <p className="text-sm" style={{ color: WA.sub }}>{mine
                  ? 'When on, after your first call with a new number, a short WhatsApp about the call goes out from your number, and the assistant follows up if they reply.'
                  : 'When on, the bot answers people who message this number first. Turn it off to stay silent while still saving every chat.'}</p>
              </div>
              <WaSwitch checked={!!s?.enabled} disabled={toggle.isPending} onChange={(v) => toggle.mutate(v)} />
            </div>
          </WaCard>
          {mine && (
            <WaCard title="How it works" hint="Your personal chats stay private.">
              <ul className="list-disc space-y-1.5 pl-5 text-sm" style={{ color: WA.text }}>
                <li>The first time your phone has a call with a number (incoming, outgoing or missed), a message about the call is sent from your WhatsApp a minute or two later.</li>
                <li>If they reply, the assistant carries on the conversation and saves their details to the lead. A serious enquiry alerts you.</li>
                <li>Only people we messaged after a call are ever read or answered. Friends, family and your other chats are never touched.</li>
                <li>No messages at night, a daily limit applies, and anyone who writes STOP is never messaged again.</li>
                <li>If you reply from your phone yourself, the assistant stops for that chat.</li>
              </ul>
            </WaCard>
          )}
        </>
      ) : (
        <WaCard>
          <div className="grid gap-8 md:grid-cols-[1fr_300px]">
            <div>
              <h2 className="text-xl font-light">{mine ? 'Link your WhatsApp' : 'Link the number to the bot'}</h2>
              <div className="mt-4 inline-flex overflow-hidden rounded-full text-sm" style={{ border: `1px solid ${WA.line}` }}>
                {(['qr', 'code'] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)} className="px-4 py-1.5 font-medium" style={mode === m ? { background: WA.unread, color: '#fff' } : { color: WA.text }}>
                    {m === 'qr' ? 'Scan QR code' : 'Use phone number'}
                  </button>
                ))}
              </div>

              {mode === 'qr' ? (
                <ol className="mt-5 space-y-3">
                  {STEPS.map((t, i) => (
                    <li key={t} className="flex items-start gap-3 text-[15px]">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white" style={{ background: WA.green }}>{i + 1}</span>{t}
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="mt-5 space-y-3">
                  <div><WaLabel>WhatsApp number of that phone (with country code)</WaLabel><WaInput inputMode="numeric" placeholder="e.g. 919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
                  <p className="text-sm" style={{ color: WA.sub }}>You will get an 8-character code. On the phone: Linked devices → Link a device → Link with phone number instead, then type the code.</p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <WaButton busy={start.isPending} disabled={mode === 'code' && phone.replace(/\D/g, '').length < 8} onClick={() => start.mutate()}>
                  {active ? <><RefreshCw className="h-4 w-4" />Get a new {mode === 'qr' ? 'QR code' : 'code'}</> : <><Smartphone className="h-4 w-4" />{mode === 'qr' ? 'Show QR code' : 'Get pairing code'}</>}
                </WaButton>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center">
              {mode === 'code' && conn?.pairingCode ? (
                <div className="flex h-64 w-full flex-col items-center justify-center rounded-xl bg-white p-4 text-center" style={{ border: `1px solid ${WA.line}` }}>
                  <div className="text-xs uppercase tracking-wide text-gray-500">Your pairing code</div>
                  <div className="mt-2 text-3xl font-semibold tracking-[0.25em]" style={{ color: WA.green }}>{conn.pairingCode}</div>
                </div>
              ) : (
                <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-white p-2" style={{ border: `1px solid ${WA.line}` }}>
                  {conn?.qr ? <img src={conn.qr} alt="WhatsApp QR code" className="h-full w-full" />
                    : <span className="px-6 text-center text-sm text-gray-500">{active ? 'Getting the code… this takes a few seconds' : 'The code appears here'}</span>}
                </div>
              )}
              <p className="mt-3 text-center text-xs" style={{ color: WA.sub }}>The code refreshes by itself. This page updates the moment the phone links.</p>
            </div>
          </div>
        </WaCard>
      )}
    </WaPage>
  );
}
