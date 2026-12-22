import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { env } from './env';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

function hasValidServiceAccountEnv(): boolean {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = env.FIREBASE_PRIVATE_KEY?.trim();

  if (!projectId || !clientEmail || !privateKey) return false;
  if (projectId === 'your_project_id' || privateKey.includes('YOUR_PRIVATE_KEY_HERE')) {
    return false;
  }
  return true;
}

if (hasValidServiceAccountEnv()) {
  const normalizedPrivateKey = env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n');

  adminApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          credential: cert({
            projectId: env.FIREBASE_PROJECT_ID!.trim(),
            clientEmail: env.FIREBASE_CLIENT_EMAIL!.trim(),
            privateKey: normalizedPrivateKey,
          }),
        });

  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
} else {
  console.warn(
    '[TaskFlow Backend] Firebase Admin SDK is not configured. Protected routes will return 503 until backend/.env has valid Firebase service account credentials.',
  );
}

export const isFirebaseAdminConfigured = adminApp !== null && adminAuth !== null && adminDb !== null;
export { adminApp, adminAuth, adminDb };
