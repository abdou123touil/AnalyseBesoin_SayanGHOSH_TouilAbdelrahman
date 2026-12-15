import {
  createHmac,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import {
  Router,
  type RequestHandler,
} from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from './db';

const router = Router();

function secretJwt(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET est absent du fichier .env.');
  }

  return secret;
}

function creerToken(technicienId: string): string {
  const header = Buffer
    .from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .toString('base64url');

  const payload = Buffer
    .from(
      JSON.stringify({
        sub: technicienId,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
      }),
    )
    .toString('base64url');

  const contenu = `${header}.${payload}`;
  const signature = createHmac('sha256', secretJwt())
    .update(contenu)
    .digest('base64url');

  return `${contenu}.${signature}`;
}

function lireToken(token: string): string | null {
  try {
    const morceaux = token.split('.');
    if (morceaux.length !== 3) return null;

    const [header, payload, signature] = morceaux;
    const attendu = createHmac('sha256', secretJwt())
      .update(`${header}.${payload}`)
      .digest();

    const recu = Buffer.from(signature, 'base64url');

    if (
      recu.length !== attendu.length ||
      !timingSafeEqual(recu, attendu)
    ) {
      return null;
    }

    const contenu = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { sub?: string; exp?: number };

    if (
      typeof contenu.sub !== 'string' ||
      typeof contenu.exp !== 'number' ||
      contenu.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return contenu.sub;
  } catch {
    return null;
  }
}

function verifierMotDePasse(
  motDePasse: string,
  hashStocke: string | null,
): boolean {
  if (!hashStocke) return false;

  const [selHex, hashHex] = hashStocke.split(':');
  if (!selHex || !hashHex) return false;

  const hashAttendu = Buffer.from(hashHex, 'hex');
  const hashRecu = scryptSync(
    motDePasse,
    Buffer.from(selHex, 'hex'),
    hashAttendu.length,
  );

  return (
    hashAttendu.length === hashRecu.length &&
    timingSafeEqual(hashAttendu, hashRecu)
  );
}

router.post('/login', async (request, response) => {
  const identifiant =
    typeof request.body?.identifiant === 'string'
      ? request.body.identifiant.trim().toLowerCase()
      : '';

  const motDePasse =
    typeof request.body?.motDePasse === 'string'
      ? request.body.motDePasse
      : '';

  if (!identifiant || !motDePasse) {
    response.status(400).json({
      message: 'Identifiant et mot de passe obligatoires.',
    });
    return;
  }

  try {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id, nom, identifiant, mot_de_passe_hash
       FROM techniciens
       WHERE identifiant = ? AND actif = TRUE
       LIMIT 1`,
      [identifiant],
    );

    const technicien = rows[0];

    if (
      !technicien ||
      !verifierMotDePasse(motDePasse, technicien.mot_de_passe_hash)
    ) {
      response.status(401).json({
        message: 'Identifiant ou mot de passe incorrect.',
      });
      return;
    }

    response.json({
      token: creerToken(technicien.id),
      technician: {
        id: technicien.id,
        nom: technicien.nom,
        identifiant: technicien.identifiant,
      },
    });
  } catch (error) {
    console.error('Erreur de connexion :', error);
    response.status(500).json({ message: 'Connexion impossible.' });
  }
});

export const authRouter = router;

export const requireAuth: RequestHandler = (
  request,
  response,
  next,
) => {
  const authorization = request.header('authorization') ?? '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  const technicienId = token ? lireToken(token) : null;

  if (!technicienId) {
    response.status(401).json({
      message: 'Session absente ou expirée. Connecte-toi à nouveau.',
    });
    return;
  }

  response.locals.technicienId = technicienId;
  next();
};