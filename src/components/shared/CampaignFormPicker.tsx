import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, FileText, Megaphone, Search, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getLeadForms, getActiveLeadCampaigns } from '@/services/adService';

interface Props {
  selectedFormIds: string[];
  selectedNames: string[];
  onToggleForm: (id: string) => void;
  onToggleName: (name: string) => void;
}

/**
 * One list for both: every lead form, with the campaign / ad names its leads carry nested underneath
 * (expand and collapse), plus campaigns that belong to no form. Tick a whole form, or only particular names.
 */
export function CampaignFormPicker({ selectedFormIds, selectedNames, onToggleForm, onToggleName }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { data: forms = [] } = useQuery({ queryKey: ['lead-forms'], queryFn: getLeadForms, enabled: open, staleTime: 60000 });
  const { data: campaigns = [] } = useQuery({ queryKey: ['active-lead-campaigns'], queryFn: getActiveLeadCampaigns, enabled: open, staleTime: 60000 });

  const needle = q.trim().toLowerCase();
  const tree = useMemo(() => {
    const inForms = new Set(forms.flatMap((f) => f.leadCampaignNames));
    const rows = forms.map((f) => {
      const names = f.leadCampaignNames.filter((n) => n !== f.name);
      const formHit = !needle || f.name.toLowerCase().includes(needle);
      const nameHits = names.filter((n) => !needle || n.toLowerCase().includes(needle));
      return { f, names: formHit ? names : nameHits, show: formHit || nameHits.length > 0 };
    }).filter((r) => r.show);
    const others = campaigns.map((c) => c.name).filter((n) => !inForms.has(n) && (!needle || n.toLowerCase().includes(needle)));
    return { rows, others };
  }, [forms, campaigns, needle]);

  const isOpen = (id: string) => (needle ? true : expanded.has(id));
  const toggle = (id: string) => setExpanded((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOpen = tree.rows.length > 0 && tree.rows.every((r) => expanded.has(r.f.id));
  const count = selectedFormIds.length + selectedNames.length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm"><Megaphone className="mr-1 h-3 w-3" />Campaigns &amp; forms{count > 0 ? ` (${count})` : ''}</Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[380px] p-0">
        <div className="flex items-center gap-2 border-b p-2">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns and forms" className="h-8 border-0 p-0 shadow-none focus-visible:ring-0" />
          <Button type="button" variant="ghost" size="sm" className="h-7 shrink-0 px-2 text-xs" onClick={() => setExpanded(allOpen ? new Set() : new Set(tree.rows.map((r) => r.f.id)))}>
            {allOpen ? <><ChevronsDownUp className="mr-1 h-3.5 w-3.5" />Collapse</> : <><ChevronsUpDown className="mr-1 h-3.5 w-3.5" />Expand</>}
          </Button>
        </div>
        <div className="max-h-[320px] overflow-y-auto p-1">
          {tree.rows.map(({ f, names }) => (
            <div key={f.id}>
              <div className="flex items-center gap-1 rounded-md px-1 py-1.5 hover:bg-muted/60">
                <button type="button" aria-label={isOpen(f.id) ? 'Collapse' : 'Expand'} onClick={() => toggle(f.id)} className="flex h-6 w-6 shrink-0 items-center justify-center text-muted-foreground disabled:opacity-30" disabled={names.length === 0}>
                  {isOpen(f.id) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={selectedFormIds.includes(f.id)} onCheckedChange={() => onToggleForm(f.id)} />
                  <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">{f.name}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{f.leadCount}</span>
                </label>
              </div>
              {isOpen(f.id) && names.map((n) => (
                <label key={n} className="ml-8 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60">
                  <Checkbox checked={selectedNames.includes(n)} onCheckedChange={() => onToggleName(n)} />
                  <Megaphone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{n}</span>
                </label>
              ))}
            </div>
          ))}
          {tree.others.length > 0 && (
            <div className="mt-1 border-t pt-1">
              <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Other campaigns (no form)</p>
              {tree.others.map((n) => (
                <label key={n} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60">
                  <Checkbox checked={selectedNames.includes(n)} onCheckedChange={() => onToggleName(n)} />
                  <Megaphone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{n}</span>
                </label>
              ))}
            </div>
          )}
          {tree.rows.length === 0 && tree.others.length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">{needle ? 'Nothing matches.' : 'Loading…'}</p>}
        </div>
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">Tick a form for all its leads, or tick specific campaign names. A rule uses one kind at a time.</p>
      </PopoverContent>
    </Popover>
  );
}
