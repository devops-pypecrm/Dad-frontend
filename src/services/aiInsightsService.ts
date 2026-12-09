import { api } from "@/services/api";

export interface RangeParams { startDate?: string; endDate?: string; refresh?: boolean }
const q = (p: RangeParams) => ({ startDate: p.startDate, endDate: p.endDate, ...(p.refresh ? { refresh: "1" } : {}) });

export interface Totals {
  newLeads: number; leadsWon: number; leadsLost: number; conversionRate: number; dealsWon: number; revenueWon: number;
  dealsLost: number; calls: number; connectedCalls: number; talkMinutes: number; meetings: number; followUpsCompleted: number;
}
export interface Overview {
  range: string; current: Totals; previous: Totals; overdueFollowUps: number;
  sources: { source: string; leads: number; won: number; lost: number; conversionRate: number }[];
  statuses: { status: string; count: number }[];
  trend: { date: string; leads: number; won: number }[];
  analysis: { headline: string; goingWell: string[]; dropping: string[]; why: string[] };
  aiProvider: string | null;
}
export interface Member {
  userId: string; name: string; role: string; leadsHandled: number; won: number; conversionRate: number; revenue: number;
  calls: number; connectedCalls: number; talkMinutes: number; followUpsDone: number; overdueFollowUps: number; medianResponseMins: number | null; score: number;
}
export interface Team {
  range: string; members: Member[]; aiProvider: string | null;
  analysis: { summary: string; topPerformers: { name: string; why: string }[]; needsSupport: { name: string; why: string; suggestion: string }[] };
}
export interface Pipeline {
  range: string; staleDays: number; idleDays: number; aiProvider: string | null;
  stuckDeals: { id: string; name: string; stage: string; amount: number; daysIdle: number | null; owner: string; leadId: string | null; leadName: string | null }[];
  stuckDealsTotal: number;
  openPipeline: { stage: string; deals: number; value: number }[];
  idleLeads: { id: string; name: string; status: string; source: string; owner: string; daysSinceContact: number | null; score: number }[];
  idleLeadsTotal: number;
  bestSources: { source: string; leads: number; won: number; conversionRate: number }[];
  analysis: { summary: string; notes: string[] };
}
export type Sentiment = "positive" | "neutral" | "negative";
export interface Feedback {
  range: string; total: number; counts: Record<Sentiment, number>; summary: string; aiProvider: string | null;
  complaints: { topic: string; count: number; example: string }[];
  messages: { id: string; text: string; at: string; leadId: string | null; leadName: string | null; channel: "whatsapp" | "instagram" | "staff_note"; sentiment: Sentiment; topic: string | null }[];
}
export interface Recommendation { title: string; detail: string; type: "reassign" | "follow_up" | "stuck_deal" | "training" | "source" | "other"; priority: "high" | "medium" | "low" }
export interface AiSettings {
  provider: "platform" | "gemini" | "groq" | "custom"; model: string; baseUrl: string; hasApiKey: boolean; platformAvailable: boolean;
  defaults: Record<"gemini" | "groq" | "custom", string>;
}

const B = "/ai-insights";
export const getOverview = async (p: RangeParams) => (await api.get<Overview>(`${B}/overview`, { params: q(p) })).data;
export const getTeam = async (p: RangeParams) => (await api.get<Team>(`${B}/team`, { params: q(p) })).data;
export const getPipeline = async (p: RangeParams) => (await api.get<Pipeline>(`${B}/pipeline`, { params: q(p) })).data;
export const getFeedback = async (p: RangeParams) => (await api.get<Feedback>(`${B}/feedback`, { params: q(p) })).data;
export const getRecommendations = async (p: RangeParams) =>
  (await api.get<{ recommendations: Recommendation[]; aiProvider: string | null }>(`${B}/recommendations`, { params: q(p) })).data;
export const askAi = async (body: { message: string; history: { role: "user" | "assistant"; content: string }[]; startDate?: string; endDate?: string }) =>
  (await api.post<{ answer: string; aiProvider: string | null }>(`${B}/chat`, body, { timeout: 120000 })).data;
export const getAiSettings = async () => (await api.get<AiSettings>(`${B}/settings`)).data;
export const saveAiSettings = async (body: { provider: string; apiKey?: string; model?: string; baseUrl?: string }) => (await api.put<AiSettings>(`${B}/settings`, body)).data;
export const testAiSettings = async () => (await api.post<{ ok: boolean; message: string }>(`${B}/settings/test`, {}, { timeout: 120000 })).data;
