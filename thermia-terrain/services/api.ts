import {
  localDay,
  type Operation,
  type Status,
  type Visit,
} from './model';

const base =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

const endpoint = (id: string) =>
  '/interventions/' + encodeURIComponent(id);

class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API ${status}`);
  }
}

type ApiStatus =
  | 'A_FAIRE'
  | 'EN_ROUTE'
  | 'SUR_PLACE'
  | 'TERMINEE'
  | 'CLIENT_ABSENT';

type ApiIntervention = {
  id: string;
  technicienId: string;
  date: string;
  heure: string;
  dureeEstimeeMin: number;
  statut: ApiStatus;
  clientNom: string;
  clientTelephone?: string;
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
  statusAt?: string;
  smsSimulatedAt?: string;
};

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(base + path, {
      ...init,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(response.status);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

const technicianIds: Record<string, string> = {
  marc: 'TECH-001',
  lina: 'TECH-002',
};

const statusMap: Record<ApiStatus, Status> = {
  A_FAIRE: 'Planifiée',
  EN_ROUTE: 'En route',
  SUR_PLACE: 'Sur place',
  TERMINEE: 'Terminée',
  CLIENT_ABSENT: 'Client absent',
};

const apiStatusMap: Record<Status, ApiStatus> = {
  Planifiée: 'A_FAIRE',
  'En route': 'EN_ROUTE',
  'Sur place': 'SUR_PLACE',
  Terminée: 'TERMINEE',
  'Client absent': 'CLIENT_ABSENT',
};

function toVisit(item: ApiIntervention, user: string): Visit {
  return {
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
    statusAt: item.statusAt,
    smsSimulatedAt: item.smsSimulatedAt,
  };
}

export async function getVisits(user: string): Promise<Visit[]> {
  const technicianId = technicianIds[user.toLowerCase()];

  if (!technicianId) {
    throw new Error('Technicien inconnu.');
  }

  const path =
    '/interventions?technicienId=' +
    encodeURIComponent(technicianId) +
    '&date=' +
    encodeURIComponent(localDay());

  const interventions = await request<ApiIntervention[]>(path);
  return interventions.map((item) => toVisit(item, user));
}

export async function upload(
  operation: Operation,
  user: string,
): Promise<Visit | null> {
  const technicianId = technicianIds[user.toLowerCase()];

  if (!technicianId) {
    throw new Error('Technicien inconnu.');
  }

  const remote = await request<ApiIntervention>(
    endpoint(operation.visitId),
  ).catch((error) => {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  });

  if (!remote || remote.technicienId !== technicianId) {
    return null;
  }

  if (remote.lastOperation === operation.id) {
    return toVisit(remote, user);
  }

  const remoteVersion = remote.version ?? 0;

  if (remoteVersion !== operation.version) {
    return null;
  }

  const patch: Partial<ApiIntervention> = {};
  const changes = operation.patch;

  if (changes.status !== undefined) {
    patch.statut = apiStatusMap[changes.status];
  }

  if (changes.report !== undefined) {
    patch.compteRendu = changes.report;
  }

  if (changes.parts !== undefined) {
    patch.pieces = changes.parts.map((piece) => ({
      designation: piece.name,
      quantite: piece.quantity,
    }));
  }

  if (changes.photos !== undefined) {
    patch.photos = changes.photos;
  }

  if (changes.signature !== undefined) {
    patch.signature = changes.signature || null;
  }

  if (changes.statusAt !== undefined) {
    patch.statusAt = changes.statusAt;
  }

  if (changes.smsSimulatedAt !== undefined) {
    patch.smsSimulatedAt = changes.smsSimulatedAt;
  }

  const updated = await request<ApiIntervention>(
    endpoint(operation.visitId),
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...patch,
        version: remoteVersion + 1,
        lastOperation: operation.id,
      }),
    },
  );

  return toVisit(updated, user);
}