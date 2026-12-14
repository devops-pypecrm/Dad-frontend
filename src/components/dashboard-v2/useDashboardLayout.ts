import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserInfo } from "@/lib/utils";

/**
 * Per-user dashboard layout: card order + hidden cards, kept in localStorage (no backend needed).
 * New cards that ship later are appended automatically; ids that no longer exist are dropped.
 */
interface Saved { order: string[]; hidden: string[] }

const keyFor = () => `pype-dashboard-layout-v1-${(getUserInfo() as { id?: string } | null)?.id ?? "anon"}`;

function read(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor()) || "null");
    if (raw && Array.isArray(raw.order) && Array.isArray(raw.hidden)) return raw;
  } catch { /* ignore corrupt value */ }
  return { order: [], hidden: [] };
}

export function useDashboardLayout(ids: string[]) {
  const [saved, setSaved] = useState<Saved>(read);
  const idsKey = ids.join("|");

  useEffect(() => { localStorage.setItem(keyFor(), JSON.stringify(saved)); }, [saved]);

  const order = useMemo(() => {
    const known = saved.order.filter((i) => ids.includes(i));
    return [...known, ...ids.filter((i) => !known.includes(i))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.order, idsKey]);

  const hidden = useMemo(() => saved.hidden.filter((i) => ids.includes(i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saved.hidden, idsKey]);

  const move = useCallback((from: string, to: string) => {
    if (from === to) return;
    setSaved((s) => {
      const base = [...order];
      base.splice(base.indexOf(from), 1);
      base.splice(base.indexOf(to), 0, from);
      return { ...s, order: base };
    });
  }, [order]);

  const toggle = useCallback((id: string) => {
    setSaved((s) => ({ ...s, order, hidden: s.hidden.includes(id) ? s.hidden.filter((h) => h !== id) : [...s.hidden, id] }));
  }, [order]);

  const reset = useCallback(() => setSaved({ order: [], hidden: [] }), []);

  return { order, hidden, move, toggle, reset };
}
