import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, X } from 'lucide-react';
import { WA } from '@/components/WhatsApp/inbox/wa';
import { getWaBotSettings, updateWaBotSettings, getWaTeam, type WaBotSettings, type WaBotPersona, type WaBotCallFollowup } from '@/services/waBotService';
import { WaPage, WaCard, WaButton, WaInput, WaTextarea, WaLabel, WaSwitch } from './shared';
import { errMsg, type Err } from './util';

const TABS = [
  ['personality', 'Personality'], ['knowledge', 'Knowledge'], ['flow', 'Conversation'], ['followup', 'Call follow-up'], ['limits', 'Limits & alerts'], ['advanced', 'Advanced'],
] as const;
type Tab = (typeof TABS)[number][0];

function Choice<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className="rounded-full px-3.5 py-1.5 text-sm" style={value === v ? { background: WA.unread, color: '#fff' } : { border: `1px solid ${WA.line}`, color: WA.text }}>{label}</button>
      ))}
    </div>
  );
}

function StringList({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  return (
    <div className="space-y-2">
      {items.map((t, i) => (
        <div key={i} className="flex gap-2">
          <WaInput value={t} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} className="px-2" style={{ color: WA.sub }}><X className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ''])} className="inline-flex items-center gap-1 text-sm font-medium" style={{ color: WA.green }}><Plus className="h-4 w-4" />Add</button>
    </div>
  );
}

function Rows<T extends object>({ rows, onChange, blank, render, addLabel }: { rows: T[]; onChange: (r: T[]) => void; blank: T; render: (r: T, set: (p: Partial<T>) => void) => React.ReactNode; addLabel: string }) {
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="relative space-y-2 rounded-lg p-3 pr-9" style={{ background: WA.panel, border: `1px solid ${WA.line}` }}>
          {render(r, (p) => onChange(rows.map((x, j) => (j === i ? { ...x, ...p } : x))))}
          <button type="button" aria-label="Remove" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="absolute right-2 top-2" style={{ color: WA.sub }}><X className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, blank])} className="inline-flex items-center gap-1 text-sm font-medium" style={{ color: WA.green }}><Plus className="h-4 w-4" />{addLabel}</button>
    </div>
  );
}

const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => <div><WaLabel>{label}</WaLabel>{children}{hint && <p className="mt-1 text-xs" style={{ color: WA.sub }}>{hint}</p>}</div>;

function Form({ s }: { s: WaBotSettings }) {
  const qc = useQueryClient();
  const [f, setF] = useState(s);
  const [tab, setTab] = useState<Tab>('personality');
  const p = f.persona;
  const setP = (x: Partial<WaBotPersona>) => setF({ ...f, persona: { ...p, ...x } });
  const num = (k: keyof WaBotSettings, v: string) => setF({ ...f, [k]: v === '' ? 0 : Number(v) } as WaBotSettings);
  const save = useMutation({
    mutationFn: () => updateWaBotSettings(f),
    onSuccess: (d) => { qc.setQueryData(['wa-bot-settings'], d); setF(d); toast.success('Saved. The bot uses this from the next message.'); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const fu = f.callFollowup;
  const setFu = (x: Partial<WaBotCallFollowup>) => setF({ ...f, callFollowup: { ...fu, ...x } });
  const { data: team } = useQuery({ queryKey: ['wa-team'], queryFn: getWaTeam, retry: false });
  const fuNum = (label: string, k: 'minDelayMin' | 'maxDelayMin' | 'dailyCapPerUser' | 'startHour' | 'endHour', hint?: string) => <Field label={label} hint={hint}><WaInput type="number" value={fu[k]} onChange={(e) => setFu({ [k]: e.target.value === '' ? 0 : Number(e.target.value) })} /></Field>;
  const numField = (label: string, k: keyof WaBotSettings, hint?: string) => <Field label={label} hint={hint}><WaInput type="number" value={Number(f[k])} onChange={(e) => num(k, e.target.value)} /></Field>;

  return (
    <>
      <div className="flex gap-1 overflow-x-auto rounded-lg p-1" style={{ background: WA.header, border: `1px solid ${WA.line}` }}>
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className="shrink-0 rounded-md px-4 py-2 text-sm font-medium" style={tab === k ? { background: WA.unread, color: '#fff' } : { color: WA.text }}>{label}</button>
        ))}
      </div>

      {tab === 'personality' && (
        <>
          <WaCard title="Who is the bot?" hint="This is the character your customers talk to.">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Business name"><WaInput value={f.businessName} onChange={(e) => setF({ ...f, businessName: e.target.value })} placeholder="e.g. Acme Digital" /></Field>
              <Field label="Bot's name (optional)"><WaInput value={p.name} onChange={(e) => setP({ name: e.target.value })} placeholder="e.g. Maya" /></Field>
              <Field label="Role"><WaInput value={p.role} onChange={(e) => setP({ role: e.target.value })} placeholder="e.g. sales assistant" /></Field>
              <Field label="Language"><WaInput value={p.language} onChange={(e) => setP({ language: e.target.value })} placeholder="match, or e.g. Malayalam" /></Field>
            </div>
            <p className="mt-1 text-xs" style={{ color: WA.sub }}>Language: write <b>match</b> to reply in whatever language the customer uses, or name one language to always use.</p>
          </WaCard>
          <WaCard title="How does it talk?">
            <div className="space-y-4">
              <Field label="Tone"><Choice value={p.tone} onChange={(v) => setP({ tone: v })} options={[['friendly', 'Friendly'], ['professional', 'Professional'], ['casual', 'Casual'], ['formal', 'Formal'], ['enthusiastic', 'Enthusiastic']]} /></Field>
              <Field label="Reply length"><Choice value={p.length} onChange={(v) => setP({ length: v })} options={[['very_short', 'One line'], ['short', 'Short'], ['medium', 'A bit longer']]} /></Field>
              <Field label="Emojis"><Choice value={p.emoji} onChange={(v) => setP({ emoji: v })} options={[['none', 'None'], ['few', 'A few'], ['many', 'Lots']]} /></Field>
              <Field label="How it opens a new chat" hint="A guide, not word for word."><WaInput value={p.greeting} onChange={(e) => setP({ greeting: e.target.value })} placeholder="e.g. Hi! Thanks for reaching out to Acme. How can I help?" /></Field>
            </div>
          </WaCard>
          <WaCard title="Rules" hint="Plain sentences. The bot follows these on every reply.">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Always do"><StringList items={p.dos} onChange={(dos) => setP({ dos })} placeholder="e.g. Offer a free demo call" /></Field>
              <Field label="Never do"><StringList items={p.donts} onChange={(donts) => setP({ donts })} placeholder="e.g. Never promise delivery dates" /></Field>
            </div>
          </WaCard>
          <WaCard title="Example replies" hint="Show it how you would answer. It copies the style, not the exact words.">
            <Rows rows={p.samples} onChange={(samples) => setP({ samples })} blank={{ customer: '', reply: '' }} addLabel="Add an example"
              render={(r, set) => (<><WaInput placeholder="Customer says…" value={r.customer} onChange={(e) => set({ customer: e.target.value })} /><WaInput placeholder="You would reply…" value={r.reply} onChange={(e) => set({ reply: e.target.value })} /></>)} />
          </WaCard>
        </>
      )}

      {tab === 'knowledge' && (
        <>
          <WaCard title="About the business" hint="What you do, who you serve, where you are. The bot only states facts it finds here.">
            <WaTextarea rows={5} value={p.about} onChange={(e) => setP({ about: e.target.value })} placeholder="We are a digital agency in Kochi building websites and apps for small businesses…" />
          </WaCard>
          <WaCard title="Products and services">
            <Rows rows={p.offerings} onChange={(offerings) => setP({ offerings })} blank={{ name: '', details: '' }} addLabel="Add a product or service"
              render={(r, set) => (<><WaInput placeholder="Name" value={r.name} onChange={(e) => set({ name: e.target.value })} /><WaTextarea rows={2} placeholder="What it is, who it is for, what is included" value={r.details} onChange={(e) => set({ details: e.target.value })} /></>)} />
          </WaCard>
          <WaCard title="Questions and approved answers" hint="When a customer asks one of these, the bot answers with your wording.">
            <Rows rows={p.faqs} onChange={(faqs) => setP({ faqs })} blank={{ q: '', a: '' }} addLabel="Add a question"
              render={(r, set) => (<><WaInput placeholder="Question" value={r.q} onChange={(e) => set({ q: e.target.value })} /><WaTextarea rows={2} placeholder="Answer" value={r.a} onChange={(e) => set({ a: e.target.value })} /></>)} />
          </WaCard>
          <WaCard title="Anything else it may say" hint="Timings, address, policies, offers. Paste as much as you like.">
            <WaTextarea rows={8} value={p.knowledge} onChange={(e) => setP({ knowledge: e.target.value })} />
          </WaCard>
        </>
      )}

      {tab === 'flow' && (
        <>
          <WaCard title="What should it find out?" hint="It asks one question at a time and never asks for something already given.">
            <div className="space-y-3">
              {([['name', "Customer's name"], ['business', 'Their business'], ['need', 'What they need'], ['budget', 'Budget range']] as const).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between"><span className="text-sm">{label}</span><WaSwitch checked={p.collect[k]} onChange={(v) => setP({ collect: { ...p.collect, [k]: v } })} /></div>
              ))}
            </div>
            <div className="mt-4"><Field label="Your own questions"><StringList items={p.customQuestions} onChange={(customQuestions) => setP({ customQuestions })} placeholder="e.g. Which city are you in?" /></Field></div>
          </WaCard>
          <WaCard title="Wrapping up and handing over">
            <div className="space-y-3">
              <Field label="When everything is collected, it says" hint="A guide, not word for word."><WaInput value={p.closing} onChange={(e) => setP({ closing: e.target.value })} placeholder="e.g. Thanks! Our team will call you shortly." /></Field>
              <Field label="Hand over to a human when" hint="It already hands over when asked for a person or when the customer is upset."><WaTextarea rows={3} value={p.handoffWhen} onChange={(e) => setP({ handoffWhen: e.target.value })} placeholder="e.g. they ask about a refund, a complaint or a custom quote" /></Field>
            </div>
          </WaCard>
        </>
      )}

      {tab === 'followup' && (
        <>
          <WaCard title="Message people after their first call" hint="When a sales user who linked their own WhatsApp has a first-ever call with a number, a message goes out from their number. If the person replies, the assistant above carries on.">
            <div className="flex items-center justify-between gap-4">
              <div className="font-medium">Send a WhatsApp after a first call</div>
              <WaSwitch checked={fu.enabled} onChange={(v) => setFu({ enabled: v })} />
            </div>
          </WaCard>
          <WaCard title="What the message says" hint="Use {name} for the person, {rep} for the sales user and {business} for your business name. Keep it short and friendly. Leave a box empty to send nothing for that case.">
            <div className="space-y-3">
              <Field label="After a call that was answered"><WaTextarea rows={4} value={fu.answered} onChange={(e) => setFu({ answered: e.target.value })} /></Field>
              <Field label="After a missed call (they called us)"><WaTextarea rows={4} value={fu.missed} onChange={(e) => setFu({ missed: e.target.value })} /></Field>
              <Field label="After our call was not answered"><WaTextarea rows={4} value={fu.unanswered} onChange={(e) => setFu({ unanswered: e.target.value })} /></Field>
            </div>
          </WaCard>
          <WaCard title="Safe sending" hint="Keeps each sales user's number looking like a person.">
            <div className="grid gap-3 sm:grid-cols-3">
              {fuNum('Wait after the call, from (min)', 'minDelayMin')}
              {fuNum('Wait after the call, to (min)', 'maxDelayMin')}
              {fuNum('Messages per user per day (max)', 'dailyCapPerUser')}
              {fuNum('Send from hour (24h, India time)', 'startHour', 'No messages before this hour.')}
              {fuNum('Send until hour (24h, India time)', 'endHour', 'No messages from this hour onwards.')}
              <Field label="Country code for 10-digit numbers"><WaInput value={fu.defaultCountryCode} onChange={(e) => setFu({ defaultCountryCode: e.target.value })} /></Field>
            </div>
          </WaCard>
          <WaCard title="Who has linked their WhatsApp" hint="Each sales user links their own number under My WhatsApp in the sidebar.">
            {team && team.length > 0 ? (
              <ul className="divide-y" style={{ borderColor: WA.line }}>
                {team.map((t) => (
                  <li key={t.userId} className="flex items-center justify-between py-2 text-sm">
                    <span>{t.name}</span>
                    <span style={{ color: t.status === 'connected' ? WA.green : WA.sub }}>{t.status === 'connected' ? `+${t.connectedNumber}${t.enabled ? '' : ' (paused)'}` : 'Not connected'}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm" style={{ color: WA.sub }}>Nobody has linked a number yet.</p>}
          </WaCard>
        </>
      )}

      {tab === 'limits' && (
        <>
          <WaCard title="Safe sending" hint="Keeps the bot looking like a person and limits how many new chats it takes each day.">
            <div className="grid gap-3 sm:grid-cols-3">
              {numField('New chats per day (max)', 'dailyChatCap')}
              {numField('Wait before reply, from (sec)', 'minDelaySec')}
              {numField('Wait before reply, to (sec)', 'maxDelaySec')}
              {numField('Messages remembered per chat', 'historyLimit')}
              {numField('Max reply length (tokens)', 'maxReplyTokens')}
              {numField('Pause after you reply (hours)', 'pauseHoursOnHuman', 'If you reply from the phone, the bot stays quiet in that chat for this long.')}
            </div>
          </WaCard>
          <WaCard title="Alerts" hint="The lead's owner always gets an in-app alert when a lead is serious or needs a human.">
            <Field label="Also ping my WhatsApp (optional)"><WaInput value={f.notifyPhone} onChange={(e) => setF({ ...f, notifyPhone: e.target.value })} placeholder="Your own number, e.g. 919876543210" /></Field>
          </WaCard>
        </>
      )}

      {tab === 'advanced' && (
        <WaCard title="Extra instructions" hint="Free text added to everything above. Use it for anything the other tabs do not cover.">
          <WaTextarea rows={10} value={f.systemPrompt} onChange={(e) => setF({ ...f, systemPrompt: e.target.value })} />
        </WaCard>
      )}

      <div className="sticky bottom-0 -mx-1 flex justify-end px-1 py-3" style={{ background: `linear-gradient(transparent, ${WA.panel} 40%)` }}>
        <WaButton busy={save.isPending} onClick={() => save.mutate()}>Save changes</WaButton>
      </div>
    </>
  );
}

export default function WaBotSettingsPage() {
  const { data: s } = useQuery({ queryKey: ['wa-bot-settings'], queryFn: getWaBotSettings });
  return (
    <WaPage wide title="Bot settings" subtitle="Give the bot a personality, teach it your business and decide how careful it is.">
      {s ? <Form s={s} /> : <p style={{ color: WA.sub }}>Loading…</p>}
    </WaPage>
  );
}
