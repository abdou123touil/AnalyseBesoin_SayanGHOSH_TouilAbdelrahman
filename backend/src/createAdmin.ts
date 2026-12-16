import 'dotenv/config';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { db } from './db';

async function main() {
  const readline = createInterface({ input: stdin, output: stdout });

  try {
    const nom = (await readline.question('Nom de l’administrateur : ')).trim();
    const identifiant = (
      await readline.question('Identifiant administrateur : ')
    )
      .trim()
      .toLowerCase();

    if (!nom || !identifiant) {
      throw new Error('Le nom et l’identifiant sont obligatoires.');
    }

    const motDePasse = randomBytes(18).toString('base64url');
    const sel = randomBytes(16);
    const hash = scryptSync(motDePasse, sel, 64);
    const motDePasseHash = `${sel.toString('hex')}:${hash.toString('hex')}`;
    const id = `ADM-${randomUUID().replace(/-/g, '').slice(0, 20)}`;

    await db.execute(
      `INSERT INTO administrateurs
        (id, nom, identifiant, mot_de_passe_hash)
       VALUES (?, ?, ?, ?)`,
      [id, nom, identifiant, motDePasseHash],
    );

    console.log('\nCompte administrateur créé.');
    console.log(`Identifiant : ${identifiant}`);
    console.log(`Mot de passe temporaire : ${motDePasse}`);
    console.log('Note ce mot de passe : il ne sera affiché qu’une fois.');
  } finally {
    readline.close();
    await db.end();
  }
}

main().catch(error => {
  console.error(
    'Création du compte impossible :',
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});