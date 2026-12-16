import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from './db';
import {
  authRouter,
  requireAuth,
  requirePasswordChanged,
} from './auth';
import { adminAuthRouter, requireAdmin } from './authAdmin';
import { adminRouter } from './admin';
const app = express();
const port = Number(process.env.PORT ?? 3001);
const publicApiUrl = (
    process.env.PUBLIC_API_URL ?? `http://localhost:${port}`
).replace(/\/+$/, '');
const mediaDirectory = resolve(process.cwd(), 'uploads');

app.use(cors());
app.use(express.json({ limit: '70mb' }));
app.use('/auth', authRouter);
app.use('/admin/auth', adminAuthRouter);
app.use('/admin', requireAdmin);
app.use('/admin', adminRouter);

app.get('/admin/me', (_request, response) => {
  response.json({
    id: response.locals.adminId,
    role: 'ADMIN',
  });
});
app.use('/uploads', express.static(mediaDirectory));

type InterventionRow = RowDataPacket & {
    id: string;
    technicienId: string;
    date: string;
    heure: string;
    dureeEstimeeMin: number;
    statut: string;
    clientNom: string;
    clientTelephone: string | null;
    adresse: string;
    codePostal: string;
    ville: string;
    equipement: string;
    motif: string;
    consignes: string | null;
    compteRendu: string | null;
    version: number;
    lastOperation: string | null;
    statusAt: string | null;
    smsSimulatedAt: string | null;
};

function urlMedia(path: string) {
    return path.startsWith('http') ? path : `${publicApiUrl}${path}`;
}

function cheminMediaExistant(value: string) {
    if (value.startsWith('/uploads/')) {
        return value;
    }

    try {
        const parsed = new URL(value);

        if (
            parsed.origin === publicApiUrl &&
            parsed.pathname.startsWith('/uploads/')
        ) {
            return parsed.pathname;
        }
    } catch {
        // La valeur sera vérifiée comme URI image plus bas.
    }

    return null;
}

function mimeDepuisChemin(path: string) {
    const lowerPath = path.toLowerCase();

    if (lowerPath.endsWith('.png')) return 'image/png';
    if (lowerPath.endsWith('.webp')) return 'image/webp';
    if (lowerPath.endsWith('.heic')) return 'image/heic';

    return 'image/jpeg';
}

async function enregistrerMedia(
    value: string,
    fichiersCrees: string[],
): Promise<{ chemin: string; mime: string }> {
    const cheminExistant = cheminMediaExistant(value);

    if (cheminExistant) {
        return {
            chemin: cheminExistant,
            mime: mimeDepuisChemin(cheminExistant),
        };
    }

    const match = value.match(
        /^data:(image\/(?:jpeg|jpg|png|webp|heic));base64,([A-Za-z0-9+/=\r\n]+)$/i,
    );

    if (!match) {
        throw new Error('Format de média invalide.');
    }

    const mime = match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
        throw new Error('Le média est vide ou dépasse 8 Mo.');
    }

    const extension =
        mime === 'image/png'
            ? 'png'
            : mime === 'image/webp'
                ? 'webp'
                : mime === 'image/heic'
                    ? 'heic'
                    : 'jpg';

    await mkdir(mediaDirectory, { recursive: true });

    const nomFichier = `${randomUUID()}.${extension}`;
    const cheminComplet = resolve(mediaDirectory, nomFichier);

    await writeFile(cheminComplet, buffer);
    fichiersCrees.push(cheminComplet);

    return {
        chemin: `/uploads/${nomFichier}`,
        mime,
    };
}

async function chargerIntervention(row: InterventionRow) {
    const [pieces] = await db.execute<RowDataPacket[]>(
        `SELECT designation, quantite
     FROM pieces_intervention
     WHERE intervention_id = ?`,
        [row.id],
    );

    const [medias] = await db.execute<RowDataPacket[]>(
        `SELECT type, chemin_fichier
     FROM medias_intervention
     WHERE intervention_id = ?`,
        [row.id],
    );

    return {
        ...row,
        consignes: row.consignes ?? '',
        compteRendu: row.compteRendu ?? '',
        pieces: pieces.map(piece => ({
            designation: piece.designation,
            quantite: piece.quantite,
        })),
        photos: medias
            .filter(media => media.type === 'PHOTO')
            .map(media => urlMedia(media.chemin_fichier)),
        signature: (() => {
            const signature = medias.find(media => media.type === 'SIGNATURE');
            return signature ? urlMedia(signature.chemin_fichier) : null;
        })(),
    };
}

const selectIntervention = `
  SELECT
    i.id,
    i.technicien_id AS technicienId,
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
    i.last_operation AS lastOperation,
    i.status_at AS statusAt,
    i.sms_simulated_at AS smsSimulatedAt
  FROM interventions i
  INNER JOIN clients c ON c.id = i.client_id
  INNER JOIN adresses a ON a.id = i.adresse_id
`;

app.get('/health', async (_request, response) => {
    try {
        await db.query('SELECT 1');

        response.json({
            status: 'ok',
            service: 'Thermia Terrain API',
            database: 'connected',
        });
    } catch (error) {
        console.error('Erreur de connexion MySQL :', error);

        response.status(503).json({
            status: 'error',
            service: 'Thermia Terrain API',
            database: 'disconnected',
        });
    }
});
app.use('/interventions', requireAuth, requirePasswordChanged);
app.get('/interventions', async (request, response) => {
    try {
        const technicienConnecte = String(response.locals.technicienId);

        if (
            typeof request.query.technicienId === 'string' &&
            request.query.technicienId !== technicienConnecte
        ) {
            response.status(403).json({ message: 'Accès interdit.' });
            return;
        }

        const conditions: string[] = ['i.technicien_id = ?'];
        const valeurs: string[] = [technicienConnecte];

        if (typeof request.query.technicienId === 'string') {
            conditions.push('i.technicien_id = ?');
            valeurs.push(request.query.technicienId);
        }

        if (typeof request.query.date === 'string') {
            conditions.push('i.date_intervention = ?');
            valeurs.push(request.query.date);
        }

        const clauseWhere =
            conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const [rows] = await db.execute<InterventionRow[]>(
            `${selectIntervention}
       ${clauseWhere}
       ORDER BY i.date_intervention, i.heure`,
            valeurs,
        );

        response.json(await Promise.all(rows.map(chargerIntervention)));
    } catch (error) {
        console.error('Erreur de lecture des interventions :', error);
        response.status(500).json({ message: 'Lecture impossible.' });
    }
});

app.get('/interventions/:id', async (request, response) => {
    try {
        const [rows] = await db.execute<InterventionRow[]>(
            `${selectIntervention}
   WHERE i.id = ? AND i.technicien_id = ?`,
            [request.params.id, String(response.locals.technicienId)],
        );

        if (rows.length === 0) {
            response.status(404).json({ message: 'Intervention introuvable.' });
            return;
        }

        response.json(await chargerIntervention(rows[0]));
    } catch (error) {
        console.error('Erreur de lecture de l’intervention :', error);
        response.status(500).json({ message: 'Lecture impossible.' });
    }
});

app.patch('/interventions/:id', async (request, response) => {
    const body = request.body as Record<string, unknown>;
    const interventionId = request.params.id;

    if (
        typeof body.lastOperation !== 'string' ||
        typeof body.version !== 'number'
    ) {
        response.status(400).json({
            message: 'Les champs version et lastOperation sont obligatoires.',
        });
        return;
    }

    const statutsAutorises = [
        'A_FAIRE',
        'EN_ROUTE',
        'SUR_PLACE',
        'TERMINEE',
        'CLIENT_ABSENT',
    ];

    if (
        body.statut !== undefined &&
        (typeof body.statut !== 'string' ||
            !statutsAutorises.includes(body.statut))
    ) {
        response.status(400).json({ message: 'Statut invalide.' });
        return;
    }

    if (
        body.compteRendu !== undefined &&
        typeof body.compteRendu !== 'string'
    ) {
        response.status(400).json({ message: 'Compte rendu invalide.' });
        return;
    }

    if (body.pieces !== undefined && !Array.isArray(body.pieces)) {
        response.status(400).json({ message: 'Liste de pièces invalide.' });
        return;
    }

    if (
        body.photos !== undefined &&
        (!Array.isArray(body.photos) ||
            !body.photos.every(photo => typeof photo === 'string'))
    ) {
        response.status(400).json({ message: 'Liste de photos invalide.' });
        return;
    }

    if (
        body.signature !== undefined &&
        body.signature !== null &&
        typeof body.signature !== 'string'
    ) {
        response.status(400).json({ message: 'Signature invalide.' });
        return;
    }

    const pieces = (body.pieces as Record<string, unknown>[] | undefined)?.map(
        piece => ({
            designation:
                typeof piece.designation === 'string'
                    ? piece.designation
                    : typeof piece.name === 'string'
                        ? piece.name
                        : '',
            quantite: Number(piece.quantite ?? piece.quantity ?? 1),
        }),
    );

    if (
        pieces?.some(
            piece =>
                !piece.designation ||
                !Number.isInteger(piece.quantite) ||
                piece.quantite < 1,
        )
    ) {
        response.status(400).json({ message: 'Une pièce est invalide.' });
        return;
    }

    const fichiersCrees: string[] = [];
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [currentRows] = await connection.execute<RowDataPacket[]>(
            `SELECT
                version,
                last_operation AS lastOperation,
                technicien_id AS technicienId
                FROM interventions
                WHERE id = ?
                FOR UPDATE`,
            [interventionId],
        );

        if (currentRows.length === 0) {
            await connection.rollback();
            response.status(404).json({ message: 'Intervention introuvable.' });
            return;
        }

        const current = currentRows[0];
        if (current.technicienId !== String(response.locals.technicienId)) {
            await connection.rollback();
            response.status(404).json({ message: 'Intervention introuvable.' });
            return;
        }
        if (current.lastOperation === body.lastOperation) {
            await connection.commit();

            const [rows] = await db.execute<InterventionRow[]>(
                `${selectIntervention} WHERE i.id = ?`,
                [interventionId],
            );

            response.json(await chargerIntervention(rows[0]));
            return;
        }

        if (body.version !== Number(current.version) + 1) {
            await connection.rollback();
            response.status(409).json({
                message: 'Conflit de version. Recharge l’intervention avant de réessayer.',
                versionActuelle: Number(current.version),
            });
            return;
        }

        const champs: string[] = [];
        const valeurs: Array<string | number | Date | null> = [];

        if (typeof body.statut === 'string') {
            champs.push('statut = ?');
            valeurs.push(body.statut);
        }

        if (typeof body.compteRendu === 'string') {
            champs.push('compte_rendu = ?');
            valeurs.push(body.compteRendu);
        }

        if (body.statusAt !== undefined) {
            champs.push('status_at = ?');
            valeurs.push(
                typeof body.statusAt === 'string' ? new Date(body.statusAt) : null,
            );
        }

        if (body.smsSimulatedAt !== undefined) {
            champs.push('sms_simulated_at = ?');
            valeurs.push(
                typeof body.smsSimulatedAt === 'string'
                    ? new Date(body.smsSimulatedAt)
                    : null,
            );
        }

        champs.push('version = ?', 'last_operation = ?');
        valeurs.push(body.version, body.lastOperation, interventionId);

        await connection.execute(
            `UPDATE interventions
       SET ${champs.join(', ')}
       WHERE id = ?`,
            valeurs,
        );

        if (pieces !== undefined) {
            await connection.execute(
                'DELETE FROM pieces_intervention WHERE intervention_id = ?',
                [interventionId],
            );

            for (const piece of pieces) {
                await connection.execute(
                    `INSERT INTO pieces_intervention
            (intervention_id, designation, quantite)
           VALUES (?, ?, ?)`,
                    [interventionId, piece.designation, piece.quantite],
                );
            }
        }

        if (Array.isArray(body.photos)) {
            await connection.execute(
                `DELETE FROM medias_intervention
         WHERE intervention_id = ? AND type = 'PHOTO'`,
                [interventionId],
            );

            for (const photo of body.photos as string[]) {
                const media = await enregistrerMedia(photo, fichiersCrees);

                await connection.execute(
                    `INSERT INTO medias_intervention
            (intervention_id, type, chemin_fichier, type_mime)
           VALUES (?, 'PHOTO', ?, ?)`,
                    [interventionId, media.chemin, media.mime],
                );
            }
        }

        if (body.signature !== undefined) {
            await connection.execute(
                `DELETE FROM medias_intervention
         WHERE intervention_id = ? AND type = 'SIGNATURE'`,
                [interventionId],
            );

            if (typeof body.signature === 'string' && body.signature.length > 0) {
                const media = await enregistrerMedia(body.signature, fichiersCrees);

                await connection.execute(
                    `INSERT INTO medias_intervention
            (intervention_id, type, chemin_fichier, type_mime)
           VALUES (?, 'SIGNATURE', ?, ?)`,
                    [interventionId, media.chemin, media.mime],
                );
            }
        }

        await connection.commit();

        const [updatedRows] = await db.execute<InterventionRow[]>(
            `${selectIntervention} WHERE i.id = ?`,
            [interventionId],
        );

        response.json(await chargerIntervention(updatedRows[0]));
    } catch (error) {
        await connection.rollback();

        for (const fichier of fichiersCrees) {
            await unlink(fichier).catch(() => undefined);
        }

        console.error('Erreur de mise à jour de l’intervention :', error);
        response.status(400).json({
            message:
                error instanceof Error ? error.message : 'Mise à jour impossible.',
        });
    } finally {
        connection.release();
    }
});
app.listen(port, '0.0.0.0', () => {
    console.log(`Backend démarré sur le port ${port}`);
});