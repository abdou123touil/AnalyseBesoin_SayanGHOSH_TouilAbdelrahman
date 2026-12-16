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
const dureeSessionSecondes = 60 * 60 * 8;

type AdminToken = {
  sub: string;
  role: 'ADMIN';
  exp: number;
};

function lireSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET est absent du fichier .env.');
  }

  return secret;
}

function creerToken(adminId: string): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');

  const payload: AdminToken = {
    sub: adminId,
    role: 'ADMIN',
    exp: Math.floor(Date.now() / 1000) + dureeSessionSecondes,
  };

  const contenu = `${header}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}`;
  const signature = createHmac('sha256', lireSecret())
    .update(contenu)
    .digest('base64url');

  return `${contenu}.${signature}`;
}

function verifierToken(token: string): AdminToken | null {
  try {
    const morceaux = token.split('.');
    if (morceaux.length !== 3) return null;

    const [headerEncoded, payloadEncoded, signature] = morceaux;
    const header = JSON.parse(
      Buffer.from(headerEncoded, 'base64url').toString('utf8'),
    ) as { alg?: string };

    if (header.alg !== 'HS256') return null;

    const contenu = `${headerEncoded}.${payloadEncoded}`;
    const signatureAttendue = createHmac('sha256', lireSecret())
      .update(contenu)
      .digest();

    const signatureRecue = Buffer.from(signature, 'base64url');

    if (
      signatureRecue.length !== signatureAttendue.length ||
      !timingSafeEqual(signatureRecue, signatureAttendue)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadEncoded, 'base64url').toString('utf8'),
    ) as Partial<AdminToken>;

    if (
      typeof payload.sub !== 'string' ||
      payload.role !== 'ADMIN' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload as AdminToken;
  } catch {
    return null;
  }
}

function verifierMotDePasse(
  motDePasse: string,
  hashStocke: string,
): boolean {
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
       FROM administrateurs
       WHERE identifiant = ? AND actif = TRUE
       LIMIT 1`,
      [identifiant],
    );

    const admin = rows[0];

    if (!admin || !verifierMotDePasse(motDePasse, admin.mot_de_passe_hash)) {
      response.status(401).json({
        message: 'Identifiant ou mot de passe incorrect.',
      });
      return;
    }

    response.json({
      token: creerToken(admin.id),
      admin: {
        id: admin.id,
        nom: admin.nom,
        identifiant: admin.identifiant,
      },
    });
  } catch (error) {
    console.error('Erreur de connexion administrateur :', error);
    response.status(500).json({
      message: 'Connexion administrateur impossible.',
    });
  }
});

export const adminAuthRouter = router;

export const requireAdmin: RequestHandler = async (
  request,
  response,
  next,
) => {
  const authorization = request.header('authorization') ?? '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  const payload = token ? verifierToken(token) : null;

  if (!payload) {
    response.status(401).json({
      message: 'Session administrateur absente ou expirée.',
    });
    return;
  }

  try {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT id
       FROM administrateurs
       WHERE id = ? AND actif = TRUE
       LIMIT 1`,
      [payload.sub],
    );

    if (rows.length === 0) {
      response.status(401).json({
        message: 'Ce compte administrateur est désactivé.',
      });
      return;
    }

    response.locals.adminId = payload.sub;
    next();
  } catch (error) {
    console.error('Erreur de vérification administrateur :', error);
    response.status(500).json({
      message: 'Vérification administrateur impossible.',
    });
  }
};
router.post('/change-password', requireAdmin, async (request, response) => {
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

  if (motDePasseActuel === nouveauMotDePasse) {
    response.status(400).json({
      message: 'Choisis un mot de passe différent de l’actuel.',
    });
    return;
  }

  try {
    const adminId = String(response.locals.adminId);

    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT mot_de_passe_hash
       FROM administrateurs
       WHERE id = ? AND actif = TRUE
       LIMIT 1`,
      [adminId],
    );

    const admin = rows[0];

    if (!admin || !verifierMotDePasse(motDePasseActuel, admin.mot_de_passe_hash)) {
      response.status(401).json({
        message: 'Le mot de passe actuel est incorrect.',
      });
      return;
    }

    await db.execute(
      `UPDATE administrateurs
       SET mot_de_passe_hash = ?
       WHERE id = ?`,
      [creerHash(nouveauMotDePasse), adminId],
    );

    response.json({ message: 'Mot de passe administrateur modifié.' });
  } catch (error) {
    console.error('Erreur de changement du mot de passe admin :', error);
    response.status(500).json({
      message: 'Changement de mot de passe impossible.',
    });
  }
});