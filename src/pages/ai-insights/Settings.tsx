import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Cpu, KeyRound, Loader2, Server, Sparkles, XCircle, Zap } from "lucide-react";
import { getAiSettings, saveAiSettings, testAiSettings, type AiSettings } from "@/services/aiInsightsService";
import { cn } from "@/lib/utils";
import { ErrorBox, Glass, PanelTitle, Thinking } from "./kit";

type Provider = AiSettings["provider"];
const PROVIDERS: { id: Provider; name: string; desc: string; icon: typeof Cpu; link?: { href: string; label: string } }[] = [
  { id: "platform", name: "PypeCRM AI", desc: "Included with your plan. Nothing to set up.", icon: Sparkles },
  { id: "gemini", name: "Google Gemini", desc: "Use your own free Gemini API key.", icon: Zap, link: { href: "https://aistudio.google.com/app/apikey", label: "Get a free key" } },
  { id: "groq", name: "Groq", desc: "Very fast answers with your own free Groq key.", icon: Cpu, link: { href: "https://console.groq.com/keys", label: "Get a free key" } },
  { id: "custom", name: "Your own AI server", desc: "Connect an AI you host yourself, for example Ollama on a Hostinger VPS.", icon: Server },
];

const input = "w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-violet-400/50";

export default function AiSettingsPage() {
  const qc = useQueryClient();
  const s = useQuery({ queryKey: ["ai-insights", "settings"], queryFn: getAiSettings });
  // Edits are kept separately and fall back to the saved settings, so there's no effect syncing.
  const [edits, setEdits] = useState<{ provider?: Provider; apiKey?: string; model?: string; baseUrl?: string }>({});
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const cur = s.data!;
      const provider = edits.provider ?? cur.provider;
      const saved = await saveAiSettings({
        provider,
        ...(edits.apiKey ? { apiKey: edits.apiKey } : {}),
        model: edits.model ?? (provider === cur.provider ? cur.model : ""),
        baseUrl: edits.baseUrl ?? (provider === cur.provider ? cur.baseUrl : ""),
      });
      qc.setQueryData(["ai-insights", "settings"], saved);
      setEdits({});
      return testAiSettings();
    },
    onSuccess: (r) => { setResult(r); qc.invalidateQueries({ queryKey: ["ai-insights"], predicate: (q) => q.queryKey[1] !== "settings" }); },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setResult({ ok: false, message: msg || "Could not save the settings." });
    },
  });
  const test = useMutation({ mutationFn: testAiSettings, onSuccess: setResult, onError: () => setResult({ ok: false, message: "Test failed." }) });

  if (s.isLoading) return <Thinking text="Loading AI settings…" />;
  if (s.isError || !s.data) return <ErrorBox />;
  const cur = s.data;
  const provider = edits.provider ?? cur.provider;
  const same = provider === cur.provider;
  const model = edits.model ?? (same ? cur.model : "");
  const baseUrl = edits.baseUrl ?? (same ? cur.baseUrl : "");
  const needsKey = provider === "gemini" || provider === "groq";
  const keyMissing = needsKey && !edits.apiKey && !(same && cur.hasApiKey);
  const urlMissing = provider === "custom" && !baseUrl.trim();
  const dirty = Object.keys(edits).length > 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Glass>
        <PanelTitle icon={<Sparkles className="h-4 w-4 text-violet-300" />}>Which AI should power your insights?</PanelTitle>
        <p className="mb-4 text-sm text-slate-400">If your chosen AI is busy or fails, PypeCRM AI answers instead, so insights keep working.</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {PROVIDERS.map((p) => {
            const active = provider === p.id;
            const disabled = p.id === "platform" && !cur.platformAvailable;
            return (
              <button key={p.id} type="button" disabled={disabled} onClick={() => { setResult(null); setEdits(p.id === cur.provider ? {} : { provider: p.id }); }}
                className={cn("relative rounded-2xl border p-4 text-left transition disabled:opacity-40",
                  active ? "border-violet-400/60 bg-violet-500/15 shadow-[0_0_30px_-10px_rgba(139,92,246,.9)]" : "border-white/10 bg-white/[0.02] hover:border-white/25")}>
                {cur.provider === p.id && <span className="absolute right-3 top-3 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">In use</span>}
                <p.icon className={cn("mb-3 h-6 w-6", active ? "text-violet-200" : "text-slate-400")} strokeWidth={1.5} />
                <p className="text-sm font-medium text-white">{p.name}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-400">{p.desc}</p>
              </button>
            );
          })}
        </div>
      </Glass>

      {provider !== "platform" && (
        <Glass>
          <PanelTitle icon={<KeyRound className="h-4 w-4 text-cyan-300" />}>{PROVIDERS.find((p) => p.id === provider)?.name} connection</PanelTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {provider === "custom" && (
              <label className="md:col-span-2">
                <span className="mb-1 block text-xs text-slate-400">Server address</span>
                <input className={input} value={baseUrl} placeholder="https://ai.yourdomain.com" onChange={(e) => setEdits({ ...edits, provider, baseUrl: e.target.value })} />
                <span className="mt-1 block text-[11px] text-slate-500">Any server with an OpenAI-style chat API works (Ollama, LM Studio, vLLM). For Ollama, open port 11434 or put it behind your domain with HTTPS.</span>
              </label>
            )}
            <label>
              <span className="mb-1 block text-xs text-slate-400">API key{provider === "custom" && " (optional)"}</span>
              <input type="password" className={input} value={edits.apiKey ?? ""} autoComplete="off"
                placeholder={same && cur.hasApiKey ? "•••••••• saved. Type to replace" : "Paste your key"}
                onChange={(e) => setEdits({ ...edits, provider, apiKey: e.target.value })} />
              {PROVIDERS.find((p) => p.id === provider)?.link && (
                <a href={PROVIDERS.find((p) => p.id === provider)!.link!.href} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[11px] text-violet-300 hover:text-violet-200">
                  {PROVIDERS.find((p) => p.id === provider)!.link!.label} →
                </a>
              )}
            </label>
            <label>
              <span className="mb-1 block text-xs text-slate-400">Model (optional)</span>
              <input className={input} value={model} placeholder={cur.defaults[provider as "gemini" | "groq" | "custom"]} onChange={(e) => setEdits({ ...edits, provider, model: e.target.value })} />
              <span className="mt-1 block text-[11px] text-slate-500">Leave blank to use {cur.defaults[provider as "gemini" | "groq" | "custom"]}.</span>
            </label>
          </div>
        </Glass>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => { setResult(null); save.mutate(); }} disabled={!dirty || keyMissing || urlMissing || save.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-5 py-2 text-sm font-medium text-white shadow-[0_0_24px_-6px_rgba(139,92,246,.9)] transition disabled:opacity-40">
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Save and test
        </button>
        <button onClick={() => { setResult(null); test.mutate(); }} disabled={test.isPending || dirty}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2 text-sm text-slate-200 transition hover:bg-white/5 disabled:opacity-40">
          {test.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Test current AI
        </button>
        {keyMissing && <span className="text-xs text-amber-300">An API key is needed for this option.</span>}
        {urlMissing && <span className="text-xs text-amber-300">Enter your server address.</span>}
      </div>

      {result && (
        <div className={cn("flex items-start gap-2 rounded-xl border p-3 text-sm",
          result.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-rose-400/30 bg-rose-500/10 text-rose-200")}>
          {result.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{result.message}</span>
        </div>
      )}
    </div>
  );
}
