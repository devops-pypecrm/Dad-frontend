import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, BrainCircuit, RotateCcw, User } from "lucide-react";
import { askAi } from "@/services/aiInsightsService";
import { cn } from "@/lib/utils";
import { Glass } from "./kit";
import { useRange } from "./range";

type Msg = { role: "user" | "assistant"; content: string; via?: string | null };

const SUGGESTIONS = [
  "Which staff member has the best conversion this month?",
  "Which leads should we follow up today?",
  "Why did conversions drop compared to last period?",
  "Who is not giving return on the paid leads I gave them?",
  "Which campaign has the lowest cost per lead and best ROI?",
  "Summarise this period in 5 points for a team meeting",
];

export default function ChatPage() {
  const { startDate, endDate } = useRange();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: (message: string) => askAi({ message, history: msgs.slice(-8).map(({ role, content }) => ({ role, content })), startDate, endDate }),
    onSuccess: (r) => setMsgs((m) => [...m, { role: "assistant", content: r.answer, via: r.aiProvider }]),
    onError: () => setMsgs((m) => [...m, { role: "assistant", content: "Sorry, I couldn't get an answer right now. Please try again.", via: null }]),
  });

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length, ask.isPending]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || ask.isPending) return;
    setMsgs((m) => [...m, { role: "user", content: t }]);
    setInput("");
    ask.mutate(t);
  };

  return (
    <Glass className="flex h-[calc(100vh-15rem)] min-h-[480px] flex-col p-0 sm:p-0">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <p className="text-sm text-slate-300">Ask anything about your CRM data for the selected dates</p>
        {msgs.length > 0 && (
          <button onClick={() => setMsgs([])} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"><RotateCcw className="h-3.5 w-3.5" />New chat</button>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {!msgs.length && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 shadow-[0_0_40px_-6px_rgba(139,92,246,.9)]">
              <BrainCircuit className="h-7 w-7 text-white" strokeWidth={1.5} />
            </div>
            <p className="text-lg text-white">What would you like to know?</p>
            <p className="mt-1 max-w-md text-sm text-slate-400">I can look up your leads, deals, calls, follow-ups, team numbers and ad spend. Try one of these:</p>
            <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left text-[13px] text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
            <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
              m.role === "user" ? "bg-white/10" : "bg-gradient-to-br from-violet-500 to-cyan-400")}>
              {m.role === "user" ? <User className="h-4 w-4 text-slate-300" /> : <BrainCircuit className="h-4 w-4 text-white" />}
            </div>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
              m.role === "user" ? "bg-violet-600/30 text-white" : "border border-white/10 bg-white/[0.04] text-slate-200")}>
              {m.role === "user" ? <p className="whitespace-pre-wrap">{m.content}</p> : (
                <div className="space-y-2 [&_li]:ml-4 [&_ol]:list-decimal [&_strong]:font-semibold [&_strong]:text-white [&_table]:w-full [&_table]:text-[12px] [&_td]:border-b [&_td]:border-white/5 [&_td]:px-2 [&_td]:py-1 [&_th]:border-b [&_th]:border-white/15 [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-medium [&_th]:text-slate-300 [&_ul]:list-disc">
                  <div className="overflow-x-auto"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div>
                </div>
              )}
              {m.role === "assistant" && m.via && <p className="mt-1.5 text-[10px] text-slate-500">via {m.via}</p>}
            </div>
          </div>
        ))}
        {ask.isPending && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400"><BrainCircuit className="h-4 w-4 animate-pulse text-white" /></div>
            <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
              {[0, 150, 300].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-300" style={{ animationDelay: `${d}ms` }} />)}
            </div>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-white/10 p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-black/30 p-2 focus-within:border-violet-400/50">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            rows={1}
            placeholder="Ask about leads, team, deals…"
            className="max-h-32 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-white outline-none placeholder:text-slate-500"
          />
          <button type="submit" disabled={!input.trim() || ask.isPending} className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 text-white transition disabled:opacity-40">
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>
    </Glass>
  );
}
