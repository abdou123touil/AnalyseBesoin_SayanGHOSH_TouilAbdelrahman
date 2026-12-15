import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { db } from './db';

type PieceSource = {
  designation?: string;
  name?: string;
  quantite?: number;
  quantity?: number;
};

type TechnicienSource = {
  id: string;
  nom: string;
  email: string;
};

type InterventionSource = {
  id: string;
  technicienId: string;
  date: string;
  heure: string;
  dureeEstimeeMin: number;
  statut: string;
  clientNom: string;
  clientTelephone?: string;
  adresse: string;
  codePostal: string;
  ville: string;
  equipement: string;
  motif: string;
  consignes?: string;
  compteRendu?: string;
  pieces?: PieceSource[];
  version?: number;
  lastOperation?: string;
  statusAt?: string;
  smsSimulatedAt?: string;
};

type SeedSource = {
  techniciens: TechnicienSource[];
  interventions: InterventionSource[];
};

function toMysqlDateTime(value?: string): Date | null {
  return value ? new Date(value) : null;
}

async function main() {
  const fichier = resolve(
    process.cwd(),
    '../thermia-terrain/server/db.json',
  );

  const contenu = await readFile(fichier, 'utf8');
  const source = JSON.parse(contenu) as SeedSource;

  for (const technicien of source.techniciens) {
    const identifiant = technicien.email.split('.')[0];

    await db.execute(
      `INSERT INTO techniciens (id, nom, identifiant)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         nom = VALUES(nom),
         identifiant = VALUES(identifiant)`,
      [technicien.id, technicien.nom, identifiant],
    );
  }

  for (const intervention of source.interventions) {
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const telephone = intervention.clientTelephone || null;

      const [clients] = await connection.execute<RowDataPacket[]>(
        `SELECT id
         FROM clients
         WHERE nom = ? AND telephone <=> ?
         LIMIT 1`,
        [intervention.clientNom, telephone],
      );

      let clientId: number;

      if (clients.length > 0) {
        clientId = Number(clients[0].id);
      } else {
        const [nouveauClient] =
          await connection.execute<ResultSetHeader>(
            `INSERT INTO clients (nom, telephone)
             VALUES (?, ?)`,
            [intervention.clientNom, telephone],
          );

        clientId = nouveauClient.insertId;
      }

      const consignes = intervention.consignes || null;

      const [adresses] = await connection.execute<RowDataPacket[]>(
        `SELECT id
         FROM adresses
         WHERE client_id = ?
           AND adresse = ?
           AND code_postal = ?
           AND ville = ?
           AND consignes_acces <=> ?
         LIMIT 1`,
        [
          clientId,
          intervention.adresse,
          intervention.codePostal,
          intervention.ville,
          consignes,
        ],
      );

      let adresseId: number;

      if (adresses.length > 0) {
        adresseId = Number(adresses[0].id);
      } else {
        const [nouvelleAdresse] =
          await connection.execute<ResultSetHeader>(
            `INSERT INTO adresses
              (client_id, adresse, code_postal, ville, consignes_acces)
             VALUES (?, ?, ?, ?, ?)`,
            [
              clientId,
              intervention.adresse,
              intervention.codePostal,
              intervention.ville,
              consignes,
            ],
          );

        adresseId = nouvelleAdresse.insertId;
      }

      await connection.execute(
        `INSERT INTO interventions (
          id,
          technicien_id,
          client_id,
          adresse_id,
          date_intervention,
          heure,
          duree_estimee_min,
          statut,
          equipement,
          motif,
          compte_rendu,
          version,
          last_operation,
          status_at,
          sms_simulated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          technicien_id = VALUES(technicien_id),
          client_id = VALUES(client_id),
          adresse_id = VALUES(adresse_id),
          date_intervention = VALUES(date_intervention),
          heure = VALUES(heure),
          duree_estimee_min = VALUES(duree_estimee_min),
          statut = VALUES(statut),
          equipement = VALUES(equipement),
          motif = VALUES(motif),
          compte_rendu = VALUES(compte_rendu),
          version = VALUES(version),
          last_operation = VALUES(last_operation),
          status_at = VALUES(status_at),
          sms_simulated_at = VALUES(sms_simulated_at)`,
        [
          intervention.id,
          intervention.technicienId,
          clientId,
          adresseId,
          intervention.date,
          intervention.heure,
          intervention.dureeEstimeeMin,
          intervention.statut,
          intervention.equipement,
          intervention.motif,
          intervention.compteRendu || '',
          intervention.version ?? 0,
          intervention.lastOperation ?? null,
          toMysqlDateTime(intervention.statusAt),
          toMysqlDateTime(intervention.smsSimulatedAt),
        ],
      );

      // Supprime les anciennes pièces pour que relancer l’import
      // ne crée pas de doublons.
      await connection.execute(
        'DELETE FROM pieces_intervention WHERE intervention_id = ?',
        [intervention.id],
      );

      for (const piece of intervention.pieces ?? []) {
        const designation = piece.designation ?? piece.name ?? 'Pièce';
        const quantite = piece.quantite ?? piece.quantity ?? 1;

        await connection.execute(
          `INSERT INTO pieces_intervention
            (intervention_id, designation, quantite)
           VALUES (?, ?, ?)`,
          [intervention.id, designation, quantite],
        );
      }

      await connection.commit();
      console.log(`Importée : ${intervention.id}`);
    } catch (error) {
      await connection.rollback();
      console.error(`Erreur sur ${intervention.id} :`, error);
      throw error;
    } finally {
      connection.release();
    }
  }

  console.log(
    `Import terminé : ${source.techniciens.length} techniciens et ` +
      `${source.interventions.length} interventions.`,
  );
}

main()
  .catch(error => {
    console.error('Échec de l’import :', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });