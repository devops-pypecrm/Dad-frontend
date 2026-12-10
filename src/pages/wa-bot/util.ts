import type { WaBotChat } from '@/services/waBotService';

export type Err = { response?: { data?: { message?: string } } };
export const errMsg = (e: Err) => e?.response?.data?.message || 'Something went wrong';
export const isChatPaused = (c: Pick<WaBotChat, 'paused' | 'pausedUntil'>) => c.paused || (!!c.pausedUntil && new Date(c.pausedUntil) > new Date());
