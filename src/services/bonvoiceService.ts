import { api } from "@/services/api";

export interface BonvoiceConfig {
  configured: boolean;
  connected: boolean;
  username?: string;
  hasPassword?: boolean;
  callerId?: string;
  channelId?: string;
  webhookUrl?: string | null;
  connectedAt?: string | null;
  lastError?: string | null;
  test?: { ok: boolean; message?: string };
}

export interface BonvoiceAgent {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone?: string | null;
  mapping: { agentNumber?: string | null; isActive?: boolean } | null;
}

const BASE = "/integrations/bonvoice";

export const getBonvoiceStatus = async () => (await api.get<{ enabled: boolean }>(`${BASE}/status`)).data;
export const getBonvoiceConfig = async () => (await api.get<BonvoiceConfig>(`${BASE}/config`)).data;
export const saveBonvoiceConfig = async (body: { username: string; password?: string; callerId: string; channelId?: string }) =>
  (await api.put<BonvoiceConfig>(`${BASE}/config`, body)).data;
export const disconnectBonvoice = async () => (await api.delete(`${BASE}/config`)).data;
export const testBonvoice = async () => (await api.post<{ message: string }>(`${BASE}/test`)).data;
export const getBonvoiceAgents = async () => (await api.get<BonvoiceAgent[]>(`${BASE}/agents`)).data;
export const saveBonvoiceAgent = async (userId: string, agentNumber: string) =>
  (await api.put(`${BASE}/agents/${userId}`, { agentNumber })).data;
export const startBonvoiceCall = async (body: { leadId?: string; contactId?: string; phone?: string }) =>
  (await api.post<{ message: string; interactionId: string }>(`${BASE}/call`, body)).data;
