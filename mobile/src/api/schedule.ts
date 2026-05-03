import { client } from './client';
import type { Job } from '@shared/types';

// ─── Schedule ─────────────────────────────────────────────────────────────────

export async function getSchedule(startDate: string, endDate: string, technicianId?: string) {
  const params = new URLSearchParams({
    startDate,
    endDate,
    ...(technicianId && { technicianId }),
  });
  return client.get<{ success: boolean; data: Job[] }>(`/schedule?${params.toString()}`);
}

export async function checkConflict(data: {
  technicianId: string;
  scheduledStart: string;
  scheduledEnd: string;
  excludeJobId?: string;
}) {
  return client.post<{ success: boolean; data: { hasConflict: boolean } }>('/schedule/check-conflict', data);
}

export async function getTechniciansLiveLocations() {
  return client.get<{ success: boolean; data: Array<{ id: string; firstName: string; lastName: string; latitude?: number; longitude?: number }> }>(
    '/schedule/technicians-locations'
  );
}

export async function getGPSHistory(userId: string, startDate: string, endDate: string) {
  const params = new URLSearchParams({
    userId,
    startDate,
    endDate,
  });
  return client.get<{ success: boolean; data: Array<{ latitude: number; longitude: number; recordedAt: string }> }>(
    `/schedule/gps-history?${params.toString()}`
  );
}

// ─── Time Entry ───────────────────────────────────────────────────────────────

export async function clockIn(jobId: string, latitude: number, longitude: number) {
  return client.post<{ success: boolean; data: any }>('/schedule/clock-in', {
    jobId,
    latitude,
    longitude,
  });
}

export async function clockOut(
  timeEntryId: string,
  latitude: number,
  longitude: number,
  breakMinutes?: number
) {
  return client.post<{ success: boolean; data: any }>('/schedule/clock-out', {
    timeEntryId,
    latitude,
    longitude,
    breakMinutes,
  });
}

export async function getTimesheet(startDate: string, endDate: string, userId?: string) {
  const params = new URLSearchParams({
    startDate,
    endDate,
    ...(userId && { userId }),
  });
  return client.get<{ success: boolean; data: any[] }>(`/schedule/timesheet?${params.toString()}`);
}

export const scheduleApi = { getSchedule, checkConflict, getTechniciansLiveLocations, getGPSHistory, clockIn, clockOut, getTimesheet };