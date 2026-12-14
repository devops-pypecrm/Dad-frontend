import { api } from './api';

export interface Interval { start: string; end: string }
export type WeeklyHours = Record<string, Interval[]>;
export interface DateOverride { date: string; intervals: Interval[] }

export interface SchedulingProfile {
    id: string; slug: string; timezone: string; weekly: WeeklyHours; overrides: DateOverride[] | null;
}

export type LocationType = 'google_meet' | 'phone' | 'in_person' | 'custom';

export interface EventType {
    id: string; title: string; slug: string; description: string | null; durationMin: number;
    locationType: LocationType; locationDetail: string | null; color: string; isActive: boolean;
    bufferBeforeMin: number; bufferAfterMin: number; minNoticeMin: number; maxDaysAhead: number;
    dailyLimit: number | null; slotStepMin: number | null;
}

export interface Booking {
    id: string; inviteeName: string; inviteeEmail: string; inviteePhone: string | null; notes: string | null;
    startTime: string; endTime: string; status: 'confirmed' | 'cancelled'; meetUrl: string | null;
    inviteeTimezone: string; cancelReason: string | null;
    eventType: { title: string; color: string; locationType: LocationType };
}

export const bookingPageUrl = (slug: string, eventSlug?: string) =>
    `${window.location.origin}/book/${slug}${eventSlug ? `/${eventSlug}` : ''}`;

// Authenticated
export const getSchedulingProfile = async (): Promise<SchedulingProfile> => (await api.get('/scheduling/profile')).data;
export const updateSchedulingProfile = async (data: Partial<Pick<SchedulingProfile, 'timezone' | 'weekly' | 'overrides' | 'slug'>>): Promise<SchedulingProfile> =>
    (await api.put('/scheduling/profile', data)).data;
export const getEventTypes = async (): Promise<EventType[]> => (await api.get('/scheduling/event-types')).data;
export const createEventType = async (data: Partial<EventType>): Promise<EventType> => (await api.post('/scheduling/event-types', data)).data;
export const updateEventType = async (id: string, data: Partial<EventType>): Promise<EventType> => (await api.put(`/scheduling/event-types/${id}`, data)).data;
export const deleteEventType = async (id: string) => (await api.delete(`/scheduling/event-types/${id}`)).data;
export const getBookings = async (scope: 'upcoming' | 'past' | 'cancelled'): Promise<Booking[]> => (await api.get(`/scheduling/bookings?scope=${scope}`)).data;
export const createBookingMeetLink = async (id: string): Promise<{ meetUrl: string }> => (await api.post(`/scheduling/bookings/${id}/meet-link`)).data;
export const cancelBooking = async (id: string, reason?: string) => (await api.post(`/scheduling/bookings/${id}/cancel`, { reason })).data;

export const getGoogleSchedulingStatus = async (): Promise<{ configured: boolean; connected: boolean; email: string | null; scriptConnected?: boolean }> => (await api.get('/scheduling/google/status')).data;
export const getGoogleSchedulingAuthUrl = async (): Promise<string> => (await api.get('/scheduling/google/auth-url')).data.authUrl;
export const connectGoogleScheduling = async (code: string) => (await api.post('/scheduling/google/callback', { code })).data;
export const saveMeetScript = async (data: { url: string; secret: string; shared?: boolean }) => (await api.put('/scheduling/meet-script', data)).data;
export const removeMeetScript = async () => (await api.delete('/scheduling/meet-script')).data;
export const disconnectGoogleScheduling = async () => (await api.delete('/scheduling/google')).data;

// Public (no login)
export interface PublicEventType { title: string; slug: string; description: string | null; durationMin: number; locationType: LocationType; color: string; maxDaysAhead: number }
export const getPublicHost = async (hostSlug: string): Promise<{ host: { name: string; image: string | null }; timezone: string; eventTypes: PublicEventType[] }> =>
    (await api.get(`/public/schedule/${hostSlug}`)).data;
export const getPublicEventType = async (hostSlug: string, eventSlug: string): Promise<{ host: { name: string; image: string | null }; hostTimezone: string; eventType: PublicEventType }> =>
    (await api.get(`/public/schedule/${hostSlug}/${eventSlug}`)).data;
export const getPublicSlots = async (hostSlug: string, eventSlug: string, from: string, to: string): Promise<{ slots: string[]; hostTimezone: string }> =>
    (await api.get(`/public/schedule/${hostSlug}/${eventSlug}/slots`, { params: { from, to } })).data;
export const publicBook = async (hostSlug: string, eventSlug: string, data: { name: string; email: string; phone?: string; notes?: string; start: string; timezone: string }): Promise<{ token: string; startTime: string; endTime: string; meetUrl: string | null }> =>
    (await api.post(`/public/schedule/${hostSlug}/${eventSlug}/book`, data)).data;
export interface PublicBooking {
    status: 'confirmed' | 'cancelled'; startTime: string; endTime: string; meetUrl: string | null; inviteeName: string; inviteeTimezone: string;
    host: { name: string }; eventType: PublicEventType & { locationDetail: string | null }; hostSlug: string;
}
export const getPublicBooking = async (token: string): Promise<PublicBooking> => (await api.get(`/public/schedule/booking/${token}`)).data;
export const cancelPublicBooking = async (token: string, reason?: string) => (await api.post(`/public/schedule/booking/${token}/cancel`, { reason })).data;
export const reschedulePublicBooking = async (token: string, start: string): Promise<{ token: string }> => (await api.post(`/public/schedule/booking/${token}/reschedule`, { start })).data;
