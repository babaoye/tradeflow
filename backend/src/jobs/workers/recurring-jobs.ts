import Bull from 'bull';
import { env } from '../../config/env';
import { prisma } from '../../config/database';

export const recurringJobQueue = new Bull('bridge-recurring-jobs', env.REDIS_URL);

recurringJobQueue.process(async (job) => {
  const { templateJobId, businessId } = job.data;
  
  try {
    const template = await prisma.job.findUnique({
      where: { id: templateJobId },
    });

    if (!template || !template.recurrenceActive) return;

    await prisma.job.create({
      data: {
        businessId: template.businessId,
        customerId: template.customerId,
        title: template.title,
        description: template.description,
        jobType: template.jobType,
        status: 'unscheduled',
        address: template.address,
        city: template.city,
        state: template.state,
        postalCode: template.postalCode,
        checklist: template.checklist as any || [],
        totalCost: template.totalCost,
        estimatedMargin: template.estimatedMargin,
        createdBy: template.createdBy,
        isRecurring: false, 
        internalNotes: `Auto-generated from template ${templateJobId}`,
      }
    });
  } catch (error) {
    console.error(`[RecurringJob] Error:`, error);
    throw error;
  }
});

export async function scheduleRecurringJob(templateJobId: string, businessId: string, cron: string) {
  const repeatableJobs = await recurringJobQueue.getRepeatableJobs();
  const existingJob = repeatableJobs.find(j => j.id === templateJobId);
  if (existingJob) await recurringJobQueue.removeRepeatableByKey(existingJob.key);

  await recurringJobQueue.add(
    { templateJobId, businessId },
    { repeat: { cron }, jobId: templateJobId }
  );
}

export async function stopRecurringJob(templateJobId: string) {
  const repeatableJobs = await recurringJobQueue.getRepeatableJobs();
  const existingJob = repeatableJobs.find(j => j.id === templateJobId);
  if (existingJob) await recurringJobQueue.removeRepeatableByKey(existingJob.key);
}
