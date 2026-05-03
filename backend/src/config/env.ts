import dotenv from 'dotenv';

dotenv.config();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, defaultValue = ''): string {
  return process.env[key] ?? defaultValue;
}

export const env = {
  NODE_ENV: optionalEnv('NODE_ENV', 'development'),
  PORT: parseInt(optionalEnv('PORT', '3000'), 10),

  // Database
  DATABASE_URL: optionalEnv('DATABASE_URL'),

  // JWT
  JWT_SECRET: optionalEnv('JWT_SECRET', 'change-me-in-production'),
  JWT_REFRESH_SECRET: optionalEnv('JWT_REFRESH_SECRET', 'change-me-refresh-in-production'),
  JWT_EXPIRES_IN: optionalEnv('JWT_EXPIRES_IN', '15m'),
  JWT_REFRESH_EXPIRES_IN: optionalEnv('JWT_REFRESH_EXPIRES_IN', '7d'),

  // Stripe
  STRIPE_SECRET_KEY: optionalEnv('STRIPE_SECRET_KEY'),
  STRIPE_WEBHOOK_SECRET: optionalEnv('STRIPE_WEBHOOK_SECRET'),
  STRIPE_PRICE_ID_SOLO: optionalEnv('STRIPE_PRICE_ID_SOLO'),
  STRIPE_PRICE_ID_SMALL_TEAM: optionalEnv('STRIPE_PRICE_ID_SMALL_TEAM'),
  STRIPE_PRICE_ID_GROWING_TEAM: optionalEnv('STRIPE_PRICE_ID_GROWING_TEAM'),

  // Email & Notifications
  SENDGRID_API_KEY: optionalEnv('SENDGRID_API_KEY'),
  RESEND_API_KEY: optionalEnv('RESEND_API_KEY'),
  SMTP_HOST: optionalEnv('SMTP_HOST', 'smtp.gmail.com'),
  SMTP_PORT: parseInt(optionalEnv('SMTP_PORT', '587'), 10),
  SMTP_USER: optionalEnv('SMTP_USER'),
  SMTP_PASS: optionalEnv('SMTP_PASS'),

  // Twilio
  TWILIO_ACCOUNT_SID: optionalEnv('TWILIO_ACCOUNT_SID'),
  TWILIO_AUTH_TOKEN: optionalEnv('TWILIO_AUTH_TOKEN'),
  TWILIO_PHONE_NUMBER: optionalEnv('TWILIO_PHONE_NUMBER'),

  // Google Maps
  GOOGLE_MAPS_API_KEY: optionalEnv('GOOGLE_MAPS_API_KEY'),

  // Redis
  REDIS_URL: optionalEnv('REDIS_URL', 'redis://localhost:6379'),

  // AWS S3
  AWS_ACCESS_KEY_ID: optionalEnv('AWS_ACCESS_KEY_ID'),
  AWS_SECRET_ACCESS_KEY: optionalEnv('AWS_SECRET_ACCESS_KEY'),
  AWS_S3_BUCKET: optionalEnv('AWS_S3_BUCKET'),
  AWS_REGION: optionalEnv('AWS_REGION', 'us-east-1'),

  // Client URL
  CLIENT_URL: optionalEnv('CLIENT_URL', 'http://localhost:5173'),

  // Groq AI
  GROQ_API_KEY: optionalEnv('GROQ_API_KEY'),

  // File uploads
  UPLOAD_DIR: optionalEnv('UPLOAD_DIR', 'uploads'),
  MAX_FILE_SIZE: parseInt(optionalEnv('MAX_FILE_SIZE', '52428800'), 10), // 50MB

  // CORS
  CORS_ORIGIN: optionalEnv('CORS_ORIGIN', 'http://localhost:5173'),

  // QuickBooks
  QB_CLIENT_ID: optionalEnv('QB_CLIENT_ID'),
  QB_CLIENT_SECRET: optionalEnv('QB_CLIENT_SECRET'),
  QB_REDIRECT_URI: optionalEnv('QB_REDIRECT_URI', 'http://localhost:3000/api/v1/integrations/quickbooks/callback'),
};

export function validateEnv(): void {
  if (env.NODE_ENV === 'production') {
    requireEnv('DATABASE_URL');
    requireEnv('JWT_SECRET');
    requireEnv('JWT_REFRESH_SECRET');
    requireEnv('STRIPE_SECRET_KEY');
    requireEnv('STRIPE_WEBHOOK_SECRET');
  }
}
