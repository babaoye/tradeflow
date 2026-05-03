import { Request, Response, NextFunction } from 'express';
import * as syncService from './sync.service';

export async function pullHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const lastPulledAt = Number(req.query.last_pulled_at) || 0;
    const businessId = (req as any).user.businessId;
    
    const result = await syncService.pullChanges(businessId, lastPulledAt);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function pushHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { changes } = req.body;
    const businessId = (req as any).user.businessId;
    
    await syncService.pushChanges(businessId, changes);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
