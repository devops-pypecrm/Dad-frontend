import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { WA } from '@/components/WhatsApp/inbox/wa';
import { getWaBotSettings, updateWaBotSettings, type WaBotSettings } from '@/services/waBotService';
import { WaPage, WaCard, WaButton, WaInput, WaTextarea, WaLabel } from './shared';
import { errMsg, type Err } from './util';

function Form({ s }: { s: WaBotSettings }) {
  const qc = useQueryClient();
  const [f, setF] = useState(s);
  const save = useMutation({
    mutationFn: (d: Partial<WaBotSettings>) => updateWaBotSettings(d),
    onSuccess: (d) => { qc.setQueryData(['wa-bot-settings'], d); setF(d); toast.success('Saved'); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const num = (k: keyof WaBotSettings, v: string) => setF({ ...f, [k]: v === '' ? 0 : Number(v) } as WaBotSettings);
  const numField = (label: string, k: keyof WaBotSettings) => <div><WaLabel>{label}</WaLabel><WaInput type="number" value={Number(f[k])} onChange={(e) => num(k, e.target.value)} /></div>;

  return (
    <>
      <WaCard title="What the bot knows" hint="Tell it who you are, what you sell and what it must never do. It uses the AI provider chosen in AI Insights settings.">
        <div className="space-y-3">
          <div><WaLabel>Business name</WaLabel><WaInput value={f.businessName} onChange={(e) => setF({ ...f, businessName: e.target.value })} placeholder="Used in the instructions as {business}" /></div>
          <div><WaLabel>Instructions for the AI</WaLabel><WaTextarea rows={10} value={f.systemPrompt || f.defaultPrompt} onChange={(e) => setF({ ...f, systemPrompt: e.target.value })} /></div>
        </div>
      </WaCard>
      <WaCard title="Safe sending" hint="Keeps the bot looking like a person and limits how many new chats it takes each day.">
        <div className="grid gap-3 sm:grid-cols-3">
          {numField('New chats per day (max)', 'dailyChatCap')}
          {numField('Wait before reply, from (sec)', 'minDelaySec')}
          {numField('Wait before reply, to (sec)', 'maxDelaySec')}
          {numField('Messages remembered per chat', 'historyLimit')}
          {numField('Max reply length (tokens)', 'maxReplyTokens')}
          {numField('Pause after you reply (hours)', 'pauseHoursOnHuman')}
        </div>
      </WaCard>
      <WaCard title="Alerts" hint="The lead's owner always gets an in-app alert when a lead is serious or needs a human.">
        <WaLabel>Also ping my WhatsApp (optional)</WaLabel>
        <WaInput value={f.notifyPhone} onChange={(e) => setF({ ...f, notifyPhone: e.target.value })} placeholder="Your own number, e.g. 919876543210" />
      </WaCard>
      <div className="flex justify-end"><WaButton busy={save.isPending} onClick={() => save.mutate({ ...f, systemPrompt: f.systemPrompt === f.defaultPrompt ? '' : f.systemPrompt })}>Save settings</WaButton></div>
    </>
  );
}

export default function WaBotSettingsPage() {
  const { data: s } = useQuery({ queryKey: ['wa-bot-settings'], queryFn: getWaBotSettings });
  return (
    <WaPage title="Bot settings" subtitle="How the auto-reply bot talks and how careful it is.">
      {s ? <Form s={s} /> : <p style={{ color: WA.sub }}>Loading…</p>}
    </WaPage>
  );
}
