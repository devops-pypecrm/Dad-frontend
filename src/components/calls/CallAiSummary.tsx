import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, ChevronDown, ChevronUp, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { processCallAi, type CallAi } from '@/services/callIntelligenceService';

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

/** AI summary + transcript shown under a call on the lead timeline. */
export function CallAiSummary({ interactionId, ai, hasRecording }: { interactionId: string; ai?: CallAi | null; hasRecording: boolean }) {
  const qc = useQueryClient();
  const [showTranscript, setShowTranscript] = useState(false);
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    try {
      const r = await processCallAi(interactionId);
      toast.success(r.message);
      setTimeout(() => qc.invalidateQueries({ queryKey: ['timeline'] }), 20000);
    } catch (e) {
      toast.error((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not start the transcript');
    } finally { setBusy(false); }
  };

  if (!ai) return null;

  if (ai.status === 'pending' || ai.status === 'processing') {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Writing the call summary…
      </div>
    );
  }
  if (ai.status === 'failed' || ai.status === 'skipped') {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        <span>{ai.status === 'skipped' ? ai.error || 'Nothing to summarise' : `Summary not available${ai.error ? ` (${ai.error})` : ''}`}</span>
        {ai.status === 'failed' && hasRecording && (
          <Button variant="ghost" size="sm" className="h-6 px-2" onClick={retry} disabled={busy}>
            <RefreshCw className={`mr-1 h-3 w-3 ${busy ? 'animate-spin' : ''}`} /> Try again
          </Button>
        )}
      </div>
    );
  }

  const ins = ai.insights;
  return (
    <div className="mt-2 rounded-xl border bg-primary/[0.03] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI call summary</span>
        {ins?.sentiment && <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${sentimentStyle[ins.sentiment]}`}>{ins.sentiment}</span>}
        {ai.followUpId && <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600"><CheckCircle2 className="h-3 w-3" /> Follow-up task added</span>}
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
