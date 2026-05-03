import { Request, Response, NextFunction } from 'express';
import * as aiService from './ai.service';
import { prisma } from '../../config/database';

export async function classifyIntakeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: 'Text is required' });
    const result = await aiService.classifyJobIntake(text);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function summarizeNotesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { notes } = req.body;
    if (!notes) return res.status(400).json({ success: false, message: 'Notes are required' });
    const result = await aiService.summarizeJobNotes(notes);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function schedulingSuggestionsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { jobTitle, jobDescription, estimatedHours, preferredDate } = req.body;

    const technicians = await prisma.user.findMany({
      where: { businessId, role: 'technician', isActive: true },
      select: { id: true, firstName: true, lastName: true },
    });

    const now = new Date();
    const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const existingJobs = await prisma.job.findMany({
      where: { businessId, scheduledStart: { gte: now, lte: weekAhead }, assignedTo: { not: null } },
      select: { assignedTo: true, scheduledStart: true, scheduledEnd: true },
    });

    const result = await aiService.getSchedulingSuggestions({
      jobTitle: jobTitle ?? 'New Job',
      jobDescription: jobDescription ?? '',
      estimatedHours: estimatedHours ?? 1,
      availableTechnicians: technicians.map((t) => ({ id: t.id, name: `${t.firstName ?? ''} ${t.lastName ?? ''}`.trim() })),
      existingSchedule: existingJobs.map((j) => ({
        technicianId: j.assignedTo!,
        start: j.scheduledStart?.toISOString() ?? '',
        end: j.scheduledEnd?.toISOString() ?? '',
      })),
      preferredDate,
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
