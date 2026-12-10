import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileText, Route, RefreshCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AssignmentRuleDialog } from '@/components/shared/AssignmentRuleDialog';
import { getLeadForms, type LeadFormOption } from '@/services/adService';
import { formatIST } from '@/lib/dateUtils';

/**
 * Lead forms next to campaigns. A form can bring in leads under no campaign the Ads Manager lists
 * (its leads then carry the form's name), so each form gets its own assignment rule here.
 */
export function LeadFormsCard() {
  const { data: forms = [], isLoading, isFetching, refetch } = useQuery({ queryKey: ['lead-forms'], queryFn: getLeadForms, staleTime: 60000 });
  const [target, setTarget] = useState<LeadFormOption | null>(null);

  return (
    <Card className="rounded-[10px]">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-lg">Lead Forms</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">Every Facebook / Instagram lead form that brings leads in, even ones that are not under a campaign above. Set who gets each form's leads.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">{forms.length} total</span>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}><RefreshCcw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Loading forms…</p>
          : forms.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No lead forms found yet.</p>
          : forms.map((f) => (
            <div key={f.id} className="flex flex-col gap-3 rounded-[10px] border border-border p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-foreground">{f.name}</span>
                    {f.status && <Badge variant="outline" className="text-[10px]">{f.status}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {f.leadCount} lead{f.leadCount === 1 ? '' : 's'}{f.lastLeadAt ? ` · last ${formatIST(f.lastLeadAt, 'MMM d, h:mm a')}` : ''}{f.pageName ? ` · ${f.pageName}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {f.rule
                  ? <Link to="/settings/assignment-rules" className="text-xs text-emerald-600 hover:underline">Rule: {f.rule.name.trim() || 'Untitled'}</Link>
                  : f.uncoveredLeads > 0
                    ? <span className="text-xs text-amber-600" title={f.uncoveredNames.join(', ')}>{f.uncoveredLeads} lead{f.uncoveredLeads === 1 ? '' : 's'} have no rule and go to the admin</span>
                    : <span className="text-xs text-emerald-600">Covered by campaign rules</span>}
                {!f.rule && <Button size="sm" variant={f.uncoveredLeads > 0 ? 'default' : 'outline'} onClick={() => setTarget(f)}><Route className="mr-1.5 h-3.5 w-3.5" />Set rule</Button>}
              </div>
            </div>
          ))}
      </CardContent>

      <AssignmentRuleDialog
        open={!!target}
        onOpenChange={(o) => { if (!o) setTarget(null); }}
        preset={target ? { name: `Form: ${target.name}`, priority: 100, criteria: [{ field: 'sourceDetails.metaFormId', operator: 'equals', value: target.id }] } : undefined}
      />
    </Card>
  );
}
