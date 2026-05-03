import { Request, Response, NextFunction } from 'express';
import * as teamService from './team.service';

export async function getTeamHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const team = await teamService.getTeam(businessId);
    res.json({ success: true, data: team });
  } catch (error) {
    next(error);
  }
}

export async function inviteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { firstName, lastName } = (req as any).user;
    const inviterName = `${firstName ?? ''} ${lastName ?? ''}`.trim() || 'Your team admin';
    const { email, role } = req.body;
    const user = await teamService.inviteUser(businessId, email, role, inviterName);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

export async function updateRoleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { userId } = req.params;
    const { role } = req.body;
    const updated = await teamService.updateMemberRole(businessId, userId, role);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function getAvailabilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { userId } = req.params;
    const data = await teamService.getAvailability(businessId, userId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateAvailabilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { userId } = req.params;
    const { workingHours } = req.body;
    const data = await teamService.updateAvailability(businessId, userId, workingHours);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getTechnicianPerformanceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = (req as any).user.businessId;
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    const data = await teamService.getTechnicianPerformance(businessId, startDate, endDate);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
