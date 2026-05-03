import bcrypt from 'bcryptjs';
import { HttpError } from '../middleware/errorHandler';

// Mock prisma before importing auth service
jest.mock('../config/database', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findFirst: jest.fn(),
    },
    business: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    tradeConfig: { create: jest.fn() },
    $transaction: jest.fn((fn: any) => fn({
      business: { create: jest.fn().mockResolvedValue({ id: 'biz-1', name: 'Test Biz', email: 'test@test.com', subscriptionPlan: 'solo' }) },
      user: { create: jest.fn().mockResolvedValue({ id: 'user-1', email: 'test@test.com', businessId: 'biz-1', role: 'admin', firstName: 'Test', lastName: 'User', avatarUrl: null, isActive: true, twoFaEnabled: false, createdAt: new Date(), updatedAt: new Date() }) },
      tradeConfig: { create: jest.fn().mockResolvedValue({}) },
    })),
  },
}));

jest.mock('../config/env', () => ({
  env: {
    JWT_SECRET: 'test-secret',
    JWT_REFRESH_SECRET: 'test-refresh-secret',
    JWT_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    CORS_ORIGIN: 'http://localhost:5173',
    STRIPE_SECRET_KEY: '',
    NODE_ENV: 'test',
  },
}));

jest.mock('../services/email.service', () => ({ sendEmail: jest.fn().mockResolvedValue(undefined) }));

import * as authService from '../modules/auth/auth.service';
import { prisma } from '../config/database';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('Auth Service — Unit Tests', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('register', () => {
    it('throws 409 if email already exists', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(authService.register({
        email: 'test@test.com', password: 'Password1', firstName: 'A', lastName: 'B',
        businessName: 'Biz', tradeType: 'plumber',
      })).rejects.toThrow(HttpError);
    });

    it('returns tokens on successful registration', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await authService.register({
        email: 'new@test.com', password: 'Password1', firstName: 'A', lastName: 'B',
        businessName: 'Biz', tradeType: 'plumber',
      });
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
      expect(result.user.email).toBe('test@test.com');
    });
  });

  describe('login', () => {
    const mockUser = {
      id: 'user-1', email: 'test@test.com', businessId: 'biz-1', role: 'admin',
      firstName: 'Test', lastName: 'User', avatarUrl: null, isActive: true,
      twoFaEnabled: false, createdAt: new Date(), updatedAt: new Date(),
      passwordHash: bcrypt.hashSync('Password1', 10),
      business: { id: 'biz-1', name: 'Biz', subscriptionPlan: 'solo' },
    };

    it('throws 401 for unknown email', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(authService.login({ email: 'x@x.com', password: 'pass' })).rejects.toThrow(HttpError);
    });

    it('throws 401 for wrong password', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      await expect(authService.login({ email: 'test@test.com', password: 'WrongPass1' })).rejects.toThrow(HttpError);
    });

    it('returns tokens on valid credentials', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      const result = await authService.login({ email: 'test@test.com', password: 'Password1' });
      expect(result.requiresTwoFa).toBe(false);
      expect(result.tokens?.accessToken).toBeDefined();
    });

    it('returns tempToken when 2FA is enabled', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({ ...mockUser, twoFaEnabled: true });
      const result = await authService.login({ email: 'test@test.com', password: 'Password1' });
      expect(result.requiresTwoFa).toBe(true);
      expect(result.tempToken).toBeDefined();
    });
  });

  describe('refreshToken', () => {
    it('throws 401 for invalid token', async () => {
      await expect(authService.refreshToken('bad-token')).rejects.toThrow(HttpError);
    });
  });
});
