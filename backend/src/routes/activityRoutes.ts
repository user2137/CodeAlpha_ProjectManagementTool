import { Router, type NextFunction, type Request, type Response } from 'express';
import { adminDb } from '../config/firebaseAdmin';
import { requireAuth } from '../middleware/authMiddleware';
import { AppError } from '../middleware/errorHandler';
import { toIsoString } from '../utils/firestoreUtils';

const router = Router();

// GET /api/activities
router.get('/activities', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!adminDb) {
      throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
    }
    const uid = req.user!.uid;

    const snap = await adminDb
      .collection('activities')
      .where('memberIds', 'array-contains', uid)
      .get();

    const activities = snap.docs
      .map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          userId: data.userId ?? '',
          projectId: data.projectId ?? null,
          taskId: data.taskId ?? null,
          memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
          action: data.action ?? '',
          description: data.description ?? '',
          createdAt: toIsoString(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 25);

    res.status(200).json({ success: true, activities });
  } catch (err) {
    next(err);
  }
});

export default router;
