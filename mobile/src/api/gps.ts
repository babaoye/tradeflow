import { client } from './client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PostLocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  recorded_at?: string;
}

export interface GpsHistoryParams {
  date?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

export interface GpsHistoryEntry {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
}

export interface GpsHistoryResponse {
  success: boolean;
  data: GpsHistoryEntry[];
  pagination?: {
    total: number;
    limit: number;
    offset: number;
  };
}

// ─── GPS API ──────────────────────────────────────────────────────────────────

/** POST /gps/location — save a GPS location for the authenticated technician */
export async function postLocation(data: PostLocationData) {
  return client.post<{ success: boolean; data: unknown }>('/gps/location', data);
}

/** GET /gps/history/:userId — get GPS location history for a specific user */
export async function getHistory(userId: string, params?: GpsHistoryParams) {
  const searchParams = new URLSearchParams();
  if (params?.date) searchParams.set('date', params.date);
  if (params?.from) searchParams.set('from', params.from);
  if (params?.to) searchParams.set('to', params.to);
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset));

  const query = searchParams.toString();
  return client.get<GpsHistoryResponse>(
    `/gps/history/${userId}${query ? `?${query}` : ''}`
  );
}

export const gpsApi = { postLocation, getHistory };
