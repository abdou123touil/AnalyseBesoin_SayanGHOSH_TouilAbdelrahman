import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { db } from './db';
import { envoyerAccesTechnicien } from './email';
const router = Router();

const statutsAutorises = [
  'A_FAIRE',
  'EN_ROUTE',
  'SUR_PLACE',
  'TERMINEE',
  'CLIENT_ABSENT',
] as const;

const selectIntervention = `
  SELECT
    i.id,
    i.technicien_id AS technicienId,
    t.nom AS technicienNom,
    DATE_FORMAT(i.date_intervention, '%Y-%m-%d') AS date,
    TIME_FORMAT(i.heure, '%H:%i') AS heure,
    i.duree_estimee_min AS dureeEstimeeMin,
    i.statut,
    c.nom AS clientNom,
    c.telephone AS clientTelephone,
    a.adresse,
    a.code_postal AS codePostal,
    a.ville,
    i.equipement,
    i.motif,
    a.consignes_acces AS consignes,
    i.compte_rendu AS compteRendu,
    i.version,
    i.status_at AS statusAt,
    i.cree_le AS creeLe
  FROM interventions i
  INNER JOIN techniciens t ON t.id = i.technicien_id
  INNER JOIN clients c ON c.id = i.client_id
  INNER JOIN adresses a ON a.id = i.adresse_id
`;

function chaine(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function dateValide(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function heureValide(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function reponseErreurServeur(error: unknown): string {
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
}

/**
 * Liste les techniciens actifs et inactifs.
 */
router.get('/techniciens', async (_request, response) => {
  try {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT
         t.id,
         t.nom,
         t.identifiant,
         t.actif,
         t.email,
         t.cree_le AS creeLe,
         COUNT(i.id) AS nombreInterventions
       FROM techniciens t
       LEFT JOIN interventions i ON i.technicien_id = t.id
       GROUP BY t.id
       ORDER BY t.nom`,
    );

    response.json(rows);
  } catch (error) {
    console.error('Erreur de lecture des techniciens :', error);
    response.status(500).json({ message: 'Lecture des techniciens impossible.' });
  }
});

/**
 * Crée un technicien et génère un mot de passe initial à communiquer une fois.
 */
router.post('/techniciens', async (request, response) => {
  const nom = chaine(request.body?.nom);
  const identifiant = chaine(request.body?.identifiant).toLowerCase();
  const email = chaine(request.body?.email).toLowerCase();

  if (!nom || !identifiant || !email) {
    response.status(400).json({
      message: 'Nom, identifiant et e-mail sont obligatoires.',
    });
    return;
  }

  if (
    nom.length > 120 ||
    identifiant.length > 80 ||
    email.length > 190 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    response.status(400).json({
      message: 'Vérifie le nom, l’identifiant et l’adresse e-mail.',
    });
    return;
  }

  const id = `TECH-${randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const motDePasseTemporaire = randomBytes(18).toString('base64url');
  const sel = randomBytes(16);
  const hash = scryptSync(motDePasseTemporaire, sel, 64);
  const hashStocke = `${sel.toString('hex')}:${hash.toString('hex')}`;

  try {
    await db.execute(
      `INSERT INTO techniciens
        (id, nom, identifiant, email, mot_de_passe_hash, actif, doit_changer_mdp)
       VALUES (?, ?, ?, ?, ?, TRUE, TRUE)`,
      [id, nom, identifiant, email, hashStocke],
    );
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ER_DUP_ENTRY'
    ) {
      response.status(409).json({
        message: 'Cet identifiant ou cette adresse e-mail est déjà utilisé.',
      });
      return;
    }

    console.error('Erreur de création du technicien :', error);
    response.status(500).json({
      message: 'Création du technicien impossible.',
    });
    return;
  }

  try {
    await envoyerAccesTechnicien({
      nom,
      email,
      identifiant,
      motDePasseTemporaire,
    });
  } catch (error) {
    // Si l’e-mail échoue, supprime le compte créé pour éviter
    // de laisser un compte inaccessible.
    await db.execute(
      'DELETE FROM techniciens WHERE id = ?',
      [id],
    ).catch(() => undefined);

    console.error('Échec de l’envoi des accès technicien :', error);
    response.status(502).json({
      message:
        'Le compte n’a pas été conservé car l’e-mail n’a pas pu être envoyé. Vérifie la configuration SMTP.',
    });
    return;
  }

  response.status(201).json({
    id,
    nom,
    identifiant,
    email,
    actif: true,
    doitChangerMdp: true,
    message: 'Le compte a été créé et les accès ont été envoyés par e-mail.',
  });
});

/**
 * Modifie le nom et/ou active ou désactive un technicien.
 * Corps possible : { "nom": "Nouveau nom", "actif": false }
 */
router.patch('/techniciens/:id', async (request, response) => {
  const id = request.params.id;
  const nom = request.body?.nom;
  const actif = request.body?.actif;

  if (
    nom === undefined &&
    actif === undefined
  ) {
    response.status(400).json({
      message: 'Indique le nom ou l’état actif du technicien à modifier.',
    });
    return;
  }

  if (nom !== undefined && (typeof nom !== 'string' || !nom.trim())) {
    response.status(400).json({ message: 'Nom de technicien invalide.' });
    return;
  }

  if (actif !== undefined && typeof actif !== 'boolean') {
    response.status(400).json({ message: 'La valeur actif doit être booléenne.' });
    return;
  }

  const champs: string[] = [];
  const valeurs: Array<string | boolean> = [];

  if (typeof nom === 'string') {
    champs.push('nom = ?');
    valeurs.push(nom.trim());
  }

  if (typeof actif === 'boolean') {
    champs.push('actif = ?');
    valeurs.push(actif);
  }

  try {
    const [result] = await db.execute<ResultSetHeader>(
      `UPDATE techniciens SET ${champs.join(', ')} WHERE id = ?`,
      [...valeurs, id],
    );

    if (result.affectedRows === 0) {
      response.status(404).json({ message: 'Technicien introuvable.' });
      return;
    }

    response.json({ message: 'Technicien mis à jour.' });
  } catch (error) {
    console.error('Erreur de modification du technicien :', error);
    response.status(500).json({ message: 'Modification impossible.' });
  }
});

/**
 * Liste les interventions. Filtres facultatifs : date, technicienId, statut.
 */
router.get('/interventions', async (request, response) => {
  const conditions: string[] = [];
  const valeurs: string[] = [];

  const date = chaine(request.query.date);
  const technicienId = chaine(request.query.technicienId);
  const statut = chaine(request.query.statut);

  if (date) {
    if (!dateValide(date)) {
      response.status(400).json({ message: 'Format de date invalide. Attendu : AAAA-MM-JJ.' });
      return;
    }
    conditions.push('i.date_intervention = ?');
    valeurs.push(date);
  }

  if (technicienId) {
    conditions.push('i.technicien_id = ?');
    valeurs.push(technicienId);
  }

  if (statut) {
    if (!statutsAutorises.includes(statut as (typeof statutsAutorises)[number])) {
      response.status(400).json({ message: 'Statut invalide.' });
      return;
    }
    conditions.push('i.statut = ?');
    valeurs.push(statut);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [rows] = await db.execute<RowDataPacket[]>(
      `${selectIntervention}
       ${where}
       ORDER BY i.date_intervention DESC, i.heure
       LIMIT 500`,
      valeurs,
    );

    response.json(rows);
  } catch (error) {
    console.error('Erreur de lecture des interventions :', error);
    response.status(500).json({ message: 'Lecture des interventions impossible.' });
  }
});

/**
 * Crée une intervention, son client et son adresse dans une transaction.
 */
router.post('/interventions', async (request, response) => {
  const body = request.body ?? {};
  const technicienId = chaine(body.technicienId);
  const date = chaine(body.date);
  const heure = chaine(body.heure);
  const clientNom = chaine(body.clientNom);
  const clientTelephone = chaine(body.clientTelephone) || null;
  const adresse = chaine(body.adresse);
  const codePostal = chaine(body.codePostal);
  const ville = chaine(body.ville);
  const equipement = chaine(body.equipement);
  const motif = chaine(body.motif);
  const consignes = chaine(body.consignes);
  const dureeEstimeeMin = Number(body.dureeEstimeeMin);

  if (
    !technicienId ||
    !dateValide(date) ||
    !heureValide(heure) ||
    !clientNom ||
    !adresse ||
    !codePostal ||
    !ville ||
    !equipement ||
    !motif ||
    !Number.isInteger(dureeEstimeeMin) ||
    dureeEstimeeMin < 1 ||
    dureeEstimeeMin > 1440
  ) {
    response.status(400).json({
      message: 'Vérifie les champs obligatoires de l’intervention.',
    });
    return;
  }

  const connection = await db.getConnection();

  try {
    const [techniciens] = await connection.execute<RowDataPacket[]>(
      `SELECT id
       FROM techniciens
       WHERE id = ? AND actif = TRUE
       LIMIT 1`,
      [technicienId],
    );

    if (techniciens.length === 0) {
      response.status(400).json({
        message: 'Le technicien choisi est introuvable ou inactif.',
      });
      return;
    }

    await connection.beginTransaction();

    const [clientResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO clients (nom, telephone)
       VALUES (?, ?)`,
      [clientNom, clientTelephone],
    );

    const clientId = clientResult.insertId;

    const [adresseResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO adresses
        (client_id, adresse, code_postal, ville, consignes_acces)
       VALUES (?, ?, ?, ?, ?)`,
      [clientId, adresse, codePostal, ville, consignes || null],
    );

    const adresseId = adresseResult.insertId;
    const id = `INT-${randomUUID().replace(/-/g, '').slice(0, 16)}`;

    await connection.execute(
      `INSERT INTO interventions
        (id, technicien_id, client_id, adresse_id, date_intervention,
         heure, duree_estimee_min, statut, equipement, motif, compte_rendu)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'A_FAIRE', ?, ?, '')`,
      [
        id,
        technicienId,
        clientId,
        adresseId,
        date,
        heure,
        dureeEstimeeMin,
        equipement,
        motif,
      ],
    );

    await connection.commit();

    response.status(201).json({
      id,
      technicienId,
      date,
      heure,
      dureeEstimeeMin,
      statut: 'A_FAIRE',
      clientNom,
      clientTelephone,
      adresse,
      codePostal,
      ville,
      equipement,
      motif,
      consignes,
      compteRendu: '',
    });
  } catch (error) {
    await connection.rollback();
    console.error('Erreur de création de l’intervention :', error);
    response.status(500).json({
      message: reponseErreurServeur(error),
    });
  } finally {
    connection.release();
  }
});

/**
 * Modifie l’affectation ou les informations de planning d’une intervention.
 * Chaque modification augmente la version pour détecter les conflits mobiles.
 */
router.patch('/interventions/:id', async (request, response) => {
  const id = request.params.id;
  const body = request.body ?? {};

  const champs: string[] = [];
  const valeurs: Array<string | number> = [];

  if (body.technicienId !== undefined) {
    const technicienId = chaine(body.technicienId);

    if (!technicienId) {
      response.status(400).json({ message: 'Technicien invalide.' });
      return;
    }

    const [techniciens] = await db.execute<RowDataPacket[]>(
      `SELECT id FROM techniciens WHERE id = ? AND actif = TRUE LIMIT 1`,
      [technicienId],
    );

    if (techniciens.length === 0) {
      response.status(400).json({
        message: 'Le technicien choisi est introuvable ou inactif.',
      });
      return;
    }

    champs.push('technicien_id = ?');
    valeurs.push(technicienId);
  }

  if (body.date !== undefined) {
    const date = chaine(body.date);
    if (!dateValide(date)) {
      response.status(400).json({ message: 'Date invalide.' });
      return;
    }
    champs.push('date_intervention = ?');
    valeurs.push(date);
  }

  if (body.heure !== undefined) {
    const heure = chaine(body.heure);
    if (!heureValide(heure)) {
      response.status(400).json({ message: 'Heure invalide.' });
      return;
    }
    champs.push('heure = ?');
    valeurs.push(heure);
  }

  if (body.dureeEstimeeMin !== undefined) {
    const duree = Number(body.dureeEstimeeMin);
    if (!Number.isInteger(duree) || duree < 1 || duree > 1440) {
      response.status(400).json({ message: 'Durée invalide.' });
      return;
    }
    champs.push('duree_estimee_min = ?');
    valeurs.push(duree);
  }

  if (body.statut !== undefined) {
    const statut = chaine(body.statut);
    if (!statutsAutorises.includes(statut as (typeof statutsAutorises)[number])) {
      response.status(400).json({ message: 'Statut invalide.' });
      return;
    }
    champs.push('statut = ?', 'status_at = NOW()');
    valeurs.push(statut);
  }

  if (body.equipement !== undefined) {
    const equipement = chaine(body.equipement);
    if (!equipement) {
      response.status(400).json({ message: 'Équipement invalide.' });
      return;
    }
    champs.push('equipement = ?');
    valeurs.push(equipement);
  }

  if (body.motif !== undefined) {
    const motif = chaine(body.motif);
    if (!motif) {
      response.status(400).json({ message: 'Motif invalide.' });
      return;
    }
    champs.push('motif = ?');
    valeurs.push(motif);
  }


  if (
    champs.length === 0 &&
    body.consignes === undefined
  ) {
    response.status(400).json({
      message: 'Aucune information modifiable reçue.',
    });
    return;
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [existantes] = await connection.execute<RowDataPacket[]>(
      `SELECT id, adresse_id AS adresseId
       FROM interventions
       WHERE id = ?
       FOR UPDATE`,
      [id],
    );

    if (existantes.length === 0) {
      await connection.rollback();
      response.status(404).json({ message: 'Intervention introuvable.' });
      return;
    }

    if (body.consignes !== undefined) {
      const consignes = chaine(body.consignes);

      await connection.execute(
        `UPDATE adresses SET consignes_acces = ? WHERE id = ?`,
        [consignes || null, existantes[0].adresseId],
      );
    }

    // Toute modification du planning incrémente la version mobile.
    champs.push('version = version + 1', 'last_operation = NULL');

    await connection.execute(
      `UPDATE interventions
       SET ${champs.filter(champ => champ !== 'adresse_id = adresse_id').join(', ')}
       WHERE id = ?`,
      [...valeurs, id],
    );

    await connection.commit();

    const [rows] = await db.execute<RowDataPacket[]>(
      `${selectIntervention} WHERE i.id = ?`,
      [id],
    );

    response.json(rows[0]);
  } catch (error) {
    await connection.rollback();
    console.error('Erreur de modification de l’intervention :', error);
    response.status(500).json({
      message: reponseErreurServeur(error),
    });
  } finally {
    connection.release();
  }
});

export const adminRouter = router;