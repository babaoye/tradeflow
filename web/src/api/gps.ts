import { client } from './client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PostLocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  recorded_at?: string;
}

export interface TechnicianLocation {
  user: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    avatar_url: string | null;
  };
  location: {
    id: string;
    latitude: number;
    longitude: number;
    accuracy: number | null;
    recorded_at: string;
  } | null;
}

export interface GpsHistoryParams {
  date?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

// ─── GPS API ──────────────────────────────────────────────────────────────────

/** POST /gps/location — save a GPS location for the authenticated user */
export async function postLocation(data: PostLocationData) {
  return client.post<{ success: boolean; data: unknown }>('/gps/location', data);
}

/** GET /gps/technicians — get live technician locations for the business */
export async function getTechnicians() {
  return client.get<{ success: boolean; data: TechnicianLocation[] }>('/gps/technicians');
}

/** GET /gps/history/:userId — get GPS history for a specific technician */
export async function getHistory(userId: string, params?: GpsHistoryParams) {
  const searchParams = new URLSearchParams();
  if (params?.date) searchParams.set('date', params.date);
  if (params?.from) searchParams.set('from', params.from);
  if (params?.to) searchParams.set('to', params.to);
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset));

  const query = searchParams.toString();
  return client.get<{ success: boolean; data: unknown }>(
    `/gps/history/${userId}${query ? `?${query}` : ''}`
  );
}

export const gpsApi = { postLocation, getTechnicians, getHistory };
