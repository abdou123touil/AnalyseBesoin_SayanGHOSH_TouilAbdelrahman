import 'dotenv/config';
import { randomBytes, scryptSync } from 'node:crypto';
import { db } from './db';

async function main() {
  const motDePasse = 'terrain';
  const sel = randomBytes(16).toString('hex');
  const hash = scryptSync(motDePasse, Buffer.from(sel, 'hex'), 64)
    .toString('hex');

  const [result] = await db.execute(
    `UPDATE techniciens
     SET mot_de_passe_hash = ?
     WHERE identifiant IN ('marc', 'lina')`,
    [`${sel}:${hash}`],
  );

  console.log('Mots de passe de démonstration enregistrés.');
}

main()
  .catch(error => {
    console.error('Erreur de configuration des mots de passe :', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });