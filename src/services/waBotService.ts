import { api } from './api';

export interface WaBotSettings {
    enabled: boolean;
    status: 'disconnected' | 'connecting' | 'qr' | 'connected' | 'logged_out' | 'banned_suspected';
    connectedNumber: string | null;
    businessName: string;
    systemPrompt: string;
    defaultPrompt: string;
    dailyChatCap: number;
    minDelaySec: number;
    maxDelaySec: number;
    historyLimit: number;
    maxReplyTokens: number;
    pauseHoursOnHuman: number;
    notifyUserId: string | null;
    notifyPhone: string;
    riskAcknowledgedAt: string | null;
    lastError: string | null;
}

export interface WaBotConnection { serviceUp: boolean; status: WaBotSettings['status']; qr: string | null; pairingCode: string | null; number: string | null; error: string | null }
export interface WaBotChat { id: string; phone: string; name: string | null; leadId: string | null; paused: boolean; pausedUntil: string | null; pauseReason: string | null; collected: Record<string, string> | null; isSerious: boolean; lastInboundAt: string | null; updatedAt: string }
export interface WaBotMessage { id: string; direction: 'in' | 'out'; text: string; byBot: boolean; createdAt: string }

export const getWaBotSettings = async (): Promise<WaBotSettings> => (await api.get('/wa-bot/settings')).data;
export const updateWaBotSettings = async (d: Partial<WaBotSettings>): Promise<WaBotSettings> => (await api.put('/wa-bot/settings', d)).data;
export const acknowledgeWaBotRisk = async (): Promise<WaBotSettings> => (await api.post('/wa-bot/acknowledge')).data;
export const connectWaBot = async (phone?: string) => (await api.post('/wa-bot/connect', { phone })).data;
export const getWaBotConnection = async (): Promise<WaBotConnection> => (await api.get('/wa-bot/connection')).data;
export const disconnectWaBot = async () => (await api.post('/wa-bot/disconnect')).data;
export const getWaBotChats = async (): Promise<WaBotChat[]> => (await api.get('/wa-bot/chats')).data;
export const getWaBotChatMessages = async (id: string): Promise<{ chat: WaBotChat; messages: WaBotMessage[] }> => (await api.get(`/wa-bot/chats/${id}/messages`)).data;
export const setWaBotChatPaused = async (id: string, paused: boolean) => (await api.post(`/wa-bot/chats/${id}/${paused ? 'pause' : 'resume'}`)).data;
