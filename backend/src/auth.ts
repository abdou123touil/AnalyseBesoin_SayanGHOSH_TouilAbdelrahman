import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from './db';

const router = Router();

type TechnicianToken = {
  sub: string;
  role?: 'TECH';
  mustChangePassword?: boolean;
  exp: number;
};

function secretJwt(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET est absent du fichier .env.');
  }

  return secret;
}

function creerToken(
  technicienId: string,
  mustChangePassword = false,
): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');

  const payload: TechnicianToken = {
    sub: technicienId,
    role: 'TECH',
    mustChangePassword,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
  };

  const contenu = `${header}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}`;
  const signature = createHmac('sha256', secretJwt())
    .update(contenu)
    .digest('base64url');

  return `${contenu}.${signature}`;
}

function lireToken(token: string): TechnicianToken | null {
  try {
    const morceaux = token.split('.');
    if (morceaux.length !== 3) return null;

    const [headerEncoded, payloadEncoded, signature] = morceaux;
    const header = JSON.parse(
      Buffer.from(headerEncoded, 'base64url').toString('utf8'),
    ) as { alg?: string };

    if (header.alg !== 'HS256') return null;

    const attendu = createHmac('sha256', secretJwt())
      .update(`${headerEncoded}.${payloadEncoded}`)
      .digest();

    const recu = Buffer.from(signature, 'base64url');

    if (recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadEncoded, 'base64url').toString('utf8'),
    ) as Partial<TechnicianToken>;

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      (payload.role !== undefined && payload.role !== 'TECH')
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      role: 'TECH',
      mustChangePassword: payload.mustChangePassword === true,
      exp: payload.exp,
    };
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

function creerHash(motDePasse: string): string {
  const sel = randomBytes(16);
  const hash = scryptSync(motDePasse, sel, 64);
  return `${sel.toString('hex')}:${hash.toString('hex')}`;
}

export const requireAuth: RequestHandler = (
  request,
  response,
  next,
) => {
  const authorization = request.header('authorization') ?? '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  const payload = token ? lireToken(token) : null;

  if (!payload) {
    response.status(401).json({
      message: 'Session absente ou expirée. Connecte-toi à nouveau.',
    });
    return;
  }

  response.locals.technicienId = payload.sub;
  response.locals.mustChangePassword = payload.mustChangePassword;
  next();
};

export const requirePasswordChanged: RequestHandler = (
  _request,
  response,
  next,
) => {
  if (response.locals.mustChangePassword) {
    response.status(403).json({
      message: 'Change ton mot de passe avant d’accéder aux interventions.',
      code: 'PASSWORD_CHANGE_REQUIRED',
    });
    return;
  }

  next();
};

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
      `SELECT
         id,
         nom,
         identifiant,
         mot_de_passe_hash,
         doit_changer_mdp AS mustChangePassword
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

    const mustChangePassword = Boolean(technicien.mustChangePassword);

    response.json({
      token: creerToken(technicien.id, mustChangePassword),
      mustChangePassword,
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

router.post('/change-password', requireAuth, async (request, response) => {
  const motDePasseActuel =
    typeof request.body?.motDePasseActuel === 'string'
      ? request.body.motDePasseActuel
      : '';

  const nouveauMotDePasse =
    typeof request.body?.nouveauMotDePasse === 'string'
      ? request.body.nouveauMotDePasse
      : '';

  if (!motDePasseActuel || !nouveauMotDePasse) {
    response.status(400).json({
      message: 'Mot de passe actuel et nouveau mot de passe obligatoires.',
    });
    return;
  }

  if (nouveauMotDePasse.length < 10) {
    response.status(400).json({
      message: 'Le nouveau mot de passe doit contenir au moins 10 caractères.',
    });
    return;
  }

  try {
    const technicienId = String(response.locals.technicienId);

    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id, nom, identifiant, mot_de_passe_hash
       FROM techniciens
       WHERE id = ? AND actif = TRUE
       LIMIT 1`,
      [technicienId],
    );

    const technicien = rows[0];

    if (
      !technicien ||
      !verifierMotDePasse(motDePasseActuel, technicien.mot_de_passe_hash)
    ) {
      response.status(401).json({
        message: 'Le mot de passe actuel est incorrect.',
      });
      return;
    }

    if (motDePasseActuel === nouveauMotDePasse) {
      response.status(400).json({
        message: 'Choisis un mot de passe différent du mot de passe temporaire.',
      });
      return;
    }

    await db.execute(
      `UPDATE techniciens
       SET mot_de_passe_hash = ?, doit_changer_mdp = FALSE
       WHERE id = ?`,
      [creerHash(nouveauMotDePasse), technicienId],
    );

    response.json({
      token: creerToken(technicien.id, false),
      mustChangePassword: false,
      technician: {
        id: technicien.id,
        nom: technicien.nom,
        identifiant: technicien.identifiant,
      },
    });
  } catch (error) {
    console.error('Erreur de changement de mot de passe :', error);
    response.status(500).json({
      message: 'Changement de mot de passe impossible.',
    });
  }
});

export const authRouter = router;