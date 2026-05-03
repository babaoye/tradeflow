import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { setupSwagger } from './config/swagger';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { authRouter } from './modules/auth/auth.router';
import { businessRouter } from './modules/business/business.router';
import { customerRouter } from './modules/customer/customer.router';
import { jobRouter } from './modules/job/job.router';
import { attachmentRouter } from './modules/attachment/attachment.router';
import { quoteRouter } from './modules/quote/quote.router';
import { invoiceRouter } from './modules/invoice/invoice.router';
import { scheduleRouter } from './modules/schedule/schedule.router';
import { gpsRouter } from './modules/gps/gps.router';
import { reportsRouter } from './modules/reports/reports.router';
import { syncRouter } from './modules/sync/sync.router';
import { aiRouter } from './modules/ai/ai.router';
import { billingRouter } from './modules/billing/billing.router';
import { integrationRouter } from './modules/integration/integration.router';
import { messageRouter } from './modules/message/message.router';
import { notificationRouter } from './modules/notification/notification.router';
import { portalRouter } from './modules/portal/portal.router';
import { teamRouter } from './modules/team/team.router';
import { bookingRouter } from './modules/booking/booking.router';
import adminRouter from './modules/admin/admin.router';
import { locationRouter } from './modules/location/location.router';

const app: Application = express();

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser (for httpOnly refresh token cookie support)
app.use(cookieParser());

// Swagger docs
setupSwagger(app);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes — modules will be registered here as they are built
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/business', businessRouter);
app.use('/api/v1/customers', customerRouter);
app.use('/api/v1/jobs', jobRouter);
app.use('/api/v1/attachments', attachmentRouter);
app.use('/api/v1/quotes', quoteRouter);
app.use('/api/v1/invoices', invoiceRouter);
app.use('/api/v1/schedule', scheduleRouter);
app.use('/api/v1/gps', gpsRouter);
app.use('/api/v1/reports', reportsRouter);
app.use('/api/v1/sync', syncRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/billing', billingRouter);
app.use('/api/v1/integrations', integrationRouter);
app.use('/api/v1/messages', messageRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/portal', portalRouter);
app.use('/api/v1/team', teamRouter);
app.use('/api/v1/booking', bookingRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/locations', locationRouter);
// app.use('/api/v1/webhooks', webhooksRouter);

// 404 handler — must come after all routes
app.use(notFound);

// Global error handler — must be last
app.use(errorHandler);

export default app;
