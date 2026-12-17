import * as FileSystem from 'expo-file-system/legacy';
import {
  localDay,
  type Operation,
  type Status,
  type Visit,
} from './model';

export const demoMode = process.env.EXPO_PUBLIC_API_MODE === 'demo';
const base = (process.env.EXPO_PUBLIC_API_URL ||
  (demoMode ? 'http://localhost:3000' : 'http://localhost:3001')).replace(/\/+$/, '');

const demoTechnicians = [
  { id: 'TECH-001', nom: 'Marc Dupont', identifiant: 'marc' },
  { id: 'TECH-002', nom: 'Lina Diallo', identifiant: 'lina' },
];

function demoTechnician(user: string) {
  return demoTechnicians.find(technician => technician.identifiant === user);
}
let accessToken: string | null = null;

export function setApiToken(token: string | null) {
  accessToken = token;
}
const endpoint = (id: string) =>
  '/interventions/' + encodeURIComponent(id);

class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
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
  authenticated = true,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const headers = new Headers(init?.headers);

  if (authenticated && accessToken && !demoMode) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  try {
    const response = await fetch(base + path, {
      ...init,
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      const details = await response.json().catch(() => null);
      throw new ApiError(
        response.status,
        details?.message ?? `Erreur API ${response.status}.`,
      );
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}
export type LoginResponse = {
  token: string;
  mustChangePassword: boolean;
  technician: {
    id: string;
    nom: string;
    identifiant: string;
  };
};

export async function loginTechnician(
  identifiant: string,
  motDePasse: string,
): Promise<LoginResponse> {
  if (demoMode) {
    const technician = demoTechnician(identifiant.trim().toLowerCase());
    if (!technician || motDePasse !== 'terrain') {
      throw new Error('Vérifie ton identifiant et ton mot de passe de démonstration.');
    }
    return { token: 'demo', mustChangePassword: false, technician };
  }

  const session = await request<LoginResponse>(
    '/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifiant, motDePasse }),
    },
    false,
  );

  setApiToken(session.token);
  return session;
}
export async function changeTechnicianPassword(
  motDePasseActuel: string,
  nouveauMotDePasse: string,
): Promise<LoginResponse> {
  const session = await request<LoginResponse>('/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ motDePasseActuel, nouveauMotDePasse }),
  });

  setApiToken(session.token);
  return session;
}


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
    clientPhone: item.clientTelephone ?? '',
    job: `${item.equipement} · ${item.motif}`,
    access: item.consignes,
    status: statusMap[item.statut],
    report: item.compteRendu ?? '',
    parts: (item.pieces ?? []).map(piece => ({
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

async function convertirPhotoEnDataUrl(uri: string): Promise<string> {
  if (
    uri.startsWith('data:image/') ||
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('/uploads/')
  ) {
    return uri;
  }

  const info = await FileSystem.getInfoAsync(uri);

  if (!info.exists) {
    throw new Error('Une photo locale est introuvable sur le téléphone.');
  }

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase();
  const mime =
    extension === 'png'
      ? 'image/png'
      : extension === 'webp'
        ? 'image/webp'
        : extension === 'heic'
          ? 'image/heic'
          : 'image/jpeg';

  return `data:${mime};base64,${base64}`;
}

export async function getVisits(user: string): Promise<Visit[]> {
  const technician = demoMode ? demoTechnician(user) : undefined;
  if (demoMode && !technician) throw new Error('Technicien de démonstration inconnu.');
  const path = technician
    ? '/interventions?technicienId=' + encodeURIComponent(technician.id)
    : '/interventions?date=' + encodeURIComponent(localDay());
  const interventions = await request<ApiIntervention[]>(path);
  return interventions.map(item => toVisit(item, user));
}

export async function upload(
  operation: Operation,
  user: string,
): Promise<Visit | null> {
  const remote = await request<ApiIntervention>(
    endpoint(operation.visitId),
  ).catch(error => {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }

    throw error;
  });

  if (!remote || (demoMode && remote.technicienId !== demoTechnician(user)?.id)) {
    return null;
  }

  if (remote.lastOperation === operation.id) {
    return toVisit(remote, user);
  }

  const remoteVersion = remote.version ?? 0;

  if (remoteVersion !== operation.version) {
    return null;
  }

  const changes = operation.patch;
  const patch: Record<string, unknown> = {};

  if (changes.status !== undefined) {
    patch.statut = apiStatusMap[changes.status];
  }

  if (changes.report !== undefined) {
    patch.compteRendu = changes.report;
  }

  if (changes.parts !== undefined) {
    patch.pieces = changes.parts.map(piece => ({
      designation: piece.name,
      quantite: piece.quantity,
    }));
  }

  if (changes.photos !== undefined) {
    patch.photos = await Promise.all(
      changes.photos.map(convertirPhotoEnDataUrl),
    );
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
