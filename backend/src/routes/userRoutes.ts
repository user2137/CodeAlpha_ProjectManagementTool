import { Router, type NextFunction, type Request, type Response } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { adminDb } from '../config/firebaseAdmin';
import { requireAuth } from '../middleware/authMiddleware';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validateRequest';
import { toIsoString } from '../utils/firestoreUtils';

const router = Router();

const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100).optional(),
    photoURL: z
      .string()
      .trim()
      .url('Photo URL must be a valid URL.')
      .or(z.literal(''))
      .optional(),
  })
  .refine((data) => data.fullName !== undefined || data.photoURL !== undefined, {
    message: 'Provide at least one field to update (fullName or photoURL).',
  });

// Protected: GET /api/users (list registered users for team & task assignment)
router.get('/users', requireAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    if (!adminDb) {
      throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
    }

    const snap = await adminDb.collection('users').get();
    const users = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        uid: data.uid ?? doc.id,
        fullName: typeof data.fullName === 'string' ? data.fullName : 'TaskFlow User',
        email: typeof data.email === 'string' ? data.email : '',
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });

    res.status(200).json({ success: true, users });
  } catch (err) {
    next(err);
  }
});

// Protected: GET /api/users/me
router.get('/users/me', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authUser = req.user!;
    let profile: Record<string, unknown> | null = null;

    if (adminDb) {
      const snap = await adminDb.collection('users').doc(authUser.uid).get();
      if (snap.exists) {
        profile = snap.data() ?? null;
      }
    }

    res.status(200).json({
      success: true,
      user: {
        uid: authUser.uid,
        email: authUser.email,
        emailVerified: authUser.emailVerified,
        fullName:
          (typeof profile?.fullName === 'string' ? profile.fullName : null) ??
          authUser.name ??
          '',
        photoURL:
          (typeof profile?.photoURL === 'string' ? profile.photoURL : null) ??
          authUser.picture ??
          '',
        createdAt: profile?.createdAt ? toIsoString(profile.createdAt) : null,
        updatedAt: profile?.updatedAt ? toIsoString(profile.updatedAt) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Protected: PATCH /api/users/me
router.patch(
  '/users/me',
  requireAuth,
  validateBody(updateMeSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }

      const authUser = req.user!;
      const body = req.body as z.infer<typeof updateMeSchema>;
      const userRef = adminDb.collection('users').doc(authUser.uid);

      const updatePayload: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (body.fullName !== undefined) updatePayload.fullName = body.fullName;
      if (body.photoURL !== undefined) updatePayload.photoURL = body.photoURL;

      await userRef.set(
        {
          uid: authUser.uid,
          email: authUser.email ?? '',
          ...updatePayload,
        },
        { merge: true },
      );

      const updated = await userRef.get();

      res.status(200).json({
        success: true,
        user: updated.data() ?? null,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
