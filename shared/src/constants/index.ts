export * from './trades';

// Subscription plan limits
export const PLAN_LIMITS = {
  solo: { maxUsers: 1 },
  small_team: { maxUsers: 5 },
  growing_team: { maxUsers: 10 },
} as const;

// Subscription plan pricing (USD/month)
export const PLAN_PRICING = {
  solo: 29,
  small_team: 59,
  growing_team: 99,
} as const;

// Job status display labels
export const JOB_STATUS_LABELS: Record<string, string> = {
  unscheduled: 'Unscheduled',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

// Job status colors (Tailwind CSS classes)
export const JOB_STATUS_COLORS: Record<string, string> = {
  unscheduled: 'gray',
  scheduled: 'blue',
  in_progress: 'yellow',
  on_hold: 'orange',
  completed: 'green',
  cancelled: 'red',
};

// Quote status display labels
export const QUOTE_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  declined: 'Declined',
  expired: 'Expired',
};

// Invoice status display labels
export const INVOICE_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  sent: 'Sent',
  partial: 'Partial',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

// Default pagination
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// File upload limits
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo'];
export const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

// GPS tracking interval (milliseconds)
export const GPS_TRACKING_INTERVAL_MS = 10_000; // 10 seconds

// Geofence radius (meters)
export const GEOFENCE_RADIUS_METERS = 100;

// Auth
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_LOCKOUT_MINUTES = 15;
