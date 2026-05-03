import { client, apiClient } from './client';

export interface Job {
  id: string;
  businessId: string;
  customerId: string;
  quoteId?: string;
  assignedTo?: string;
  title: string;
  description?: string;
  jobType?: string;
  status: 'unscheduled' | 'scheduled' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';
  scheduledStart?: string;
  scheduledEnd?: string;
  actualStart?: string;
  actualEnd?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  checklist: Array<{ id: string; description: string; completed: boolean }>;
  notes?: string;
  internalNotes?: string;
  isRecurring: boolean;
  recurrenceRule?: string;
  recurrenceActive?: boolean;
  totalCost?: number;
  estimatedMargin?: number;
  createdAt: string;

  customer?: { id: string; firstName: string; lastName: string };
  assignee?: { id: string; firstName: string; lastName: string };
  attachments?: Attachment[];
  timeEntries?: TimeEntry[];
}

export interface Attachment {
  id: string;
  jobId: string;
  fileUrl: string;
  fileName: string;
  fileType: 'photo' | 'video' | 'document';
  fileSize: number;
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  jobId: string;
  userId: string;
  clockIn: string;
  clockOut?: string;
  totalMinutes?: number;
  user?: { id: string; firstName: string; lastName: string };
}

export interface JobFilters {
  search?: string;
  status?: string;
  customer_id?: string;
  assigned_to?: string;
  job_type?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface JobsListResponse {
  success: boolean;
  data: Job[];
  pagination: Pagination;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  userId: string;
  changes?: Record<string, unknown>;
  createdAt: string;
  user?: { id: string; firstName: string; lastName: string };
}

export interface AuditLogResponse {
  success: boolean;
  data: AuditLogEntry[];
  pagination: Pagination;
}

export const jobsApi = {
  getJobs: (filters?: JobFilters) => {
    const params = new URLSearchParams();
    if (filters?.search) params.append('search', filters.search);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.customer_id) params.append('customer_id', filters.customer_id);
    if (filters?.assigned_to) params.append('assigned_to', filters.assigned_to);
    if (filters?.job_type) params.append('job_type', filters.job_type);
    if (filters?.date_from) params.append('date_from', filters.date_from);
    if (filters?.date_to) params.append('date_to', filters.date_to);
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    const qs = params.toString();
    return client.get<JobsListResponse>(`/jobs${qs ? `?${qs}` : ''}`);
  },

  getJobById: (id: string) =>
    client.get<{ success: boolean; data: Job }>(`/jobs/${id}`),

  createJob: (data: Partial<Job>) =>
    client.post<{ success: boolean; data: Job }>('/jobs', data),

  updateJob: (id: string, data: Partial<Job>) =>
    client.put<{ success: boolean; data: Job }>(`/jobs/${id}`, data),

  deleteJob: (id: string) =>
    client.delete<{ success: boolean }>(`/jobs/${id}`),

  updateStatus: (id: string, status: string) =>
    client.patch<{ success: boolean; data: Job }>(`/jobs/${id}/status`, { status }),

  updateChecklist: (id: string, checklist: any[]) =>
    client.patch<{ success: boolean; data: Job }>(`/jobs/${id}/checklist`, { checklist }),

  checkDuplicate: (data: { customerId: string; title: string; scheduledStart?: string }) =>
    client.post<{ success: boolean; data: { duplicates: Job[]; isDuplicate: boolean } }>(
      '/jobs/check-duplicate',
      data
    ),

  getAuditLog: (id: string, params?: { page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.page) qs.append('page', String(params.page));
    if (params?.limit) qs.append('limit', String(params.limit));
    const query = qs.toString();
    return client.get<AuditLogResponse>(`/jobs/${id}/audit-log${query ? `?${query}` : ''}`);
  },

  updateChecklistItem: (jobId: string, itemId: string, completed: boolean) =>
    client.patch<{ success: boolean; data: Job }>(`/jobs/${jobId}/checklist/${itemId}`, { completed }),

  uploadAttachment: (jobId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('jobId', jobId);
    // Determine fileType from mime
    const fileType = file.type.startsWith('image/')
      ? 'photo'
      : file.type.startsWith('video/')
      ? 'video'
      : 'document';
    formData.append('fileType', fileType);
    return apiClient.post<{ success: boolean; data: Attachment }>('/attachments/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((res) => res.data);
  },
};
