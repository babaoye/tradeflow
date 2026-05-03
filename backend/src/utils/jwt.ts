import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export function signAccessToken(payload: object): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN } as jwt.SignOptions);
}

export function signRefreshToken(payload: object): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_EXPIRES_IN } as jwt.SignOptions);
}

export function signTempToken(payload: object): string {
  // Short-lived token for 2FA intermediate step (5 minutes)
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '5m' } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): Record<string, unknown> {
  return jwt.verify(token, env.JWT_SECRET) as Record<string, unknown>;
}

export function verifyRefreshToken(token: string): Record<string, unknown> {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as Record<string, unknown>;
}

export function verifyTempToken(token: string): Record<string, unknown> {
  return jwt.verify(token, env.JWT_SECRET) as Record<string, unknown>;
}
