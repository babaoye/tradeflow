import { client } from './client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TechnicianUtilization {
  userId: string;
  name: string;
  total_minutes: number;
}

export interface DashboardSummary {
  jobs_today: number;
  jobs_this_month: number;
  revenue_this_month: number;
  outstanding_invoices: number;
  outstanding_count: number;
  technician_utilization: TechnicianUtilization[];
  recent_activity: Array<{
    type: 'job' | 'payment' | 'quote' | 'message';
    title: string;
    description: string;
    timestamp: string;
  }>;
}

// ─── Reports API ──────────────────────────────────────────────────────────────

export async function getDashboard() {
  return client.get<{ success: boolean; data: DashboardSummary }>('/reports/dashboard');
}

export const reportsApi = { getDashboard };
