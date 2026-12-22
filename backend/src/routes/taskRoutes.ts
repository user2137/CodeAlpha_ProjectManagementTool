import { Router, type NextFunction, type Request, type Response } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { z } from 'zod';
import { adminDb } from '../config/firebaseAdmin';
import { requireAuth } from '../middleware/authMiddleware';
import { AppError } from '../middleware/errorHandler';
import { validateBody } from '../middleware/validateRequest';
import { logActivity, toIsoString } from '../utils/firestoreUtils';

const router = Router();

const taskStatusEnum = z.enum(['To Do', 'In Progress', 'Completed']);
const priorityEnum = z.enum(['Low', 'Medium', 'High']);

const subtaskSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  completed: z.boolean(),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title must be at least 2 characters.').max(200),
  description: z.string().trim().max(3000).optional().default(''),
  projectId: z.string().trim().min(1, 'Project ID is required.'),
  assignedTo: z.string().trim().optional().default(''),
  status: taskStatusEnum.optional().default('To Do'),
  priority: priorityEnum.optional().default('Medium'),
  dueDate: z.string().trim().min(10, 'Due date is required.').max(20),
  tags: z.array(z.string().trim().min(1).max(40)).optional().default([]),
  estimatedHours: z.number().positive().max(1000).optional(),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title must be at least 2 characters.').max(200).optional(),
  description: z.string().trim().max(3000).optional(),
  assignedTo: z.string().trim().optional(),
  status: taskStatusEnum.optional(),
  priority: priorityEnum.optional(),
  dueDate: z.string().trim().min(10).max(20).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).optional(),
  estimatedHours: z.number().positive().max(1000).nullable().optional(),
  subtasks: z.array(subtaskSchema).optional(),
});

function serializeTask(id: string, data: FirebaseFirestore.DocumentData) {
  return {
    id,
    title: data.title ?? '',
    description: data.description ?? '',
    projectId: data.projectId ?? '',
    ownerId: data.ownerId ?? '',
    assignedTo: data.assignedTo ?? '',
    status: data.status ?? 'To Do',
    priority: data.priority ?? 'Medium',
    dueDate: data.dueDate ?? '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    estimatedHours: typeof data.estimatedHours === 'number' ? data.estimatedHours : undefined,
    subtasks: Array.isArray(data.subtasks) ? data.subtasks : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

async function getAuthorizedProject(projectId: string, uid: string) {
  if (!adminDb) {
    throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
  }
  const projectSnap = await adminDb.collection('projects').doc(projectId).get();
  if (!projectSnap.exists) {
    throw new AppError(404, 'Parent project not found.', 'PROJECT_NOT_FOUND');
  }
  const projectData = projectSnap.data()!;
  const memberIds: string[] = Array.isArray(projectData.memberIds) ? projectData.memberIds : [];
  if (projectData.ownerId !== uid && !memberIds.includes(uid)) {
    throw new AppError(403, 'You are not authorized to access tasks in this project.', 'FORBIDDEN');
  }
  return {
    id: projectSnap.id,
    ownerId: projectData.ownerId as string,
    memberIds: Array.from(new Set([projectData.ownerId as string, ...memberIds])),
  };
}

// GET /api/tasks
router.get('/tasks', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!adminDb) {
      throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
    }
    const uid = req.user!.uid;
    const projectFilter = typeof req.query.projectId === 'string' ? req.query.projectId.trim() : '';

    const projectsSnap = await adminDb
      .collection('projects')
      .where('memberIds', 'array-contains', uid)
      .get();

    const authorizedProjectIds = projectsSnap.docs.map((d) => d.id);
    if (projectFilter && !authorizedProjectIds.includes(projectFilter)) {
      throw new AppError(403, 'You are not authorized to view tasks for this project.', 'FORBIDDEN');
    }

    const targetIds = projectFilter ? [projectFilter] : authorizedProjectIds;
    if (targetIds.length === 0) {
      res.status(200).json({ success: true, tasks: [] });
      return;
    }

    const tasks: ReturnType<typeof serializeTask>[] = [];
    for (let i = 0; i < targetIds.length; i += 30) {
      const chunk = targetIds.slice(i, i + 30);
      const snap = await adminDb.collection('tasks').where('projectId', 'in', chunk).get();
      for (const doc of snap.docs) {
        tasks.push(serializeTask(doc.id, doc.data()));
      }
    }

    tasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    res.status(200).json({ success: true, tasks });
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks
router.post(
  '/tasks',
  requireAuth,
  validateBody(createTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const body = req.body as z.infer<typeof createTaskSchema>;
      const project = await getAuthorizedProject(body.projectId, uid);

      if (body.assignedTo && !project.memberIds.includes(body.assignedTo)) {
        throw new AppError(
          400,
          'Assigned user must be an authorized member of the project.',
          'INVALID_ASSIGNEE',
        );
      }

      const ref = adminDb.collection('tasks').doc();
      await ref.set({
        id: ref.id,
        title: body.title,
        description: body.description,
        projectId: body.projectId,
        ownerId: uid,
        assignedTo: body.assignedTo,
        status: body.status,
        priority: body.priority,
        dueDate: body.dueDate,
        tags: body.tags,
        ...(body.estimatedHours !== undefined ? { estimatedHours: body.estimatedHours } : {}),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      await logActivity({
        userId: uid,
        projectId: body.projectId,
        taskId: ref.id,
        memberIds: project.memberIds,
        action: 'created task',
        description: body.title,
      });

      const created = await ref.get();
      res.status(201).json({
        success: true,
        task: serializeTask(created.id, created.data()!),
      });
    } catch (err) {
      next(err);
    }
  },
);

// PATCH /api/tasks/:id
router.patch(
  '/tasks/:id',
  requireAuth,
  validateBody(updateTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const taskId = String(req.params.id);
      const body = req.body as z.infer<typeof updateTaskSchema>;

      const ref = adminDb.collection('tasks').doc(taskId);
      const snap = await ref.get();
      if (!snap.exists) {
        throw new AppError(404, 'Task not found.', 'TASK_NOT_FOUND');
      }

      const existing = snap.data()!;
      const project = await getAuthorizedProject(existing.projectId as string, uid);

      if (body.assignedTo !== undefined && body.assignedTo !== '' && !project.memberIds.includes(body.assignedTo)) {
        throw new AppError(
          400,
          'Assigned user must be an authorized member of the project.',
          'INVALID_ASSIGNEE',
        );
      }

      const updates: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (body.title !== undefined) updates.title = body.title;
      if (body.description !== undefined) updates.description = body.description;
      if (body.assignedTo !== undefined) updates.assignedTo = body.assignedTo;
      if (body.status !== undefined) updates.status = body.status;
      if (body.priority !== undefined) updates.priority = body.priority;
      if (body.dueDate !== undefined) updates.dueDate = body.dueDate;
      if (body.tags !== undefined) updates.tags = body.tags;
      if (body.subtasks !== undefined) updates.subtasks = body.subtasks;
      if (body.estimatedHours !== undefined) {
        updates.estimatedHours =
          body.estimatedHours === null ? FieldValue.delete() : body.estimatedHours;
      }

      await ref.update(updates);

      const actionLabel =
        body.status !== undefined && body.status !== existing.status
          ? body.status === 'Completed'
            ? 'completed task'
            : `moved task to ${body.status}`
          : 'updated task';

      await logActivity({
        userId: uid,
        projectId: existing.projectId as string,
        taskId,
        memberIds: project.memberIds,
        action: actionLabel,
        description: (body.title ?? existing.title ?? 'Task') as string,
      });

      const updated = await ref.get();
      res.status(200).json({
        success: true,
        task: serializeTask(updated.id, updated.data()!),
      });
    } catch (err) {
      next(err);
    }
  },
);

// DELETE /api/tasks/:id
router.delete(
  '/tasks/:id',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!adminDb) {
        throw new AppError(503, 'Firestore Admin SDK is not available.', 'SERVICE_UNAVAILABLE');
      }
      const uid = req.user!.uid;
      const taskId = String(req.params.id);
      const ref = adminDb.collection('tasks').doc(taskId);
      const snap = await ref.get();

      if (!snap.exists) {
        throw new AppError(404, 'Task not found.', 'TASK_NOT_FOUND');
      }

      const existing = snap.data()!;
      const project = await getAuthorizedProject(existing.projectId as string, uid);

      await ref.delete();

      await logActivity({
        userId: uid,
        projectId: existing.projectId as string,
        taskId,
        memberIds: project.memberIds,
        action: 'deleted task',
        description: (existing.title ?? 'Task') as string,
      });

      res.status(200).json({
        success: true,
        deletedTaskId: taskId,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
