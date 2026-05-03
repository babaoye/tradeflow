import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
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
  isHydrated: boolean;
  isLoading: boolean;
  error: string | null;
  requiresTwoFa: boolean;
  tempToken: string | null;

  // Actions
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => void;
  setAccessToken: (token: string) => Promise<void>;
  clearError: () => void;

  // Internal helpers
  _setAuth: (user: AuthUser, business: AuthBusiness | null, accessToken: string) => void;
  _setTwoFaPending: (tempToken: string) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  business: null,
  accessToken: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: false,
  error: null,
  requiresTwoFa: false,
  tempToken: null,

  hydrate: async () => {
    try {
      const [tokenStr, userStr, businessStr] = await Promise.all([
        SecureStore.getItemAsync('accessToken'),
        SecureStore.getItemAsync('authUser'),
        SecureStore.getItemAsync('authBusiness'),
      ]);

      if (tokenStr && userStr) {
        const user = JSON.parse(userStr) as AuthUser;
        const business = businessStr ? (JSON.parse(businessStr) as AuthBusiness) : null;
        set({ user, business, accessToken: tokenStr, isAuthenticated: true, isHydrated: true });
      } else {
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },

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
        await Promise.all([
          SecureStore.setItemAsync('accessToken', result.tokens.accessToken),
          SecureStore.setItemAsync('authUser', JSON.stringify(result.user)),
          result.business
            ? SecureStore.setItemAsync('authBusiness', JSON.stringify(result.business))
            : Promise.resolve(),
          result.tokens.refreshToken
            ? SecureStore.setItemAsync('refreshToken', result.tokens.refreshToken)
            : Promise.resolve(),
        ]);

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
      const message = err instanceof Error ? err.message : 'Login failed';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authApi.register(data);

      await Promise.all([
        SecureStore.setItemAsync('accessToken', result.tokens.accessToken),
        SecureStore.setItemAsync('authUser', JSON.stringify(result.user)),
        SecureStore.setItemAsync('authBusiness', JSON.stringify(result.business)),
        result.tokens.refreshToken
          ? SecureStore.setItemAsync('refreshToken', result.tokens.refreshToken)
          : Promise.resolve(),
      ]);

      set({
        user: result.user,
        business: result.business,
        accessToken: result.tokens.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors
    }
    await Promise.all([
      SecureStore.deleteItemAsync('accessToken'),
      SecureStore.deleteItemAsync('refreshToken'),
      SecureStore.deleteItemAsync('authUser'),
      SecureStore.deleteItemAsync('authBusiness'),
    ]);
    set({
      user: null,
      business: null,
      accessToken: null,
      isAuthenticated: false,
      requiresTwoFa: false,
      tempToken: null,
      error: null,
    });
  },

  updateUser: (updates) =>
    set((state) => {
      const updatedUser = state.user ? { ...state.user, ...updates } : null;
      if (updatedUser) {
        SecureStore.setItemAsync('authUser', JSON.stringify(updatedUser)).catch(console.error);
      }
      return { user: updatedUser };
    }),

  setAccessToken: async (token) => {
    await SecureStore.setItemAsync('accessToken', token);
    set({ accessToken: token });
  },

  clearError: () => set({ error: null }),

  refreshAuth: async () => {
    const storedAccessToken = await SecureStore.getItemAsync('accessToken');
    if (!storedAccessToken) return;

    try {
      const result = await authApi.getMe();
      if (result.user && result.business) {
        await Promise.all([
          SecureStore.setItemAsync('authUser', JSON.stringify(result.user)),
          SecureStore.setItemAsync('authBusiness', JSON.stringify(result.business)),
        ]);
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

  _setAuth: (user, business, accessToken) => {
    SecureStore.setItemAsync('accessToken', accessToken).catch(console.error);
    SecureStore.setItemAsync('authUser', JSON.stringify(user)).catch(console.error);
    if (business) {
      SecureStore.setItemAsync('authBusiness', JSON.stringify(business)).catch(console.error);
    }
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
}));
