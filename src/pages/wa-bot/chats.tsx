import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bot, Pause, Play, Search, ExternalLink, MessageCircle } from 'lucide-react';
import { WA, CHAT_WALLPAPER } from '@/components/WhatsApp/inbox/wa';
import { getWaBotChats, getWaBotChatMessages, setWaBotChatPaused, getWaBotSettings } from '@/services/waBotService';
import { Avatar, WaButton, WaInput } from './shared';
import { isChatPaused, errMsg, type Err } from './util';

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function WaBotChatsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const { data: s } = useQuery({ queryKey: ['wa-bot-settings'], queryFn: getWaBotSettings });
  const { data: chats } = useQuery({ queryKey: ['wa-bot-chats'], queryFn: getWaBotChats, refetchInterval: 8000 });
  const { data: thread } = useQuery({ queryKey: ['wa-bot-thread', open], queryFn: () => getWaBotChatMessages(open as string), enabled: !!open, refetchInterval: 5000 });
  const toggle = useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) => setWaBotChatPaused(id, paused),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wa-bot-chats'] }); qc.invalidateQueries({ queryKey: ['wa-bot-thread'] }); },
    onError: (e: Err) => toast.error(errMsg(e)),
  });
  const label = (c: { collected: Record<string, string> | null; name: string | null; phone: string }) => c.collected?.name || c.name || `+${c.phone}`;
  const list = (chats || []).filter((c) => !q || `${label(c)} ${c.phone}`.toLowerCase().includes(q.toLowerCase()));
  const cur = thread?.chat;

  return (
    <div className="flex h-full overflow-hidden" style={{ background: WA.panel, fontFamily: WA.font, color: WA.text }}>
      {/* left: chat list */}
      <div className={`${open ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col md:w-[380px]`} style={{ background: WA.header, borderRight: `1px solid ${WA.line}` }}>
        <div className="flex h-14 items-center justify-between px-4" style={{ background: WA.panel }}>
          <div className="flex items-center gap-2 font-semibold"><Bot className="h-5 w-5" style={{ color: WA.green }} />Auto-reply bot</div>
          <span className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white" style={{ background: s?.status === 'connected' && s.enabled ? WA.unread : WA.icon }}>
            {s?.status === 'connected' ? (s.enabled ? 'On' : 'Off') : 'Not connected'}
          </span>
        </div>
        <div className="p-2"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4" style={{ color: WA.icon }} /><WaInput className="!rounded-full !pl-9" placeholder="Search chats" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!list.length && (
            <div className="p-8 text-center text-sm" style={{ color: WA.sub }}>
              <MessageCircle className="mx-auto mb-2 h-8 w-8" style={{ color: WA.icon }} />
              {s?.status === 'connected' ? 'No chats yet. They appear here when someone messages your number.' : <>Connect a number to start. <Link to="/wa-bot/connect" className="font-medium underline" style={{ color: WA.green }}>Connect now</Link></>}
            </div>
          )}
          {list.map((c) => (
            <button key={c.id} onClick={() => setOpen(c.id)} className="flex w-full items-center gap-3 px-3 py-3 text-left" style={{ background: open === c.id ? WA.selected : undefined, borderBottom: `1px solid ${WA.line}` }}>
              <Avatar name={label(c)} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{label(c)}</span>
                  <span className="shrink-0 text-xs" style={{ color: WA.sub }}>{time(c.updatedAt)}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate text-sm" style={{ color: WA.sub }}>
                  {c.isSerious && <span className="rounded px-1.5 text-[11px] font-medium text-white" style={{ background: WA.unread }}>Serious</span>}
                  {isChatPaused(c) && <Pause className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{c.collected?.need || `+${c.phone}`}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* right: conversation */}
      <div className={`${open ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
        {!open || !cur ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center" style={{ borderBottom: `6px solid ${WA.unread}` }}>
            <Bot className="h-16 w-16" style={{ color: WA.icon }} />
            <h2 className="text-2xl font-light">Auto-reply bot</h2>
            <p className="max-w-md text-sm" style={{ color: WA.sub }}>Pick a chat to read what the bot and the customer said. If you reply from your phone, the bot pauses that chat by itself.</p>
          </div>
        ) : (
          <>
            <div className="flex h-14 items-center gap-3 px-3" style={{ background: WA.panel, borderBottom: `1px solid ${WA.line}` }}>
              <button className="md:hidden" onClick={() => setOpen(null)} aria-label="Back">←</button>
              <Avatar name={label(cur)} size={38} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{label(cur)}</div>
                <div className="truncate text-xs" style={{ color: WA.sub }}>+{cur.phone}{isChatPaused(cur) ? ` · bot paused (${(cur.pauseReason || 'paused').replace(/_/g, ' ')})` : ' · bot is answering'}</div>
              </div>
              {cur.leadId && <Link to={`/leads/${cur.leadId}`}><WaButton variant="ghost" className="!px-3 !py-1.5"><ExternalLink className="h-4 w-4" />Lead</WaButton></Link>}
              <WaButton className="!px-3 !py-1.5" busy={toggle.isPending} onClick={() => toggle.mutate({ id: cur.id, paused: !isChatPaused(cur) })}>
                {isChatPaused(cur) ? <><Play className="h-4 w-4" />Resume bot</> : <><Pause className="h-4 w-4" />Pause bot</>}
              </WaButton>
            </div>
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-4 py-4 sm:px-10" style={{ background: WA.chat, backgroundImage: CHAT_WALLPAPER }}>
              {thread?.messages.map((m) => (
                <div key={m.id} className={`flex ${m.direction === 'in' ? 'justify-start' : 'justify-end'}`}>
                  <div className="max-w-[78%] whitespace-pre-wrap rounded-lg px-2.5 py-1.5 text-sm shadow-sm" style={{ background: m.direction === 'in' ? WA.inn : WA.out, color: WA.text }}>
                    {m.direction === 'out' && <div className="text-[11px] font-medium" style={{ color: WA.green }}>{m.byBot ? 'Bot' : 'You'}</div>}
                    {m.text}
                    <div className="mt-0.5 text-right text-[10px]" style={{ color: WA.sub }}>{time(m.createdAt)}</div>
                  </div>
                </div>
              ))}
            </div>
            {cur.collected && Object.keys(cur.collected).length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-2 text-xs" style={{ background: WA.panel, borderTop: `1px solid ${WA.line}`, color: WA.sub }}>
                {Object.entries(cur.collected).map(([k, v]) => <span key={k}><b className="capitalize">{k}:</b> {String(v)}</span>)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
