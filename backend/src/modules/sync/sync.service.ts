import { prisma } from '../../config/database';

export async function pullChanges(businessId: string, lastPulledAt: number) {
  const lastPulledDate = new Date(lastPulledAt);
  
  const [customers, jobs, quotes, invoices] = await Promise.all([
    prisma.customer.findMany({ where: { businessId, updatedAt: { gt: lastPulledDate } } }),
    prisma.job.findMany({ where: { businessId, updatedAt: { gt: lastPulledDate } } }),
    prisma.quote.findMany({ where: { businessId, updatedAt: { gt: lastPulledDate } } }),
    prisma.invoice.findMany({ where: { businessId, updatedAt: { gt: lastPulledDate } } }),
  ]);

  return {
    changes: {
      customers: { created: customers, updated: [], deleted: [] }, // Simplified for now
      jobs: { created: jobs, updated: [], deleted: [] },
      quotes: { created: quotes, updated: [], deleted: [] },
      invoices: { created: invoices, updated: [], deleted: [] },
    },
    timestamp: Date.now(),
  };
}

export async function pushChanges(businessId: string, changes: any) {
  for (const table in changes) {
    const { created, updated, deleted } = changes[table];

    // Handle Created
    for (const record of created) {
      const { id, ...data } = record;
      // Note: WatermelonDB uses random UUIDs for local IDs. 
      // We can use these as primary keys in Postgres if we use UUIDs.
      // We'll need to handle potential conflicts or ID mapping.
      try {
        await (prisma as any)[table.slice(0, -1)].upsert({
          where: { id: record.id },
          update: { ...data, businessId, updatedAt: new Date() },
          create: { ...data, id: record.id, businessId, updatedAt: new Date() }
        });
      } catch (e) {
        console.error(`[Sync] Push failed for ${table} record ${record.id}:`, e);
      }
    }

    // Handle Updated
    for (const record of updated) {
      const { id, ...data } = record;
      try {
        await (prisma as any)[table.slice(0, -1)].update({
          where: { id },
          data: { ...data, businessId, updatedAt: new Date() }
        });
      } catch (e) {
        console.error(`[Sync] Update failed for ${table} record ${id}:`, e);
      }
    }

    // Handle Deleted (Soft delete or hard delete based on business needs)
    for (const id of deleted) {
      try {
        await (prisma as any)[table.slice(0, -1)].delete({ where: { id } });
      } catch (e) {
        console.warn(`[Sync] Delete failed for ${table} record ${id}:`, e);
      }
    }
  }
}
