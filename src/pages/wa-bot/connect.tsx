import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogOut } from 'lucide-react';
import { WA } from '@/components/WhatsApp/inbox/wa';
import { getWaBotSettings, updateWaBotSettings, connectWaBot, getWaBotConnection, disconnectWaBot } from '@/services/waBotService';
import { WaPage, WaCard, WaButton, WaInput, WaLabel, WaSwitch } from './shared';
import { errMsg, type Err } from './util';

export default function WaBotConnectPage() {
  const qc = useQueryClient();
  const [phone, setPhone] = useState('');
  const { data: s } = useQuery({ queryKey: ['wa-bot-settings'], queryFn: getWaBotSettings });
  const [active, setActive] = useState(false);
  const { data: conn } = useQuery({ queryKey: ['wa-bot-connection'], queryFn: getWaBotConnection, refetchInterval: (q) => (q.state.data?.status === 'connected' ? 15000 : 3000) });
  const status = conn?.status || s?.status;

  useEffect(() => { if (conn?.status && s && conn.status !== s.status) qc.invalidateQueries({ queryKey: ['wa-bot-settings'] }); }, [conn?.status, s, qc]);

  const start = useMutation({ mutationFn: () => connectWaBot(phone || undefined), onSuccess: () => { setActive(true); toast.success('Starting. The QR code appears in a few seconds.'); }, onError: (e: Err) => toast.error(errMsg(e)) });
  const stop = useMutation({ mutationFn: disconnectWaBot, onSuccess: () => { setActive(false); qc.invalidateQueries({ queryKey: ['wa-bot-settings'] }); qc.invalidateQueries({ queryKey: ['wa-bot-connection'] }); toast.success('Disconnected'); }, onError: (e: Err) => toast.error(errMsg(e)) });
  const toggle = useMutation({ mutationFn: (v: boolean) => updateWaBotSettings({ enabled: v }), onSuccess: (d) => qc.setQueryData(['wa-bot-settings'], d), onError: (e: Err) => toast.error(errMsg(e)) });

  return (
    <WaPage title="Connect WhatsApp" subtitle="Link a spare number to the auto-reply bot, the same way you link WhatsApp Web.">
      {conn && !conn.serviceUp && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">The bot service is not running on the server. {conn.error}</div>}
      {status === 'banned_suspected' && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">WhatsApp refused the connection. The number may be restricted, so the bot was stopped. Check the phone before connecting again.</div>}
      {s?.lastError && status !== 'connected' && status !== 'banned_suspected' && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{s.lastError}</div>}

      {status === 'connected' ? (
        <>
          <WaCard title="Connected" hint="This number is linked and ready.">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-lg font-medium">+{s?.connectedNumber || conn?.number}</p>
              <WaButton variant="ghost" busy={stop.isPending} onClick={() => { if (confirm('Disconnect and log this number out of the bot?')) stop.mutate(); }}><LogOut className="h-4 w-4" />Disconnect</WaButton>
            </div>
          </WaCard>
          <WaCard>
            <div className="flex items-center justify-between gap-4">
              <div><div className="font-medium">Reply automatically</div><p className="text-sm" style={{ color: WA.sub }}>When on, the bot answers people who message this number first.</p></div>
              <WaSwitch checked={!!s?.enabled} disabled={toggle.isPending} onChange={(v) => toggle.mutate(v)} />
            </div>
          </WaCard>
        </>
      ) : (
        <WaCard title="Use WhatsApp on your computer" hint="Open WhatsApp on the spare phone → Linked devices → Link a device, then scan the code.">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div className="flex h-64 w-64 shrink-0 items-center justify-center rounded-lg bg-white" style={{ border: `1px solid ${WA.line}` }}>
              {conn?.qr ? <img src={conn.qr} alt="WhatsApp QR code" className="h-60 w-60" /> : <span className="px-6 text-center text-sm text-gray-500">{active ? 'Waiting for the QR code…' : 'Press “Connect number” to show the QR code'}</span>}
            </div>
            <div className="w-full space-y-3">
              {conn?.pairingCode && <p className="text-sm">Pairing code: <b className="text-xl tracking-widest" style={{ color: WA.green }}>{conn.pairingCode}</b><br /><span style={{ color: WA.sub }}>Enter it under “Link with phone number instead”.</span></p>}
              <div><WaLabel>Phone number for a pairing code (optional)</WaLabel><WaInput placeholder="e.g. 919876543210" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <WaButton busy={start.isPending} onClick={() => start.mutate()}>{active ? 'Restart' : 'Connect number'}</WaButton>
            </div>
          </div>
        </WaCard>
      )}
    </WaPage>
  );
}
