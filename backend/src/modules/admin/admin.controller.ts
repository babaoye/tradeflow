import { Request, Response } from 'express';
import { adminService } from './admin.service';

export async function getBusinessesHandler(req: Request, res: Response) {
  try {
    const businesses = await adminService.getAllBusinesses();
    res.json({ success: true, data: businesses });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch businesses' });
  }
}

export async function getPlatformStatsHandler(req: Request, res: Response) {
  try {
    const stats = await adminService.getPlatformStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch platform stats' });
  }
}

export async function getAuditLogsHandler(req: Request, res: Response) {
  try {
    const { businessId } = res.locals.user;
    const { search, entityType, page, limit } = req.query;
    
    const result = await adminService.getBusinessAuditLogs(businessId, {
      search: search as string,
      entityType: entityType as string,
      page: page ? parseInt(page as string, 10) : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
    });
    
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
  }
}

export const adminController = { getBusinessesHandler, getPlatformStatsHandler, getAuditLogsHandler };
