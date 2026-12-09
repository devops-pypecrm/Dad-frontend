import { useSearchParams } from "react-router-dom";
import { Gauge, MessagesSquare, Settings2, Users, Workflow, MessageSquareHeart } from "lucide-react";

export const TABS = [
  { to: "/ai-insights/overview", label: "Insights", icon: Gauge },
  { to: "/ai-insights/team", label: "Team", icon: Users },
  { to: "/ai-insights/pipeline", label: "Pipeline", icon: Workflow },
  { to: "/ai-insights/feedback", label: "Feedback", icon: MessageSquareHeart },
  { to: "/ai-insights/chat", label: "Ask AI", icon: MessagesSquare },
  { to: "/ai-insights/settings", label: "AI Settings", icon: Settings2 },
];

const istToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const shift = (d: string, days: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + days); return x.toISOString().slice(0, 10); };
const monthStart = (d: string) => `${d.slice(0, 8)}01`;

export const PRESETS: { key: string; label: string; range: () => [string, string] }[] = [
  { key: "7d", label: "7 days", range: () => [shift(istToday(), -6), istToday()] },
  { key: "30d", label: "30 days", range: () => [shift(istToday(), -29), istToday()] },
  { key: "month", label: "This month", range: () => [monthStart(istToday()), istToday()] },
  { key: "last", label: "Last month", range: () => { const end = shift(monthStart(istToday()), -1); return [monthStart(end), end]; } },
  { key: "90d", label: "90 days", range: () => [shift(istToday(), -89), istToday()] },
];

/** Range lives in the URL so every tab shares it and links are shareable. */
export function useRange() {
  const [sp, setSp] = useSearchParams();
  const preset = sp.get("p") || "30d";
  const found = PRESETS.find((p) => p.key === preset);
  const [startDate, endDate] = found ? found.range() : [sp.get("from") || shift(istToday(), -29), sp.get("to") || istToday()];
  const setPreset = (key: string) => { const n = new URLSearchParams(sp); n.set("p", key); n.delete("from"); n.delete("to"); setSp(n, { replace: true }); };
  const setCustom = (from: string, to: string) => { const n = new URLSearchParams(sp); n.set("p", "custom"); n.set("from", from); n.set("to", to); setSp(n, { replace: true }); };
  return { preset, startDate, endDate, setPreset, setCustom, search: sp.toString() };
}

export const fmtNum = (n: number) => new Intl.NumberFormat("en-IN").format(Math.round(n || 0));
export const pretty = (s: string) => (s || "unknown").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
