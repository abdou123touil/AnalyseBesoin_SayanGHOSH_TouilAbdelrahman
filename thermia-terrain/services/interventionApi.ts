export type ApiInterventionStatus =
  | 'A_FAIRE'
  | 'EN_ROUTE'
  | 'SUR_PLACE'
  | 'TERMINEE'
  | 'CLIENT_ABSENT';

export type ApiIntervention = {
  id: string;
  technicienId: string;
  date: string;
  heure: string;
  dureeEstimeeMin: number;
  statut: ApiInterventionStatus;
  clientNom: string;
  clientTelephone: string;
  adresse: string;
  codePostal: string;
  ville: string;
  equipement: string;
  motif: string;
  consignes: string;
};

export async function getInterventionsForDay(
  technicienId: string,
  date: string,
): Promise<ApiIntervention[]> {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!baseUrl) {
    throw new Error("La variable EXPO_PUBLIC_API_URL n'est pas définie.");
  }

  const query = new URLSearchParams({
    technicienId,
    date,
  });

  const response = await fetch(
    `${baseUrl.replace(/\/$/, '')}/interventions?${query.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`Erreur API : ${response.status}`);
  }

  return (await response.json()) as ApiIntervention[];
}