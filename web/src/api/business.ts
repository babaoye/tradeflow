import { client } from './client';
import type { Business, TradeConfig } from '@shared/types';

// ─── Profile ──────────────────────────────────────────────────────────────────

export async function getProfile() {
  return client.get<{ success: boolean; data: { business: Business; user: any } }>('/business/profile');
}

export async function updateProfile(data: Partial<Business>) {
  return client.put<{ success: boolean; data: Business }>('/business/profile', data);
}

// ─── Trade Config ─────────────────────────────────────────────────────────────

export async function getTradeConfig() {
  return client.get<{ success: boolean; data: TradeConfig }>('/business/trade-config');
}

export async function updateTradeConfig(data: Partial<TradeConfig>) {
  return client.put<{ success: boolean; data: TradeConfig }>('/business/trade-config', data);
}

export const businessApi = {
  getProfile,
  updateProfile,
  getTradeConfig,
  updateTradeConfig,
};