import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { FileText, Route, RefreshCcw, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Megaphone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AssignmentRuleDialog } from '@/components/shared/AssignmentRuleDialog';
import { getLeadForms, getCampaignAssignees, type LeadFormOption } from '@/services/adService';
import { AssigneeChips } from './AssigneeChips';
import { getOrganisation, updateOrganisation } from '@/services/settingsService';
import { formatIST } from '@/lib/dateUtils';

/**
 * Lead forms next to campaigns. A form can bring in leads under no campaign the Ads Manager lists
 * (its leads then carry the form's name), so each form gets its own assignment rule here.
 */
export function LeadFormsCard() {
  const { data: forms = [], isLoading, isFetching, refetch } = useQuery({ queryKey: ['lead-forms'], queryFn: getLeadForms, staleTime: 60000 });
  const { data: assignees } = useQuery({ queryKey: ['campaign-assignees'], queryFn: getCampaignAssignees, staleTime: 60000 });
  const queryClient = useQueryClient();
  const { data: organisation } = useQuery({ queryKey: ['organisation'], queryFn: getOrganisation });
  const metaCfg = ((organisation as any)?.integrations?.meta) || {};
  const disabledNames: string[] = (metaCfg.disabledLeadSyncCampaignNames || []).map((n: string) => String(n).trim().toLowerCase());
  const isSyncOn = (n: string) => !disabledNames.includes(n.trim().toLowerCase());
  // Turn lead sync on/off for ONE campaign/ad name that appears under a form. New leads from
  // that name are then skipped; the form's other campaigns keep syncing.
  const toggleName = async (name: string, enabled: boolean) => {
    try {
      const integrations = ((organisation as any)?.integrations) || {};
      const meta = integrations.meta || {};
      const cur: string[] = meta.disabledLeadSyncCampaignNames || [];
      const key = name.trim().toLowerCase();
      const next = enabled ? cur.filter((x) => x.trim().toLowerCase() !== key) : (cur.some((x) => x.trim().toLowerCase() === key) ? cur : [...cur, name.trim()]);
      await updateOrganisation({ integrations: { ...integrations, meta: { ...meta, disabledLeadSyncCampaignNames: next } } } as any);
      queryClient.invalidateQueries({ queryKey: ['organisation'] });
      toast.success(enabled ? `Lead sync turned on for "${name}"` : `Lead sync turned off for "${name}"`);
    } catch { toast.error('Failed to update sync setting'); }
  };
  const [target, setTarget] = useState<LeadFormOption | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const namesOf = (f: LeadFormOption) => f.leadCampaignNames.filter((n) => n !== f.name);
  const expandable = forms.filter((f) => namesOf(f).length > 0);
  const allOpen = expandable.length > 0 && expandable.every((f) => open.has(f.id));
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <Card className="rounded-[10px]">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-lg">Lead Forms</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">Every Facebook / Instagram lead form that brings leads in, even ones that are not under a campaign above. Set who gets each form's leads.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">{forms.length} total</span>
          {expandable.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => setOpen(allOpen ? new Set() : new Set(expandable.map((f) => f.id)))}>
              {allOpen ? <><ChevronsDownUp className="mr-1 h-3.5 w-3.5" />Collapse all</> : <><ChevronsUpDown className="mr-1 h-3.5 w-3.5" />Expand all</>}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}><RefreshCcw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} /></Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Loading forms…</p>
          : forms.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No lead forms found yet.</p>
          : forms.map((f) => (
            <div key={f.id} className="rounded-[10px] border border-border">
            <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <button type="button" aria-label={open.has(f.id) ? 'Collapse' : 'Expand'} onClick={() => toggle(f.id)} disabled={namesOf(f).length === 0} className="mt-1.5 shrink-0 text-muted-foreground disabled:opacity-30">
                  {open.has(f.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-foreground">{f.name}</span>
                    {f.status && <Badge variant="outline" className="text-[10px]">{f.status}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {f.leadCount} lead{f.leadCount === 1 ? '' : 's'}{f.lastLeadAt ? ` · last ${formatIST(f.lastLeadAt, 'MMM d, h:mm a')}` : ''}{f.pageName ? ` · ${f.pageName}` : ''}
                  </p>
                  <AssigneeChips people={assignees?.byForm[f.id] || []} />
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
            {open.has(f.id) && namesOf(f).length > 0 && (
              <div className="space-y-1 border-t border-border bg-muted/30 px-3 py-2 pl-14">
                <p className="text-xs text-muted-foreground">Campaigns / ads on this form — untick to stop new leads from that one only</p>
                {namesOf(f).map((n) => (
                  <label key={n} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className="h-4 w-4" checked={isSyncOn(n)} onChange={(e) => toggleName(n, e.target.checked)} title="Untick to stop new leads from this campaign/ad" />
                    <Megaphone className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className={isSyncOn(n) ? '' : 'text-muted-foreground line-through'}>{n}</span>
                    {!isSyncOn(n) && <Badge variant="outline" className="text-[10px]">Sync off</Badge>}
                  </label>
                ))}
              </div>
            )}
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
