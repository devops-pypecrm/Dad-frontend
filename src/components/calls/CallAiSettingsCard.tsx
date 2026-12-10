import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getCallAiSettings, updateCallAiSettings } from '@/services/callIntelligenceService';
import { getUserInfo, isAdmin } from '@/lib/utils';

/** Admin switch for AI call transcripts + summaries. Saves immediately. */
export function CallAiSettingsCard() {
  const qc = useQueryClient();
  const admin = isAdmin(getUserInfo());
  const { data } = useQuery({ queryKey: ['call-ai-settings'], queryFn: getCallAiSettings });
  const save = useMutation({
    mutationFn: updateCallAiSettings,
    onSuccess: (d) => { qc.setQueryData(['call-ai-settings'], d); toast.success('Saved'); },
    onError: (e: { response?: { data?: { message?: string } } }) => toast.error(e?.response?.data?.message || 'Could not save'),
  });
  if (!data) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> AI call transcripts &amp; summaries</CardTitle>
        <CardDescription>
          Use the "AI insights" button under any call (Call Logs, Bonvoice log or the lead timeline) to turn that recording into text and a short summary.
          Nothing is generated automatically. Generated transcripts can be searched from Call Insights.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {(
          <>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="aiFollowUp">Suggest a follow-up task from each call</Label>
                <p className="text-sm text-muted-foreground">Adds a task, marked [AI], for the lead&apos;s owner based on the call&apos;s next steps.</p>
              </div>
              <Switch id="aiFollowUp" checked={data.autoFollowUp} disabled={!admin || save.isPending} onCheckedChange={(v) => save.mutate({ autoFollowUp: v })} />
            </div>
          </>
        )}
        {!data.providerAvailable && <p className="text-sm text-amber-600">No AI service is configured on the server yet. Ask PypeCRM support.</p>}
      </CardContent>
    </Card>
  );
}
