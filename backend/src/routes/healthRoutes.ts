import { Router, type Request, type Response } from 'express';
import { isFirebaseAdminConfigured } from '../config/firebaseAdmin';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'taskflow-api',
    timestamp: new Date().toISOString(),
    firebaseAdminConfigured: isFirebaseAdminConfigured,
  });
});

export default router;
