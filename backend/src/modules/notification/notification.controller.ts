import { Request, Response, NextFunction } from 'express';
import * as notificationService from './notification.service';

export async function getNotificationsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.userId;
    const notifications = await notificationService.getNotifications(userId);
    res.json({ success: true, data: notifications });
  } catch (error) {
    next(error);
  }
}

export async function savePushTokenHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.userId;
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token is required' });
    await notificationService.savePushToken(userId, token);
    res.json({ success: true, message: 'Push token saved' });
  } catch (error) {
    next(error);
  }
}

export async function getNotificationSettingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.userId;
    const settings = await notificationService.getNotificationSettings(userId);
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}

export async function updateNotificationSettingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = (req as any).user.userId;
    const settings = await notificationService.updateNotificationSettings(userId, req.body);
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}
