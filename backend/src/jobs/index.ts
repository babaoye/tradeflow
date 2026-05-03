import { setupPaymentReminderSchedule } from './workers/payment-reminders';
import { setupQuoteExpirySchedule } from './workers/quote-expiry';
import { setupGpsCleanupSchedule } from './workers/gps-cleanup';
import { reportDeliveryQueue } from './workers/report-delivery';
import { setupScheduledReportsSchedule } from './scheduledReports';

export * from './workers/recurring-jobs';
export * from './workers/payment-reminders';
export * from './workers/quote-expiry';
export * from './workers/gps-cleanup';
export * from './workers/report-delivery';

export async function initJobs() {
  console.log('[Jobs] Initializing background workers and schedules...');
  
  try {
    await setupPaymentReminderSchedule();
    await setupQuoteExpirySchedule();
    await setupGpsCleanupSchedule();
    await setupScheduledReportsSchedule();
    
    console.log('[Jobs] All background schedules initialized.');
  } catch (error) {
    console.error('[Jobs] Initialization failed:', error);
  }
}
