import { synchronize } from '@nozbe/watermelondb/sync';
import { database } from './index';
import { client } from '../api/client';

export async function syncOfflineData() {
  await synchronize({
    database,
    pullChanges: async ({ lastPulledAt }) => {
      const response = await client.get<any>(`/sync/pull?last_pulled_at=${lastPulledAt || 0}`);
      
      const { changes, timestamp } = response;
      return { changes, timestamp };
    },
    pushChanges: async ({ changes, lastPulledAt }) => {
      await client.post('/sync/push', { changes, lastPulledAt });
    },
    migrationsEnabledAtVersion: 1,
  });
}
