import { auth } from '../lib/firebase';

const rawApiBase = import.meta.env.VITE_API_BASE_URL?.trim();
const API_BASE_URL = (
  rawApiBase || (import.meta.env.DEV ? 'http://localhost:5000' : '')
).replace(/\/+$/, '');

if (!API_BASE_URL && !import.meta.env.DEV) {
  console.warn(
    '[TaskFlow] VITE_API_BASE_URL is not set for production. Set it to your Render backend URL in Vercel.',
  );
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new ApiError(401, 'You must be signed in to perform this action.', 'UNAUTHORIZED');
  }

  const token = await currentUser.getIdToken();
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | { success?: boolean; error?: { message?: string; code?: string } }
    | null;

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    const code = payload?.error?.code || 'API_ERROR';
    throw new ApiError(response.status, message, code);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
