import type { Operation, Visit } from './model';

const base = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';
const endpoint = (id: string) => '/interventions/' + encodeURIComponent(id);

class ApiError extends Error {
  constructor(readonly status: number) { super("API " + status); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(base + path, { ...init, signal: controller.signal });
    if (!response.ok) throw new ApiError(response.status);
    return await response.json() as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const getVisits = (user: string) => request<Visit[]>('/interventions?technician=' + encodeURIComponent(user));

export async function upload(operation: Operation, user: string) {
  const visit = await request<Visit>(endpoint(operation.visitId)).catch(error => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
  if (!visit || visit.technician !== user) return null;
  if (visit.lastOperation === operation.id) return visit;
  if (visit.version !== operation.version) return null;
  return request<Visit>(endpoint(operation.visitId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...operation.patch, version: visit.version + 1, lastOperation: operation.id }),
  });
}
