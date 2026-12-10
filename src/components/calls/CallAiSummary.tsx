import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, ChevronDown, ChevronUp, Loader2, RefreshCw, CheckCircle2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { processCallAi, getCallAi, type CallAi } from '@/services/callIntelligenceService';

const sentimentStyle: Record<string, string> = {
  positive: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  neutral: 'bg-muted text-muted-foreground',
  negative: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

const Section = ({ title, items }: { title: string; items?: string[] }) =>
  items && items.length ? (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-foreground">
        {items.map((x, i) => <li key={i}>{x}</li>)}
      </ul>
    </div>
  ) : null;

/** The AI insights for one call: shows what exists, or a Generate button. Nothing runs until asked. */
export function CallAiBody({ interactionId, hasRecording }: { interactionId: string; hasRecording: boolean }) {
  const qc = useQueryClient();
  const [showTranscript, setShowTranscript] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: ai, isLoading } = useQuery<CallAi | null>({
    queryKey: ['call-ai', interactionId],
    queryFn: () => getCallAi(interactionId),
    // keep checking while it is being written
    refetchInterval: (q) => (q.state.data && ['pending', 'processing'].includes(q.state.data.status) ? 4000 : false),
  });

  const generate = async () => {
    setBusy(true);
    try {
      await processCallAi(interactionId);
      qc.setQueryData(['call-ai', interactionId], { status: 'processing' } as CallAi);
      qc.invalidateQueries({ queryKey: ['timeline'] });
    } catch (e) {
      toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not start');
    } finally { setBusy(false); }
  };

  if (isLoading) return <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…</div>;

  if (!hasRecording) return <p className="py-2 text-xs text-muted-foreground">This call has no recording, so there is nothing to analyse.</p>;

  if (!ai || ai.status === 'failed' || ai.status === 'skipped') {
    return (
      <div className="flex flex-wrap items-center gap-3 py-2">
        <Button size="sm" onClick={generate} disabled={busy}>
          {ai ? <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> : <Wand2 className="mr-1.5 h-3.5 w-3.5" />}
          {ai ? 'Try again' : 'Generate AI insights'}
        </Button>
        <span className="text-xs text-muted-foreground">
          {ai ? (ai.status === 'skipped' ? ai.error || 'Nothing to summarise' : `Last attempt failed${ai.error ? `: ${ai.error}` : ''}`) : 'Transcript, summary, next steps and a follow-up task suggestion for this call.'}
        </span>
      </div>
    );
  }

  if (ai.status === 'pending' || ai.status === 'processing') {
    return <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Listening to the call and writing the summary… this takes a minute or two.</div>;
  }

  const ins = ai.insights;
  return (
    <div className="rounded-xl border bg-primary/[0.03] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI call summary</span>
        {ins?.sentiment && <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${sentimentStyle[ins.sentiment]}`}>{ins.sentiment}</span>}
        {ai.followUpId && <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600"><CheckCircle2 className="h-3 w-3" /> Follow-up task added</span>}
        <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-xs" onClick={generate} disabled={busy}><RefreshCw className="mr-1 h-3 w-3" /> Regenerate</Button>
      </div>
      {ai.summary && <p className="mt-2 text-sm text-foreground">{ai.summary}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Section title="Customer needs" items={ins?.needs} />
        <Section title="Objections" items={ins?.objections} />
        <Section title="Promises made" items={ins?.promises} />
        <Section title="Next steps" items={ins?.nextSteps} />
      </div>
      {ins?.topics && ins.topics.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {ins.topics.map((t) => <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t}</span>)}
        </div>
      )}
      {ai.transcript && (
        <div className="mt-3">
          <button onClick={() => setShowTranscript((v) => !v)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            {showTranscript ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />} {showTranscript ? 'Hide' : 'Show'} full transcript
          </button>
          {showTranscript && (
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-3 font-sans text-xs leading-relaxed text-foreground">{ai.transcript}</pre>
          )}
        </div>
      )}
    </div>
  );
}

/** Small "AI insights" toggle button for table rows. */
export function CallAiToggleButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="h-8 gap-1 px-2 text-xs text-primary" onClick={onClick}>
      <Sparkles className="h-3.5 w-3.5" /> AI insights {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
    </Button>
  );
}

/** Self-contained expandable block (used on the lead timeline). */
export function CallAiSummary({ interactionId, hasRecording }: { interactionId: string; hasRecording: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1">
      <CallAiToggleButton open={open} onClick={() => setOpen((v) => !v)} />
      {open && <div className="mt-1"><CallAiBody interactionId={interactionId} hasRecording={hasRecording} /></div>}
    </div>
  );
}
