import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/authenticate';
import * as authService from './auth.service';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verify2faSchema,
  twoFaLoginSchema,
} from './auth.schema';

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);

    res.cookie('refreshToken', result.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);
    result.tokens.refreshToken = undefined as any;

    res.status(201).json({
      success: true,
      data: result,
      message: 'Account created successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);

    if (!result.requiresTwoFa && result.tokens?.refreshToken) {
      res.cookie('refreshToken', result.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);
      result.tokens.refreshToken = undefined as any;
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function logoutHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await authService.logout();
    res.clearCookie('refreshToken', { path: '/' });
    res.status(200).json({
      success: true,
      data: result,
      message: 'Logged out successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401).json({ success: false, message: 'Refresh token missing' });
      return;
    }
    const result = await authService.refreshToken(token);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = forgotPasswordSchema.parse(req.body);
    const result = await authService.forgotPassword(data);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = resetPasswordSchema.parse(req.body);
    const result = await authService.resetPassword(data);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function setup2faHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = await authService.setup2fa(userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function verify2faHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, token } = verify2faSchema.parse(req.body);
    const result = await authService.verify2fa(userId, token);

    res.status(200).json({
      success: true,
      data: result,
      message: '2FA enabled successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function twoFaLoginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { tempToken, token } = twoFaLoginSchema.parse(req.body);
    const result = await authService.verifyTwoFaLogin(tempToken, token);

    if (result.tokens?.refreshToken) {
      res.cookie('refreshToken', result.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);
      result.tokens.refreshToken = undefined as any;
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMeHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const result = await authService.getMe(userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
