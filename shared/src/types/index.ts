// ─── Enums ────────────────────────────────────────────────────────────────────

export enum UserRole {
  Admin = 'admin',
  Dispatcher = 'dispatcher',
  Technician = 'technician',
}

export enum TradeType {
  Plumber = 'plumber',
  Electrician = 'electrician',
  HVAC = 'hvac',
  Cleaner = 'cleaner',
  Landscaper = 'landscaper',
  Handyman = 'handyman',
  Custom = 'custom',
}

export enum JobStatus {
  Unscheduled = 'unscheduled',
  Scheduled = 'scheduled',
  InProgress = 'in_progress',
  OnHold = 'on_hold',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export enum QuoteStatus {
  Draft = 'draft',
  Sent = 'sent',
  Accepted = 'accepted',
  Declined = 'declined',
  Expired = 'expired',
}

export enum InvoiceStatus {
  Draft = 'draft',
  Sent = 'sent',
  Partial = 'partial',
  Paid = 'paid',
  Overdue = 'overdue',
  Cancelled = 'cancelled',
}

export enum SubscriptionPlan {
  Solo = 'solo',
  SmallTeam = 'small_team',
  GrowingTeam = 'growing_team',
}

export enum FileType {
  Photo = 'photo',
  Video = 'video',
  Document = 'document',
}

export enum SenderType {
  Business = 'business',
  Customer = 'customer',
  Technician = 'technician',
}

// ─── Base ─────────────────────────────────────────────────────────────────────

export interface BaseEntity {
  id: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User extends BaseEntity {
  businessId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  twoFaEnabled: boolean;
}

export interface UserPublic {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatarUrl?: string;
}

// ─── Business ─────────────────────────────────────────────────────────────────

export interface Business extends BaseEntity {
  name: string;
  tradeType: TradeType;
  tradeLabel?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  logoUrl?: string;
  taxNumber?: string;
  paymentTerms?: string;
  subscriptionPlan: SubscriptionPlan;
  stripeCustomerId?: string;
}

// ─── Trade Config ─────────────────────────────────────────────────────────────

export interface InvoiceLineItemTemplate {
  description: string;
  unit: 'hour' | 'flat' | 'unit' | 'day';
  defaultRate?: number;
}

export interface TradeConfig extends BaseEntity {
  businessId: string;
  jobTypes: string[];
  serviceCategories: string[];
  checklistTemplates: string[];
  invoiceLineItems: InvoiceLineItemTemplate[];
}

// ─── Customer ─────────────────────────────────────────────────────────────────

export interface Customer extends BaseEntity {
  businessId: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  notes?: string;
  tags: string[];
  outstandingBalance: number;
  seasonalActive: boolean;
  isArchived: boolean;
  portalToken?: string;
}

// ─── Job ──────────────────────────────────────────────────────────────────────

export interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
}

export interface Job extends BaseEntity {
  businessId: string;
  customerId: string;
  quoteId?: string;
  assignedTo?: string;
  title: string;
  description?: string;
  jobType?: string;
  status: JobStatus;
  scheduledStart?: string;
  scheduledEnd?: string;
  actualStart?: string;
  actualEnd?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  checklist: ChecklistItem[];
  notes?: string;
  internalNotes?: string;
  isRecurring: boolean;
  recurrenceRule?: string;
  recurrenceActive: boolean;
  createdBy: string;
}

// ─── Job Attachment ───────────────────────────────────────────────────────────

export interface JobAttachment {
  id: string;
  jobId: string;
  uploadedBy: string;
  fileType: FileType;
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  createdAt: string;
}

// ─── Quote ────────────────────────────────────────────────────────────────────

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  unit?: string;
  total: number;
  tier?: 'good' | 'better' | 'best';
}

export interface Quote extends BaseEntity {
  businessId: string;
  customerId: string;
  quoteNumber: string;
  title?: string;
  status: QuoteStatus;
  lineItems: LineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes?: string;
  expiryDate?: string;
  sentAt?: string;
  acceptedAt?: string;
  declinedAt?: string;
  createdBy: string;
}

// ─── Invoice ──────────────────────────────────────────────────────────────────

export interface Invoice extends BaseEntity {
  businessId: string;
  customerId: string;
  jobId?: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  lineItems: LineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
  dueDate?: string;
  sentAt?: string;
  paidAt?: string;
  stripePaymentIntentId?: string;
  notes?: string;
  createdBy: string;
}

// ─── Time Entry ───────────────────────────────────────────────────────────────

export interface TimeEntry extends BaseEntity {
  jobId: string;
  userId: string;
  clockIn: string;
  clockOut?: string;
  breakMinutes: number;
  totalMinutes?: number;
  isOvertime: boolean;
  clockInLat?: number;
  clockInLng?: number;
  clockOutLat?: number;
  clockOutLng?: number;
  geofenceVerified: boolean;
}

// ─── GPS Location ─────────────────────────────────────────────────────────────

export interface GpsLocation {
  id: string;
  userId: string;
  businessId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  recordedAt: string;
}

// ─── Audit Log ────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: string;
  businessId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

// ─── Notification ─────────────────────────────────────────────────────────────

export interface Notification extends BaseEntity {
  businessId: string;
  userId?: string;
  type: string;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  sentAt?: string;
}

// ─── Message ──────────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  businessId: string;
  jobId?: string;
  senderType: SenderType;
  senderId: string;
  recipientType: SenderType;
  recipientId: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

// ─── API Response Wrappers ────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  success: false;
  error: string;
  details?: Array<{ field: string; message: string }>;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
  requiresTwoFa?: boolean;
}
