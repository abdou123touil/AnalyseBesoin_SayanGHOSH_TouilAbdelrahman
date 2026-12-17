/* global __dirname */
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const jsonServer = require('json-server');

const demoDatabase = join(__dirname, 'demo.local.json');

if (!existsSync(demoDatabase)) {
  const seed = JSON.parse(readFileSync(join(__dirname, 'db.json'), 'utf8'));
  const interventions = seed.interventions.map((visit, index) => ({
    ...visit,
    clientNom: 'Client démo ' + (index + 1),
    clientTelephone: '',
    consignes: 'Prévenir le contact à l’arrivée.',
    statut: 'A_FAIRE',
    compteRendu: '',
    pieces: [],
    photos: [],
    signature: null,
    version: 0,
    lastOperation: null,
    statusAt: null,
    smsSimulatedAt: null,
  }));
  writeFileSync(demoDatabase, JSON.stringify({ interventions }, null, 2));
}

const app = jsonServer.create();
app.use(jsonServer.defaults());
app.use(jsonServer.bodyParser);
app.use(jsonServer.router(demoDatabase));
const port = Number(process.env.THERMIA_DEMO_PORT || 3000);
app.listen(port, '0.0.0.0', () => {
  console.log('API de démonstration sur http://localhost:' + port + '/interventions');
});
