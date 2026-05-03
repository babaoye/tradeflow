import Bull from 'bull';
import { env } from '../../config/env';
import { prisma } from '../../config/database';
import { subDays } from 'date-fns';

export const gpsCleanupQueue = new Bull('bridge-gps-cleanup', env.REDIS_URL);

gpsCleanupQueue.process(async () => {
  const ninetyDaysAgo = subDays(new Date(), 90);
  console.log(`[GPSCleanup] Purging location history older than ${ninetyDaysAgo.toISOString()}`);
  
  try {
    // Assuming we have a GpsLocation model or similar
    const result = await prisma.userLocation.deleteMany({
      where: {
        timestamp: { lt: ninetyDaysAgo }
      }
    });
    console.log(`[GPSCleanup] Purged ${result.count} location records.`);
  } catch (error) {
    console.error('[GPSCleanup] Error:', error);
  }
});

export async function setupGpsCleanupSchedule() {
  await gpsCleanupQueue.add({}, {
    repeat: { cron: '0 3 * * 0' }, // Run at 3 AM every Sunday
    jobId: 'weekly-gps-cleanup'
  });
}
