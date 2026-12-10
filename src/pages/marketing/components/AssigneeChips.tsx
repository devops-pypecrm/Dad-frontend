import { useState } from 'react';
import { Users } from 'lucide-react';
import type { CampaignAssignee } from '@/services/adService';

/** "Assigned to: Anu (120), Binu (98) +3" — who the leads of a campaign / form actually went to. */
export function AssigneeChips({ people: raw, max = 4 }: { people: CampaignAssignee[]; max?: number }) {
  const [all, setAll] = useState(false);
  // the same person can appear from both the id-based and name-based groups
  const merged = new Map<string, CampaignAssignee>();
  raw.forEach((p) => { const k = p.userId || 'none'; const c = merged.get(k); merged.set(k, c ? { ...c, count: c.count + p.count } : { ...p }); });
  const people = Array.from(merged.values()).sort((a, b) => b.count - a.count);
  if (!people.length) return <p className="mt-1 text-xs text-muted-foreground">No leads assigned yet</p>;
  const shown = all ? people : people.slice(0, max);
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      {shown.map((p) => (
        <span key={p.userId || 'none'} className={`rounded-full px-2 py-0.5 text-[11px] ${p.userId ? 'bg-primary/10 text-primary' : 'bg-amber-100 text-amber-700'}`}>
          {p.name} · {p.count}
        </span>
      ))}
      {people.length > max && (
        <button type="button" onClick={() => setAll(!all)} className="text-[11px] text-muted-foreground underline">{all ? 'Show less' : `+${people.length - max} more`}</button>
      )}
    </div>
  );
}
