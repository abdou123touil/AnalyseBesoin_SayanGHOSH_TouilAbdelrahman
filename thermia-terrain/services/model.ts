export type Status = 'Planifiée' | 'En route' | 'Sur place' | 'Terminée' | 'Client absent';
export type Visit = {
  id: string;
  technician: string;
  time: string;
  address: string;
  client: string;
  clientPhone?: string;
  job: string;
  access: string;
  status: Status;
  report: string;
  parts: { name: string; quantity: number }[];
  photos: string[];
  signature: string;
  version: number;
  lastOperation?: string;
  statusAt?: string;
  smsSimulatedAt?: string;
};

export type Operation = { id: string; visitId: string; version: number; patch: Partial<Visit> };
export type Snapshot = {
  user: string;
  day: string;
  visits: Visit[];
  queue: Operation[];
  token?: string;
  mustChangePassword?: boolean;
};export const localDay = () => new Intl.DateTimeFormat('fr-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const editable = (visit: Visit) => visit.status === 'Sur place';
export const terminal = (visit: Visit) => ['Terminée', 'Client absent'].includes(visit.status);
