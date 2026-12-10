import { api } from './api';

export interface WaBotPersona {
    name: string; role: string;
    tone: 'friendly' | 'professional' | 'casual' | 'formal' | 'enthusiastic';
    emoji: 'none' | 'few' | 'many';
    length: 'very_short' | 'short' | 'medium';
    language: string; greeting: string; about: string;
    offerings: { name: string; details: string }[];
    faqs: { q: string; a: string }[];
    knowledge: string; dos: string[]; donts: string[];
    collect: { name: boolean; business: boolean; need: boolean; budget: boolean };
    customQuestions: string[]; handoffWhen: string;
    samples: { customer: string; reply: string }[];
    closing: string;
}

export interface WaBotSettings {
    enabled: boolean;
    status: 'disconnected' | 'connecting' | 'qr' | 'connected' | 'logged_out' | 'banned_suspected';
    connectedNumber: string | null;
    businessName: string;
    systemPrompt: string;
    persona: WaBotPersona;
    dailyChatCap: number;
    minDelaySec: number;
    maxDelaySec: number;
    historyLimit: number;
    maxReplyTokens: number;
    pauseHoursOnHuman: number;
    notifyUserId: string | null;
    notifyPhone: string;
    lastError: string | null;
}

export interface WaBotConnection { serviceUp: boolean; status: WaBotSettings['status']; qr: string | null; pairingCode: string | null; number: string | null; error: string | null }
export interface WaBotChat { id: string; phone: string; name: string | null; leadId: string | null; paused: boolean; pausedUntil: string | null; pauseReason: string | null; collected: Record<string, string> | null; isSerious: boolean; lastInboundAt: string | null; updatedAt: string }
export interface WaBotMessage { id: string; direction: 'in' | 'out'; text: string; byBot: boolean; createdAt: string }

export const getWaBotSettings = async (): Promise<WaBotSettings> => (await api.get('/wa-bot/settings')).data;
export const updateWaBotSettings = async (d: Partial<WaBotSettings>): Promise<WaBotSettings> => (await api.put('/wa-bot/settings', d)).data;
export const connectWaBot = async (phone?: string) => (await api.post('/wa-bot/connect', { phone })).data;
export const getWaBotConnection = async (): Promise<WaBotConnection> => (await api.get('/wa-bot/connection')).data;
export const disconnectWaBot = async () => (await api.post('/wa-bot/disconnect')).data;
export const getWaBotChats = async (): Promise<WaBotChat[]> => (await api.get('/wa-bot/chats')).data;
export const getWaBotChatMessages = async (id: string): Promise<{ chat: WaBotChat; messages: WaBotMessage[] }> => (await api.get(`/wa-bot/chats/${id}/messages`)).data;
export const setWaBotChatPaused = async (id: string, paused: boolean) => (await api.post(`/wa-bot/chats/${id}/${paused ? 'pause' : 'resume'}`)).data;
