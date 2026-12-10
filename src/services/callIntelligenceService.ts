import { api } from './api';

export interface CallInsights {
    needs: string[];
    objections: string[];
    promises: string[];
    nextSteps: string[];
    topics: string[];
    sentiment: 'positive' | 'neutral' | 'negative';
}

export interface CallAi {
    status: 'pending' | 'processing' | 'done' | 'failed' | 'skipped';
    summary?: string | null;
    transcript?: string | null;
    insights?: CallInsights | null;
    error?: string | null;
    language?: string | null;
    followUpId?: string | null;
}

export interface CallAiSettings { enabled: boolean; autoFollowUp: boolean; providerAvailable: boolean }

export interface CallSearchResult {
    id: string;
    interactionId: string;
    summary: string | null;
    insights: CallInsights | null;
    snippet: string | null;
    date: string;
    duration: number | null;
    direction?: string;
    phone?: string;
    agent: string | null;
    lead: { id: string; name: string } | null;
}

export const getCallAiSettings = async (): Promise<CallAiSettings> => (await api.get('/call-intelligence/settings')).data;
export const updateCallAiSettings = async (data: Partial<Pick<CallAiSettings, 'enabled' | 'autoFollowUp'>>): Promise<CallAiSettings> =>
    (await api.put('/call-intelligence/settings', data)).data;
export const processCallAi = async (interactionId: string): Promise<{ message: string }> =>
    (await api.post(`/call-intelligence/interaction/${interactionId}/process`)).data;
export const searchCallAi = async (params: { q?: string; sentiment?: string; from?: string; to?: string; page?: number }) =>
    (await api.get('/call-intelligence/search', { params })).data as { total: number; page: number; pages: number; results: CallSearchResult[] };
export const getCallAi = async (interactionId: string): Promise<CallAi | null> =>
    (await api.get(`/call-intelligence/interaction/${interactionId}`)).data || null;
