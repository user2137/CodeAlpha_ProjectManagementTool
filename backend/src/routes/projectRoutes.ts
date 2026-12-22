import { Router, type NextFunction, type Request, type Response } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { adminDb } from '../config/firebaseAdmin';
import { requireAuth } from '../middleware/authMiddleware';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validateRequest';
import { logActivity, toIsoString } from '../utils/firestoreUtils';

const router = Router();

const projectStatusEnum = z.enum(['Planning', 'Active', 'On Hold', 'Completed']);
const priorityEnum = z.enum(['Low', 'Medium', 'High']);

const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters.').max(120),
  description: z.string().trim().max(2000).optional().default(''),
  status: projectStatusEnum.optional().default('Active'),
  priority: priorityEnum.optional().default('Medium'),
  color: z.string().trim().min(4).max(20).optional().default('#6366f1'),
  startDate: z.string().trim().min(10).max(20).optional(),
  deadline: z.string().trim().min(10, 'Deadline is required.').max(20),
  memberIds: z.array(z.string().trim().min(1)).optional().default([]),
  tags: z.array(z.string().trim().min(1).max(40)).optional().default([]),
});

const updateProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters.').max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  status: projectStatusEnum.optional(),
  priority: priorityEnum.optional(),
  color: z.string().trim().min(4).max(20).optional(),
  startDate: z.string().trim().min(10).max(20).optional(),
  deadline: z.string().trim().min(10).max(20).optional(),
  memberIds: z.array(z.string().trim().min(1)).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).optional(),
});

async function validateRegisteredUsers(uids: string[]): Promise<string[]> {
  if (!adminDb) return [];
  const unique = Array.from(new Set(uids.filter(Boolean)));
  if (unique.length === 0) return [];

  const refs = unique.map((uid) => adminDb!.collection('users').doc(uid));
  const docs = await adminDb.getAll(...refs);
  const missing = docs.filter((d) => !d.exists).map((d) => d.id);
  if (missing.length > 0) {
    throw new AppError(
      400,
      `Unknown user ID(s) in memberIds: ${missing.join(', ')}`,
      'INVALID_MEMBER_IDS',
    );
  }
  return unique;
}

function serializeProject(id: string, data: FirebaseFirestore.DocumentData) {
  return {
    id,
    name: data.name ?? '',
    description: data.description ?? '',
    ownerId: data.ownerId ?? '',
    memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
    status: data.status ?? 'Active',
    priority: data.priority ?? 'Medium',
    color: data.color ?? '#6366f1',
    startDate: data.startDate ?? '',
    deadline: data.deadline ?? '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

// GET /api/projects
router.get('/projects', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!adminDb) {
      throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
    }
    const uid = req.user!.uid;
    const snap = await adminDb
      .collection('projects')
      .where('memberIds', 'array-contains', uid)
      .get();

    const projects = snap.docs
      .map((doc) => serializeProject(doc.id, doc.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.status(200).json({ success: true, projects });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id
router.get('/projects/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!adminDb) {
      throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
    }
    const uid = req.user!.uid;
    const projectId = String(req.params.id);
    const snap = await adminDb.collection('projects').doc(projectId).get();

    if (!snap.exists) {
      throw new AppError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
    }

    const data = snap.data()!;
    const memberIds: string[] = Array.isArray(data.memberIds) ? data.memberIds : [];
    if (data.ownerId !== uid && !memberIds.includes(uid)) {
      throw new AppError(403, 'You are not authorized to access this project.', 'FORBIDDEN');
    }

    res.status(200).json({ success: true, project: serializeProject(snap.id, data) });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects
router.post(
  '/projects',
  requireAuth,
  validateBody(createProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const body = req.body as z.infer<typeof createProjectSchema>;

      const validMembers = await validateRegisteredUsers(body.memberIds);
      const memberIds = Array.from(new Set([uid, ...validMembers]));
      const startDate = body.startDate ?? new Date().toISOString().slice(0, 10);

      const ref = adminDb.collection('projects').doc();
      await ref.set({
        id: ref.id,
        name: body.name,
        description: body.description || 'No description provided.',
        ownerId: uid,
        memberIds,
        status: body.status,
        priority: body.priority,
        color: body.color,
        startDate,
        deadline: body.deadline,
        tags: body.tags,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      await logActivity({
        userId: uid,
        projectId: ref.id,
        taskId: null,
        memberIds,
        action: 'created project',
        description: body.name,
      });

      const created = await ref.get();
      res.status(201).json({
        success: true,
        project: serializeProject(created.id, created.data()!),
      });
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /api/projects/:id
router.patch(
  '/projects/:id',
  requireAuth,
  validateBody(updateProjectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const projectId = String(req.params.id);
      const body = req.body as z.infer<typeof updateProjectSchema>;
      const ref = adminDb.collection('projects').doc(projectId);
      const snap = await ref.get();

      if (!snap.exists) {
        throw new AppError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
      }

      const existing = snap.data()!;
      const existingMembers: string[] = Array.isArray(existing.memberIds) ? existing.memberIds : [];

      if (existing.ownerId !== uid && !existingMembers.includes(uid)) {
        throw new AppError(403, 'You are not authorized to update this project.', 'FORBIDDEN');
      }

      const updates: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (body.name !== undefined) updates.name = body.name;
      if (body.description !== undefined) updates.description = body.description;
      if (body.status !== undefined) updates.status = body.status;
      if (body.priority !== undefined) updates.priority = body.priority;
      if (body.color !== undefined) updates.color = body.color;
      if (body.startDate !== undefined) updates.startDate = body.startDate;
      if (body.deadline !== undefined) updates.deadline = body.deadline;
      if (body.tags !== undefined) updates.tags = body.tags;

      let nextMemberIds = existingMembers;
      if (body.memberIds !== undefined) {
        if (existing.ownerId !== uid) {
          throw new AppError(
            403,
            'Only the project owner can add or remove project members.',
            'FORBIDDEN',
          );
        }
        const validMembers = await validateRegisteredUsers(body.memberIds);
        nextMemberIds = Array.from(new Set([existing.ownerId as string, ...validMembers]));
        updates.memberIds = nextMemberIds;
      }

      await ref.update(updates);

      await logActivity({
        userId: uid,
        projectId,
        taskId: null,
        memberIds: nextMemberIds,
        action: 'updated project',
        description: (body.name ?? existing.name ?? 'Project') as string,
      });

      const updated = await ref.get();
      res.status(200).json({
        success: true,
        project: serializeProject(updated.id, updated.data()!),
      });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /api/projects/:id (owner only; safely deletes associated tasks in batch)
router.delete(
  '/projects/:id',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const projectId = String(req.params.id);
      const ref = adminDb.collection('projects').doc(projectId);
      const snap = await ref.get();

      if (!snap.exists) {
        throw new AppError(404, 'Project not found.', 'PROJECT_NOT_FOUND');
      }

      const existing = snap.data()!;
      if (existing.ownerId !== uid) {
        throw new AppError(403, 'Only the project owner can delete this project.', 'FORBIDDEN');
      }

      const tasksSnap = await adminDb
        .collection('tasks')
        .where('projectId', '==', projectId)
        .get();

      // Batch delete associated tasks + the project (chunked under 500 writes per batch)
      const docsToDelete = [...tasksSnap.docs.map((d) => d.ref), ref];
      for (let i = 0; i < docsToDelete.length; i += 450) {
        const batch = adminDb.batch();
        for (const docRef of docsToDelete.slice(i, i + 450)) {
          batch.delete(docRef);
        }
        await batch.commit();
      }

      const memberIds: string[] = Array.isArray(existing.memberIds) ? existing.memberIds : [uid];
      await logActivity({
        userId: uid,
        projectId,
        taskId: null,
        memberIds,
        action: 'deleted project',
        description: `${existing.name ?? 'Project'} (${tasksSnap.size} tasks removed)`,
      });

      res.status(200).json({
        success: true,
        deletedProjectId: projectId,
        deletedTaskCount: tasksSnap.size,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
