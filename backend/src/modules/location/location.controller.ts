import { Request, Response, NextFunction } from 'express';
import * as locationService from './location.service';

export async function getLocationsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const data = await locationService.getLocations(businessId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function getLocationByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const data = await locationService.getLocationById(businessId, req.params.locationId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function createLocationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const data = await locationService.createLocation(businessId, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) { next(error); }
}

export async function updateLocationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const data = await locationService.updateLocation(businessId, req.params.locationId, req.body);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function deleteLocationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    await locationService.deleteLocation(businessId, req.params.locationId);
    res.json({ success: true, message: 'Location deleted' });
  } catch (error) { next(error); }
}

export async function assignUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const { userId } = req.body;
    const data = await locationService.assignUserToLocation(businessId, req.params.locationId, userId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function removeUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const data = await locationService.removeUserFromLocation(businessId, req.params.userId);
    res.json({ success: true, data });
  } catch (error) { next(error); }
}

export async function getJobsByLocationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const businessId = res.locals.user.businessId;
    const { status, startDate, endDate } = req.query as Record<string, string>;
    const data = await locationService.getJobsByLocation(businessId, req.params.locationId, { status, startDate, endDate });
    res.json({ success: true, data });
  } catch (error) { next(error); }
}
