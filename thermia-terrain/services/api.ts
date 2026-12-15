import {
  localDay,
  type Operation,
  type Status,
  type Visit,
} from './model';

const base =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const endpoint = (id: string) => '/interventions/' + encodeURIComponent(id);

class ApiError extends Error {
  constructor(readonly status: number) { super("API " + status); }
}
type ApiIntervention = {
  id: string;
  technicienId: string;
  date: string;
  heure: string;
  statut:
    | 'A_FAIRE'
    | 'EN_ROUTE'
    | 'SUR_PLACE'
    | 'TERMINEE'
    | 'CLIENT_ABSENT';
  clientNom: string;
  adresse: string;
  codePostal: string;
  ville: string;
  equipement: string;
  motif: string;
  consignes: string;
  compteRendu: string;
  pieces: {
    designation?: string;
    name?: string;
    quantite?: number;
    quantity?: number;
  }[];
  photos: string[];
  signature: string | null;
  version?: number;
  lastOperation?: string;
};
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

const technicianIds: Record<string, string> = {
  marc: 'TECH-001',
  lina: 'TECH-002',
};

const statusMap: Record<ApiIntervention['statut'], Status> = {
  A_FAIRE: 'Planifiée',
  EN_ROUTE: 'En route',
  SUR_PLACE: 'Sur place',
  TERMINEE: 'Terminée',
  CLIENT_ABSENT: 'Client absent',
};

export async function getVisits(user: string): Promise<Visit[]> {
  const technicianId = technicianIds[user.toLowerCase()];

  if (!technicianId) {
    throw new Error('Technicien inconnu.');
  }

  const date = localDay();
  const path =
    '/interventions?technicienId=' +
    encodeURIComponent(technicianId) +
    '&date=' +
    encodeURIComponent(date);

  const interventions = await request<ApiIntervention[]>(path);

  return interventions.map((item) => ({
    id: item.id,
    technician: user,
    time: item.heure,
    address: `${item.adresse}, ${item.codePostal} ${item.ville}`,
    client: item.clientNom,
    job: `${item.equipement} · ${item.motif}`,
    access: item.consignes,
    status: statusMap[item.statut],
    report: item.compteRendu ?? '',
    parts: (item.pieces ?? []).map((piece) => ({
      name: piece.designation ?? piece.name ?? '',
      quantity: piece.quantite ?? piece.quantity ?? 1,
    })),
    photos: item.photos ?? [],
    signature: item.signature ?? '',
    version: item.version ?? 0,
    lastOperation: item.lastOperation,
  }));
}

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
