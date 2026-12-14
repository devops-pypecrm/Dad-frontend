import { api } from "@/services/api";

export interface BonvoiceConfig {
  configured: boolean;
  connected: boolean;
  username?: string;
  hasPassword?: boolean;
  callerId?: string;
  channelId?: string;
  numbers?: BonvoiceNumber[];
  createLeadsFromCalls?: boolean;
  webhookUrl?: string | null;
  connectedAt?: string | null;
  lastError?: string | null;
  test?: { ok: boolean; message?: string };
}

export interface BonvoiceNumber {
  id: string;
  label: string;
  callerId: string;
  channelId: string;
  branchId: string | null;
}

export interface BonvoiceAgent {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  mapping: { agentNumber?: string | null; isActive?: boolean; numberId?: string | null } | null;
}

const BASE = "/integrations/bonvoice";

export const getBonvoiceStatus = async () => (await api.get<{ enabled: boolean }>(`${BASE}/status`)).data;
export const getBonvoiceConfig = async () => (await api.get<BonvoiceConfig>(`${BASE}/config`)).data;
export const saveBonvoiceConfig = async (body: { username: string; password?: string; callerId: string; channelId?: string; numbers?: Partial<BonvoiceNumber>[] }) =>
  (await api.put<BonvoiceConfig>(`${BASE}/config`, body)).data;
export const saveBonvoiceOptions = async (body: { createLeadsFromCalls: boolean }) =>
  (await api.put<BonvoiceConfig>(`${BASE}/options`, body)).data;
export const disconnectBonvoice = async () => (await api.delete(`${BASE}/config`)).data;
export const testBonvoice = async () => (await api.post<{ message: string }>(`${BASE}/test`)).data;
export const getBonvoiceAgents = async () => (await api.get<BonvoiceAgent[]>(`${BASE}/agents`)).data;
export const saveBonvoiceAgent = async (userId: string, body: { agentNumber: string; isActive?: boolean; numberId?: string | null }) =>
  (await api.put(`${BASE}/agents/${userId}`, body)).data;
export const startBonvoiceCall = async (body: { leadId?: string; contactId?: string; phone?: string }) =>
  (await api.post<{ message: string; interactionId: string }>(`${BASE}/call`, body)).data;

export interface BonvoiceCall {
  id: string;
  date: string;
  direction: "inbound" | "outbound";
  callStatus: string | null;
  duration: number | null;
  hardwareDuration: number | null;
  phoneNumber: string | null;
  recordingUrl: string | null;
  description: string | null;
  lead: { id: string; firstName: string; lastName?: string | null } | null;
  createdBy: { id: string; firstName: string; lastName?: string | null } | null;
}

export interface BonvoiceCallsResponse {
  items: BonvoiceCall[];
  total: number;
  page: number;
  limit: number;
  summary: { total: number; connected: number; notConnected: number; inProgress: number; inbound: number; talkSeconds: number };
}

export const getBonvoiceCalls = async (params: { startDate?: string; endDate?: string; page?: number; limit?: number }) =>
  (await api.get<BonvoiceCallsResponse>(`${BASE}/calls`, { params })).data;
