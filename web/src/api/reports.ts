import { client } from './client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TechnicianUtilization {
  userId: string;
  name: string;
  total_minutes: number;
}

export interface RecentActivity {
  type: 'job' | 'payment' | 'quote';
  title: string;
  description: string;
  timestamp: string;
}

export interface DashboardSummary {
  jobs_today: number;
  jobs_this_month: number;
  revenue_this_month: number;
  outstanding_invoices: number;
  outstanding_count: number;
  technician_utilization: TechnicianUtilization[];
  recent_activity: RecentActivity[];
}

export interface ReportParams {
  startDate?: string;
  endDate?: string;
  technicianId?: string;
}

export type ExportFormat = 'csv' | 'pdf';
export type ReportType =
  | 'dashboard'
  | 'revenue-by-service'
  | 'revenue-by-technician'
  | 'job-completion-rate'
  | 'estimate-conversion-rate';

// ─── Reports API ──────────────────────────────────────────────────────────────

export async function getDashboard() {
  return client.get<{ success: boolean; data: DashboardSummary }>('/reports/dashboard');
}

export async function getRevenueByService(params?: ReportParams) {
  const query = buildQuery(params);
  return client.get<{ success: boolean; data: unknown[] }>(`/reports/revenue-by-service${query}`);
}

export async function getRevenueByTechnician(params?: ReportParams) {
  const query = buildQuery(params);
  return client.get<{ success: boolean; data: unknown[] }>(`/reports/revenue-by-technician${query}`);
}

export async function getJobCompletionRate(params?: ReportParams) {
  const query = buildQuery(params);
  return client.get<{ success: boolean; data: unknown }>(`/reports/job-completion-rate${query}`);
}

export async function getEstimateConversionRate(params?: ReportParams) {
  const query = buildQuery(params);
  return client.get<{ success: boolean; data: unknown }>(`/reports/estimate-conversion-rate${query}`);
}

export async function exportReport(report: ReportType, format: ExportFormat, params?: ReportParams) {
  const searchParams = new URLSearchParams({ report, format });
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);
  return client.get<Blob>(`/reports/export?${searchParams.toString()}`);
}

function buildQuery(params?: ReportParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.startDate) searchParams.set('startDate', params.startDate);
  if (params.endDate) searchParams.set('endDate', params.endDate);
  if (params.technicianId) searchParams.set('technicianId', params.technicianId);
  const str = searchParams.toString();
  return str ? `?${str}` : '';
}

export const reportsApi = {
  getDashboard,
  getRevenueByService,
  getRevenueByTechnician,
  getJobCompletionRate,
  getEstimateConversionRate,
  exportReport,
};
