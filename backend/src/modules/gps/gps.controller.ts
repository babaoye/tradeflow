import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/authenticate';
import { saveLocation, getLiveTechnicianLocations, getGpsHistory, optimizeRoute, calculateEtaAndNotify } from './gps.service';
import { postLocationSchema, gpsHistoryQuerySchema, optimizeRouteSchema, notifyEtaSchema } from './gps.schema';

// ─── GPS Handlers ─────────────────────────────────────────────────────────────

export async function postLocationHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.id;
    const businessId = req.user!.businessId;

    const input = postLocationSchema.parse(req.body);

    const location = await saveLocation(userId, businessId, input);

    res.status(201).json({
      success: true,
      data: location,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTechniciansHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const businessId = req.user!.businessId;

    const technicians = await getLiveTechnicianLocations(businessId);

    res.status(200).json({
      success: true,
      data: technicians,
    });
  } catch (error) {
    next(error);
  }
}

export async function getGpsHistoryHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const businessId = req.user!.businessId;
    const { userId } = req.params;

    const query = gpsHistoryQuerySchema.parse(req.query);

    const result = await getGpsHistory(businessId, userId, query);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function optimizeRouteHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const input = optimizeRouteSchema.parse(req.body);

    const result = await optimizeRoute(input);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function notifyEtaHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const businessId = req.user!.businessId;
    const input = notifyEtaSchema.parse(req.body);

    const result = await calculateEtaAndNotify(businessId, input);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
