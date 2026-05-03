import { apiClient } from './client';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: 'admin' | 'dispatcher' | 'technician';
  businessId: string;
  avatarUrl?: string | null;
  isActive: boolean;
  twoFaEnabled: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface Business {
  id: string;
  name: string;
  tradeType: string;
  subscriptionPlan: string;
}

export interface LoginResponse {
  requiresTwoFa: boolean;
  tempToken?: string;
  user: AuthUser | null;
  business: Business | null;
  tokens: AuthTokens | null;
}

export interface RegisterResponse {
  user: AuthUser;
  business: Business;
  tokens: AuthTokens;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  businessName: string;
  tradeType: string;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await apiClient.post<{ success: boolean; data: LoginResponse }>('/auth/login', {
    email,
    password,
  });
  return res.data.data;
}

export async function register(data: RegisterData): Promise<RegisterResponse> {
  const res = await apiClient.post<{ success: boolean; data: RegisterResponse }>(
    '/auth/register',
    data
  );
  return res.data.data;
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function refreshToken(): Promise<{ accessToken: string; expiresIn: number }> {
  // Refresh token is sent automatically via httpOnly cookie
  const res = await apiClient.post<{
    success: boolean;
    data: { accessToken: string; expiresIn: number };
  }>('/auth/refresh-token');
  return res.data.data;
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const res = await apiClient.post<{ success: boolean; data: { message: string } }>(
    '/auth/forgot-password',
    { email }
  );
  return res.data.data;
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const res = await apiClient.post<{ success: boolean; data: { message: string } }>(
    '/auth/reset-password',
    { token, newPassword }
  );
  return res.data.data;
}

export async function setup2fa(): Promise<{
  secret: string;
  qrCode: string;
  otpauthUrl: string;
}> {
  const res = await apiClient.post<{
    success: boolean;
    data: { secret: string; qrCode: string; otpauthUrl: string };
  }>('/auth/setup-2fa');
  return res.data.data;
}

export async function verify2fa(
  tempToken: string,
  token: string
): Promise<LoginResponse> {
  const res = await apiClient.post<{ success: boolean; data: LoginResponse }>(
    '/auth/verify-2fa',
    { tempToken, token }
  );
  return res.data.data;
}

export async function getMe(): Promise<{ user: AuthUser; business: Business }> {
  const res = await apiClient.get<{
    success: boolean;
    data: { user: AuthUser; business: Business };
  }>('/auth/me');
  return res.data.data;
}
