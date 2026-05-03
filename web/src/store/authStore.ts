import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as authApi from '../api/auth';
import type { RegisterData } from '../api/auth';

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

export interface AuthBusiness {
  id: string;
  name: string;
  tradeType: string;
  subscriptionPlan: string;
}

interface AuthState {
  user: AuthUser | null;
  business: AuthBusiness | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  requiresTwoFa: boolean;
  tempToken: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  setAccessToken: (token: string) => void;

  // Internal — used by API client and 2FA flow
  _setAuth: (user: AuthUser, business: AuthBusiness | null, accessToken: string) => void;
  _setTwoFaPending: (tempToken: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      business: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      requiresTwoFa: false,
      tempToken: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const result = await authApi.login(email, password);

          if (result.requiresTwoFa && result.tempToken) {
            set({
              requiresTwoFa: true,
              tempToken: result.tempToken,
              isLoading: false,
            });
            return;
          }

          if (result.user && result.tokens) {
            localStorage.setItem('accessToken', result.tokens.accessToken);
            // refreshToken is now an httpOnly cookie set by the server
            set({
              user: result.user,
              business: result.business,
              accessToken: result.tokens.accessToken,
              isAuthenticated: true,
              requiresTwoFa: false,
              tempToken: null,
              isLoading: false,
            });
          }
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : 'Login failed. Please check your credentials.';
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      register: async (data) => {
        set({ isLoading: true, error: null });
        try {
          const result = await authApi.register(data);

          localStorage.setItem('accessToken', result.tokens.accessToken);
          // refreshToken is now an httpOnly cookie set by the server

          set({
            user: result.user,
            business: result.business,
            accessToken: result.tokens.accessToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : 'Registration failed. Please try again.';
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      logout: async () => {
        set({ isLoading: true });
        try {
          await authApi.logout();
        } catch {
          // Ignore logout errors — clear state regardless
        } finally {
          localStorage.removeItem('accessToken');
          // refreshToken cookie is cleared by the server on logout
          set({
            user: null,
            business: null,
            accessToken: null,
            isAuthenticated: false,
            requiresTwoFa: false,
            tempToken: null,
            isLoading: false,
            error: null,
          });
        }
      },

      refreshToken: async () => {
        try {
          // No token needed in body — httpOnly cookie is sent automatically
          const result = await authApi.refreshToken();
          localStorage.setItem('accessToken', result.accessToken);
          set({ accessToken: result.accessToken });
        } catch {
          get().logout();
        }
      },

      refreshAuth: async () => {
        const storedAccessToken = localStorage.getItem('accessToken');
        if (!storedAccessToken) return;

        try {
          const result = await authApi.getMe();
          if (result.user && result.business) {
            set({
              user: result.user,
              business: result.business,
              isAuthenticated: true,
            });
          }
        } catch {
          // Refresh failed — log out
          get().logout();
        }
      },

      clearError: () => set({ error: null }),

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      setAccessToken: (token) => {
        localStorage.setItem('accessToken', token);
        set({ accessToken: token });
      },

      _setAuth: (user, business, accessToken) => {
        localStorage.setItem('accessToken', accessToken);
        set({
          user,
          business,
          accessToken,
          isAuthenticated: true,
          requiresTwoFa: false,
          tempToken: null,
        });
      },

      _setTwoFaPending: (tempToken) => {
        set({ requiresTwoFa: true, tempToken });
      },
    }),
    {
      name: 'tradeflow-auth',
      partialize: (state) => ({
        user: state.user,
        business: state.business,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
