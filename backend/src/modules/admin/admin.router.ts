import { Router } from 'express';
import { adminController } from './admin.controller';
import { authenticate } from '../../middleware/authenticate';
import { requireRole } from '../../middleware/requireRole';

const router = Router();

// Platform admin routes - strictly protected (for now using 'admin' role as placeholder for platform owner)
router.get('/businesses', authenticate, requireRole('admin'), adminController.getBusinessesHandler);
router.get('/stats', authenticate, requireRole('admin'), adminController.getPlatformStatsHandler);

export default router;
