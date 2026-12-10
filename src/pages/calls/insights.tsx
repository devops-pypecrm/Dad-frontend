import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, Sparkles, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatIST } from '@/lib/dateUtils';
import { getCallAiSettings, searchCallAi } from '@/services/callIntelligenceService';

const sentimentStyle: Record<string, string> = {
  positive: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  neutral: 'bg-muted text-muted-foreground',
  negative: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

const QUICK = ['price', 'fees', 'discount', 'visa', 'demo', 'not interested'];

/** Highlight the search words inside a snippet. */
function Highlight({ text, q }: { text: string; q: string }) {
  const terms = q.split(/\s+/).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!terms.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.join('|')})`, 'gi'));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded bg-yellow-200/70 px-0.5 text-foreground dark:bg-yellow-500/30">{p}</mark> : <span key={i}>{p}</span>))}</>;
}

export default function CallInsightsPage() {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [sentiment, setSentiment] = useState('all');
  const [page, setPage] = useState(1);

  const { data: settings } = useQuery({ queryKey: ['call-ai-settings'], queryFn: getCallAiSettings });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['call-ai-search', q, sentiment, page],
    queryFn: () => searchCallAi({ q: q || undefined, sentiment: sentiment === 'all' ? undefined : sentiment, page }),
    placeholderData: keepPreviousData,
  });

  const submit = (v: string) => { setQ(v.trim()); setInput(v); setPage(1); };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Sparkles className="h-6 w-6 text-primary" /> Call Insights</h1>
        <p className="text-sm text-muted-foreground">Search what customers said on recorded calls, for example every call where someone mentioned &quot;price&quot; or &quot;fees&quot;.</p>
      </div>

      {settings && !settings.enabled && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          AI call transcripts are switched off for your organisation, so new calls are not being transcribed.{' '}
          <Link to="/settings/call-recording" className="font-medium text-primary underline">Turn it on in Call Recording settings</Link>.
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); submit(input); }} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search words in call transcripts and summaries…" value={input} onChange={(e) => setInput(e.target.value)} />
        </div>
        <Select value={sentiment} onValueChange={(v) => { setSentiment(v); setPage(1); }}>
          <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="Mood" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any mood</SelectItem>
            <SelectItem value="positive">Positive</SelectItem>
            <SelectItem value="neutral">Neutral</SelectItem>
            <SelectItem value="negative">Negative</SelectItem>
          </SelectContent>
        </Select>
        <Button type="submit">Search</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {QUICK.map((w) => (
          <button key={w} onClick={() => submit(w)} className={`rounded-full border px-3 py-1 text-xs hover:bg-muted ${q === w ? 'border-primary text-primary' : 'text-muted-foreground'}`}>{w}</button>
        ))}
        {q && <button onClick={() => submit('')} className="text-xs text-muted-foreground underline">Clear</button>}
      </div>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}</div>
      ) : !data || data.results.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          {q ? `No calls mention "${q}".` : 'No transcribed calls yet. New recordings are transcribed automatically once the setting is on.'}
        </div>
      ) : (
        <div className={`space-y-3 ${isFetching ? 'opacity-60' : ''}`}>
          <p className="text-xs text-muted-foreground">{data.total} call{data.total === 1 ? '' : 's'}</p>
          {data.results.map((r) => (
            <div key={r.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {r.lead ? <Link to={`/leads/${r.lead.id}`} className="font-semibold text-primary hover:underline">{r.lead.name}</Link> : <span className="font-semibold">{r.phone || 'Unknown caller'}</span>}
                <span className="text-xs text-muted-foreground">{formatIST(r.date, 'dd MMM yyyy, h:mm a')}</span>
                {r.agent && <span className="text-xs text-muted-foreground">by {r.agent}</span>}
                {r.duration ? <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{Math.floor(r.duration / 60)}m {r.duration % 60}s</span> : null}
                {r.insights?.sentiment && <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${sentimentStyle[r.insights.sentiment]}`}>{r.insights.sentiment}</span>}
              </div>
              {r.summary && <p className="mt-2 text-sm"><Highlight text={r.summary} q={q} /></p>}
              {r.snippet && <p className="mt-2 rounded-lg bg-muted/50 p-2 text-xs italic text-muted-foreground"><Highlight text={r.snippet} q={q} /></p>}
              {r.insights?.nextSteps && r.insights.nextSteps.length > 0 && (
                <p className="mt-2 text-xs"><span className="font-semibold">Next:</span> {r.insights.nextSteps.join(' · ')}</p>
              )}
            </div>
          ))}
          {data.pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-sm text-muted-foreground">Page {data.page} of {data.pages}</span>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
