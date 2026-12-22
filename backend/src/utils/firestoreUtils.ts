import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '../config/firebaseAdmin';

export function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function logActivity(params: {
  userId: string;
  projectId: string | null;
  taskId: string | null;
  memberIds: string[];
  action: string;
  description: string;
}): Promise<void> {
  if (!adminDb) return;
  const ref = adminDb.collection('activities').doc();
  await ref.set({
    id: ref.id,
    userId: params.userId,
    projectId: params.projectId,
    taskId: params.taskId,
    memberIds: Array.from(new Set([params.userId, ...params.memberIds])),
    action: params.action,
    description: params.description,
    createdAt: FieldValue.serverTimestamp(),
  });
}
