import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimiter';
import { authenticate } from '../../middleware/authenticate';
import {
  registerHandler,
  loginHandler,
  logoutHandler,
  refreshTokenHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
  setup2faHandler,
  verify2faHandler,
  twoFaLoginHandler,
  getMeHandler,
} from './auth.controller';

export const authRouter = Router();

// Apply auth rate limiter to all auth routes
authRouter.use(authLimiter);

// Public routes
authRouter.post('/register', registerHandler);
authRouter.post('/login', loginHandler);
authRouter.post('/logout', logoutHandler);
authRouter.post('/refresh-token', refreshTokenHandler);
authRouter.post('/forgot-password', forgotPasswordHandler);
authRouter.post('/reset-password', resetPasswordHandler);

// 2FA routes — verify-2fa is used during login flow (no auth required yet)
authRouter.post('/verify-2fa', twoFaLoginHandler);

// Protected routes — require authentication
authRouter.post('/setup-2fa', authenticate, setup2faHandler);
authRouter.post('/confirm-2fa', authenticate, verify2faHandler);
authRouter.get('/me', authenticate, getMeHandler);
