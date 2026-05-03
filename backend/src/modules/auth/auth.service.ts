import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { createHash } from 'crypto';
import { prisma } from '../../config/database';
import { HttpError } from '../../middleware/errorHandler';
import { signAccessToken, signRefreshToken, signTempToken, verifyRefreshToken, verifyTempToken } from '../../utils/jwt';
import { env } from '../../config/env';
import { sendEmail } from '../../services/email.service';
import type {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from './auth.schema';

// ─── Trade Config Seed Data ───────────────────────────────────────────────────

const TRADE_CONFIGS: Record<string, {
  jobTypes: string[];
  serviceCategories: string[];
  checklistTemplates: string[];
  invoiceLineItems: Array<{ description: string; unit: string; defaultRate?: number }>;
}> = {
  plumber: {
    jobTypes: ['Leak Repair', 'Pipe Installation', 'Drain Cleaning', 'Emergency Call-out', 'Boiler Service', 'Hot Water System', 'Bathroom Renovation', 'Gas Fitting'],
    serviceCategories: ['Residential', 'Commercial', 'Emergency', 'Industrial'],
    checklistTemplates: ['Water pressure check', 'Pipe inspection', 'Valve check', 'Leak test', 'Drain flow test', 'Hot water temperature check'],
    invoiceLineItems: [{ description: 'Labour', unit: 'hour', defaultRate: 95 }, { description: 'Call-out fee', unit: 'flat', defaultRate: 80 }, { description: 'Materials', unit: 'flat' }],
  },
  electrician: {
    jobTypes: ['Wiring', 'Panel Upgrade', 'Fault Finding', 'Installation', 'Safety Inspection', 'Switchboard Upgrade', 'Solar Installation', 'EV Charger Installation'],
    serviceCategories: ['Residential', 'Commercial', 'Industrial', 'Emergency'],
    checklistTemplates: ['Safety test', 'Circuit check', 'Earthing verification', 'RCD test', 'Smoke alarm test', 'Switchboard inspection'],
    invoiceLineItems: [{ description: 'Labour', unit: 'hour', defaultRate: 110 }, { description: 'Call-out fee', unit: 'flat', defaultRate: 90 }, { description: 'Materials', unit: 'flat' }],
  },
  hvac: {
    jobTypes: ['AC Service', 'Heating Repair', 'Installation', 'Seasonal Tune-up', 'Emergency Repair', 'Duct Cleaning', 'Refrigerant Recharge'],
    serviceCategories: ['Residential', 'Commercial', 'Emergency', 'Industrial'],
    checklistTemplates: ['Filter check and replace', 'Refrigerant level check', 'Thermostat test', 'Airflow check', 'Coil cleaning', 'Drain pan inspection'],
    invoiceLineItems: [{ description: 'Labour', unit: 'hour', defaultRate: 105 }, { description: 'Call-out fee', unit: 'flat', defaultRate: 85 }, { description: 'Refrigerant', unit: 'unit', defaultRate: 45 }],
  },
  cleaner: {
    jobTypes: ['Regular Clean', 'Deep Clean', 'End of Tenancy', 'Airbnb Turnover', 'Commercial Clean', 'Move-in Clean', 'Post-construction Clean'],
    serviceCategories: ['Residential', 'Commercial', 'Airbnb', 'Industrial'],
    checklistTemplates: ['Kitchen cleaned and sanitised', 'Bathrooms cleaned and sanitised', 'Floors vacuumed', 'Floors mopped', 'Windows wiped', 'Surfaces dusted'],
    invoiceLineItems: [{ description: 'Cleaning service', unit: 'hour', defaultRate: 55 }, { description: 'Supplies', unit: 'flat', defaultRate: 20 }],
  },
  landscaper: {
    jobTypes: ['Lawn Mow', 'Hedge Trim', 'Garden Design', 'Seasonal Prep', 'Waste Removal', 'Tree Lopping', 'Irrigation Installation', 'Turf Laying'],
    serviceCategories: ['Weekly', 'Fortnightly', 'Monthly', 'One-off', 'Commercial'],
    checklistTemplates: ['Lawn mowed', 'Edges trimmed', 'Hedges trimmed', 'Waste removed', 'Equipment cleaned', 'Garden beds weeded'],
    invoiceLineItems: [{ description: 'Labour', unit: 'hour', defaultRate: 75 }, { description: 'Waste disposal', unit: 'flat', defaultRate: 40 }, { description: 'Materials', unit: 'flat' }],
  },
  handyman: {
    jobTypes: ['General Repair', 'Assembly', 'Installation', 'Maintenance', 'Emergency Fix', 'Painting', 'Tiling', 'Carpentry'],
    serviceCategories: ['Residential', 'Commercial', 'Emergency'],
    checklistTemplates: ['Tools used documented', 'Materials used documented', 'Safety check completed', 'Area cleaned up', 'Customer sign-off obtained'],
    invoiceLineItems: [{ description: 'Labour', unit: 'hour', defaultRate: 80 }, { description: 'Materials', unit: 'flat' }, { description: 'Call-out fee', unit: 'flat', defaultRate: 60 }],
  },
  custom: {
    jobTypes: [],
    serviceCategories: [],
    checklistTemplates: [],
    invoiceLineItems: [],
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function buildTokenPayload(user: { id: string; businessId: string; email: string; role: string }) {
  return {
    id: user.id,
    businessId: user.businessId,
    email: user.email,
    role: user.role,
  };
}

function sanitizeUser(user: {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  businessId: string;
  avatarUrl: string | null;
  isActive: boolean;
  twoFaEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    businessId: user.businessId,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    twoFaEnabled: user.twoFaEnabled,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// ─── Auth Service ─────────────────────────────────────────────────────────────

export async function register(data: RegisterInput) {
  // Check if email is already taken
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new HttpError('An account with this email already exists', 409);
  }

  // Hash password
  const passwordHash = await bcrypt.hash(data.password, 12);

  // Load trade config
  const tradeConfig = TRADE_CONFIGS[data.tradeType] ?? TRADE_CONFIGS.custom;

  // Create business + user + tradeConfig in a single transaction
  const result = await prisma.$transaction(async (tx) => {
    const business = await tx.business.create({
      data: {
        name: data.businessName,
        tradeType: data.tradeType as any,
        email: data.email,
      },
    });

    const user = await tx.user.create({
      data: {
        businessId: business.id,
        email: data.email,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        role: 'admin',
      },
    });

    const config = await tx.tradeConfig.create({
      data: {
        businessId: business.id,
        jobTypes: tradeConfig.jobTypes,
        serviceCategories: tradeConfig.serviceCategories,
        checklistTemplates: tradeConfig.checklistTemplates,
        invoiceLineItems: tradeConfig.invoiceLineItems,
      },
    });

    return { business, user, config };
  });

  // Create Stripe customer after transaction so we don't block registration on Stripe errors
  if (env.STRIPE_SECRET_KEY) {
    try {
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' });
      const stripeCustomer = await stripe.customers.create({
        email: data.email,
        name: data.businessName,
        metadata: { businessId: result.business.id },
      });
      await prisma.business.update({
        where: { id: result.business.id },
        data: { stripeCustomerId: stripeCustomer.id },
      });
    } catch (stripeErr) {
      console.error('[Auth] Failed to create Stripe customer on registration:', stripeErr);
    }
  }

  const payload = buildTokenPayload({
    id: result.user.id,
    businessId: result.business.id,
    email: result.user.email,
    role: result.user.role,
  });

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return {
    user: sanitizeUser(result.user),
    business: result.business,
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: 15 * 60, // 15 minutes in seconds
    },
  };
}

export async function login(data: LoginInput) {
  // Find user by email, include business
  const user = await prisma.user.findUnique({
    where: { email: data.email },
    include: { business: true },
  });

  if (!user) {
    throw new HttpError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new HttpError('Your account has been deactivated. Please contact support.', 403);
  }

  // Verify password
  const passwordValid = await bcrypt.compare(data.password, user.passwordHash);
  if (!passwordValid) {
    throw new HttpError('Invalid email or password', 401);
  }

  // If 2FA is enabled, return a temporary token instead of full access
  if (user.twoFaEnabled) {
    const tempToken = signTempToken({
      id: user.id,
      businessId: user.businessId,
      email: user.email,
      role: user.role,
      twoFaPending: true,
    });

    return {
      requiresTwoFa: true,
      tempToken,
      user: null,
      business: null,
      tokens: null,
    };
  }

  const payload = buildTokenPayload({
    id: user.id,
    businessId: user.businessId,
    email: user.email,
    role: user.role,
  });

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return {
    requiresTwoFa: false,
    tempToken: null,
    user: sanitizeUser(user),
    business: user.business,
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: 15 * 60,
    },
  };
}

export async function refreshToken(token: string) {
  let payload: Record<string, unknown>;

  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new HttpError('Invalid or expired refresh token', 401);
  }

  const userId = payload.id as string;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive) {
    throw new HttpError('User not found or inactive', 401);
  }

  const newPayload = buildTokenPayload({
    id: user.id,
    businessId: user.businessId,
    email: user.email,
    role: user.role,
  });

  const accessToken = signAccessToken(newPayload);

  return {
    accessToken,
    expiresIn: 15 * 60,
  };
}

export async function logout() {
  // Stateless JWT — client clears tokens
  return { success: true };
}

export async function forgotPassword(data: ForgotPasswordInput) {
  const user = await prisma.user.findUnique({ where: { email: data.email } });

  // Always return success to prevent email enumeration
  if (!user) {
    return { success: true, message: 'If that email exists, a reset link has been sent.' };
  }

  // Generate a secure reset token
  const resetToken = uuidv4();
  const hashedToken = hashToken(resetToken);
  const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: hashedToken,
      resetTokenExpiry: expiry,
    },
  });

  // Send reset email
  const resetUrl = `${env.CORS_ORIGIN}/reset-password?token=${resetToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Password Reset Request',
    html: `
      <div style="font-family: sans-serif; padding: 20px; color: #333;">
        <h2>Password Reset Request</h2>
        <p>You requested a password reset for your TradeFlow account. Click the button below to set a new password:</p>
        <a href="${resetUrl}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Reset Password</a>
        <p>If you did not request this, you can safely ignore this email.</p>
        <p>The link will expire in 1 hour.</p>
      </div>
    `,
  });

  console.log(`[Auth] Password reset email sent to ${user.email}`);

  return { success: true, message: 'If that email exists, a reset link has been sent.' };
}

export async function resetPassword(data: ResetPasswordInput) {
  const hashedToken = hashToken(data.token);

  const user = await prisma.user.findFirst({
    where: {
      resetToken: hashedToken,
      resetTokenExpiry: { gt: new Date() },
    },
  });

  if (!user) {
    throw new HttpError('Invalid or expired reset token', 400);
  }

  const passwordHash = await bcrypt.hash(data.newPassword, 12);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiry: null,
    },
  });

  return { success: true, message: 'Password has been reset successfully.' };
}

export async function setup2fa(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError('User not found', 404);
  }

  // Generate TOTP secret
  const secret = speakeasy.generateSecret({
    name: `TradeFlow (${user.email})`,
    issuer: 'TradeFlow',
    length: 20,
  });

  // Store the temp secret (not yet confirmed)
  await prisma.user.update({
    where: { id: userId },
    data: { twoFaSecretTemp: secret.base32 },
  });

  // Generate QR code data URL
  const otpauthUrl = secret.otpauth_url ?? '';
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

  return {
    secret: secret.base32,
    qrCode: qrCodeDataUrl,
    otpauthUrl,
  };
}

export async function verify2fa(userId: string, token: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new HttpError('User not found', 404);
  }

  const secret = user.twoFaSecretTemp ?? user.twoFaSecret;
  if (!secret) {
    throw new HttpError('2FA not set up. Please call setup-2fa first.', 400);
  }

  const isValid = speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1, // Allow 1 step tolerance
  });

  if (!isValid) {
    throw new HttpError('Invalid 2FA token', 401);
  }

  // Confirm 2FA — move temp secret to permanent, enable 2FA
  await prisma.user.update({
    where: { id: userId },
    data: {
      twoFaEnabled: true,
      twoFaSecret: secret,
      twoFaSecretTemp: null,
    },
  });

  const payload = buildTokenPayload({
    id: user.id,
    businessId: user.businessId,
    email: user.email,
    role: user.role,
  });

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return {
    user: sanitizeUser({ ...user, twoFaEnabled: true }),
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: 15 * 60,
    },
  };
}

export async function verifyTwoFaLogin(tempToken: string, totpToken: string) {
  let payload: Record<string, unknown>;

  try {
    payload = verifyTempToken(tempToken);
  } catch {
    throw new HttpError('Invalid or expired temporary token', 401);
  }

  if (!payload.twoFaPending) {
    throw new HttpError('Invalid token type', 401);
  }

  const userId = payload.id as string;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { business: true },
  });

  if (!user || !user.isActive) {
    throw new HttpError('User not found or inactive', 401);
  }

  if (!user.twoFaSecret) {
    throw new HttpError('2FA not configured', 400);
  }

  const isValid = speakeasy.totp.verify({
    secret: user.twoFaSecret,
    encoding: 'base32',
    token: totpToken,
    window: 1,
  });

  if (!isValid) {
    throw new HttpError('Invalid 2FA token', 401);
  }

  const tokenPayload = buildTokenPayload({
    id: user.id,
    businessId: user.businessId,
    email: user.email,
    role: user.role,
  });

  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);

  return {
    user: sanitizeUser(user),
    business: user.business,
    tokens: {
      accessToken,
      refreshToken,
      expiresIn: 15 * 60,
    },
  };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { business: true },
  });

  if (!user) {
    throw new HttpError('User not found', 404);
  }

  return {
    user: sanitizeUser(user),
    business: user.business,
  };
}
