import Bull from 'bull';
import { env } from '../../config/env';
import { prisma } from '../../config/database';

export const quoteExpiryQueue = new Bull('bridge-quote-expiry', env.REDIS_URL);

quoteExpiryQueue.process(async () => {
  console.log('[QuoteExpiry] Checking for expired quotes...');
  
  try {
    const expiredQuotes = await prisma.quote.findMany({
      where: {
        status: 'sent',
        expiryDate: { lt: new Date() }
      }
    });

    for (const quote of expiredQuotes) {
      await prisma.quote.update({
        where: { id: quote.id },
        data: { status: 'declined' } // Or 'expired' if we add that status
      });
      console.log(`[QuoteExpiry] Quote ${quote.id} marked as expired.`);
    }
  } catch (error) {
    console.error('[QuoteExpiry] Error:', error);
  }
});

export async function setupQuoteExpirySchedule() {
  await quoteExpiryQueue.add({}, {
    repeat: { cron: '0 0 * * *' }, // Run at midnight
    jobId: 'daily-quote-expiry'
  });
}
