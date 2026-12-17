# Thermia Terrain

Application mobile destinée aux techniciens de Thermia Services pour consulter et réaliser leurs interventions sur le terrain. Ce document synthétise l’analyse du besoin et sert de point de départ pour la conception et le développement du MVP.

## Contexte

Thermia Services est une PME fictive de Seine-Saint-Denis qui installe et entretient des chaudières, des pompes à chaleur et des climatisations. L’entreprise emploie 28 techniciens et 3 planificateurs, et réalise environ 9 000 interventions par an.

Le processus actuel repose sur des SMS, des bons papier, une ressaisie manuelle et des photos conservées sur les téléphones personnels. Cela entraîne des retards de facturation, des documents perdus ou illisibles, un manque d’information pour les clients et peu de preuves fiables en cas de litige.

## Objectif du produit

Remplacer le bon d’intervention papier par un parcours mobile simple, fiable et utilisable sur le terrain, y compris dans les zones sans réseau. Les techniciens doivent pouvoir retrouver leur planning, documenter leur travail, recueillir la signature du client et transmettre les informations au bureau.

## Périmètre du MVP

### Inclus

- Connexion du technicien.
- Liste des interventions du jour et fiche détaillée.
- Mise à jour du statut : « En route », « Sur place », « Terminée » ou « Client absent ».
- Saisie du compte rendu et des pièces utilisées.
- Ajout de photos et recueil de la signature du client.
- Consultation hors ligne des interventions déjà téléchargées.
- Enregistrement local des changements hors ligne, puis synchronisation au retour du réseau.
- Simulation de l’appel au service de notification SMS.

### Hors périmètre

- Application ou back-office web des planificateurs (simulé par une API factice, par exemple `json-server`).
- Facturation, gestion des stocks et paiement en ligne.
- Envoi réel de SMS.
- Génération et envoi automatique du bon d’intervention en PDF dans le MVP, à confirmer pour une version ultérieure.

## Acteurs

| Acteur | Rôle | Utilise l’application mobile ? |
|---|---|---|
| Technicien | Consulte et réalise les interventions, saisit le compte rendu et fait signer le client. | Oui |
| Planificateur | Crée et affecte les interventions, suit leur avancement depuis le back-office. | Non, back-office simulé |
| Client | Reçoit le technicien et signe le bon sur son téléphone. | Non |
| Système de notification | Reçoit la demande simulée de notification par SMS. | Non |

## Personas

Les fiches détaillées se trouvent dans le diagramme ci-dessous. Pour remplacer ou mettre à jour le visuel, modifiez le fichier SVG référencé.

![Fiches persona de Marc et Lina](./personas_thermia_terrain.svg)

**Marc** — Technicien de 54 ans, expérimenté, moins à l’aise avec les outils numériques. Il a besoin d’un parcours guidé, de commandes larges et d’une sauvegarde hors ligne rassurante.

**Lina** — Technicienne de 24 ans, à l’aise avec les applications mobiles. Elle veut enchaîner ses interventions rapidement, éviter les ressaisies et voir si ses données ont bien été reçues.

## User flows

Les parcours illustrent le chemin principal de chaque persona, dont la gestion du mode hors ligne et la synchronisation différée.

![User flows de Marc et Lina](./user_flows_thermia_terrain.svg)

## Besoins fonctionnels principaux

1. Le technicien s’authentifie.
2. Il consulte les interventions qui lui sont affectées pour la journée.
3. Il ouvre une fiche pour consulter l’adresse, le contact, l’équipement, le motif et les consignes disponibles.
4. Il peut signaler son départ, son arrivée, la fin de l’intervention ou l’absence du client.
5. Il saisit un compte rendu et les pièces utilisées avec leurs quantités.
6. Il ajoute des photos et recueille la signature du client.
7. Il peut réaliser ces actions sans réseau après le téléchargement des informations nécessaires.
8. Les changements en attente sont synchronisés lorsque le réseau revient, et l’application indique leur état.
9. Le départ du technicien peut déclencher une simulation de demande de notification au client.

## Règles de gestion proposées

- **RG01 — Affectation :** le technicien consulte uniquement les interventions qui lui sont affectées.
- **RG02 — Consultation hors ligne :** seules les données précédemment téléchargées sont disponibles sans réseau.
- **RG03 — Départ :** une intervention planifiée peut passer au statut « En route ».
- **RG04 — Arrivée :** une intervention « En route » peut passer au statut « Sur place ».
- **RG05 — Fin :** une intervention « Sur place » peut passer au statut « Terminée ».
- **RG06 — Client absent :** une intervention non réalisée peut être déclarée « Client absent » et ne doit pas être considérée comme terminée.
- **RG07 — Compte rendu :** chaque compte rendu est rattaché à une intervention.
- **RG08 — Pièces :** chaque pièce utilisée comporte une désignation et une quantité.
- **RG09 — Photos :** chaque photo est liée à une intervention et conservée localement si elle ne peut pas être synchronisée immédiatement.
- **RG10 — Signature :** la signature est liée à l’intervention concernée. Le cas d’un refus ou d’une impossibilité de signer reste à définir.
- **RG11 — Synchronisation :** les modifications hors ligne restent conservées jusqu’à confirmation de leur transmission.
- **RG12 — Conflit de données :** le traitement des modifications concurrentes est à définir avant déploiement.
- **RG13 — Intervention terminée :** la modification ultérieure d’une intervention terminée doit être encadrée par une règle de correction à valider.
- **RG14 — Notification :** le MVP simule la demande d’envoi du SMS et n’envoie pas de SMS réel.
- **RG15 — Conservation :** la durée de conservation des données et la procédure de suppression doivent être définies par Thermia Services.

## Exigences non fonctionnelles

### Utilisabilité et accessibilité

- Interface simple, avec les actions principales faciles à trouver.
- Cibles tactiles larges et espacées (environ 48 × 48 dp au minimum pour les commandes principales).
- Texte et statuts lisibles en extérieur, contrastes suffisants et libellés explicites.
- Ne pas communiquer un statut uniquement par la couleur.
- Formulaires courts, erreurs compréhensibles et confirmation visible après chaque action.
- Vérifier l’usage avec des gants et avec des techniciens peu familiers du numérique.

### Mode hors ligne et fiabilité

- Les interventions téléchargées restent consultables sans réseau.
- Les changements de statut, comptes rendus, pièces, photos et signatures peuvent être enregistrés localement.
- L’application distingue les données en attente, en cours de synchronisation et synchronisées.
- Les saisies enregistrées ne doivent pas disparaître à la fermeture ou à la reprise de l’application.
- La résolution des conflits de synchronisation doit être définie avant le déploiement.

### Sécurité et données personnelles

- L’accès est réservé aux techniciens authentifiés.
- Les données conservées sur l’appareil sont protégées et limitées au besoin opérationnel.
- La transmission des photos, comptes rendus et signatures doit être sécurisée.
- Thermia Services doit définir les durées de conservation, les droits d’accès, l’information des clients et la procédure en cas de perte d’un appareil avant la mise en production.

### Compatibilité

- L’application cible Android et iOS, y compris les iPhone utilisés par certains techniciens.
- Les versions minimales des systèmes et les modèles supportés sont à définir après inventaire du parc de téléphones.

## User stories principales

| ID | User story | Priorité |
|---|---|---|
| US01 | En tant que technicien, je veux me connecter afin de consulter mes interventions. | Must |
| US02 | En tant que technicien, je veux voir mes interventions du jour afin d’organiser ma journée. | Must |
| US03 | En tant que technicien, je veux consulter une fiche afin de préparer mon intervention. | Must |
| US04 | En tant que technicien, je veux signaler mon départ afin d’indiquer que je suis en route. | Must |
| US05 | En tant que technicien, je veux signaler mon arrivée afin d’indiquer que le travail commence. | Must |
| US06 | En tant que technicien, je veux saisir un compte rendu afin de garder une trace du travail. | Must |
| US07 | En tant que technicien, je veux saisir les pièces utilisées afin de documenter l’intervention. | Must |
| US08 | En tant que technicien, je veux joindre des photos afin de documenter le chantier. | Must |
| US09 | En tant que technicien, je veux recueillir la signature du client afin de valider le bon. | Must |
| US10 | En tant que technicien, je veux déclarer le client absent afin de signaler une intervention non réalisée. | Must |
| US11 | En tant que technicien, je veux terminer l’intervention afin de signaler que le travail est achevé. | Must |
| US12 | En tant que technicien, je veux travailler hors ligne afin de continuer sans couverture réseau. | Must |
| US13 | En tant que technicien, je veux simuler l’envoi d’une notification afin de vérifier le parcours « En route ». | Could |
| US14 | En tant que technicien, je veux voir l’état de synchronisation afin de savoir si le bureau a reçu mes données. | Must |

## Questions à valider avec le client

- Qui peut créer, modifier, annuler ou réaffecter une intervention ?
- Une intervention peut-elle durer plusieurs jours, et comment reprendre le travail ?
- Que doit faire le technicien si le client est absent, refuse de signer ou ne peut pas signer ?
- La signature est-elle obligatoire pour terminer toutes les interventions ?
- Le client doit-il recevoir une copie du bon, par PDF ou par un autre moyen ?
- Quelles données personnelles sont nécessaires et combien de temps sont-elles conservées ?
- Que faire si la synchronisation échoue ou si plusieurs modifications se contredisent ?
- Quels modèles et quelles versions Android/iOS faut-il prendre en charge ?
- Quel texte contient la notification « En route » et quelles données peuvent être communiquées au client ?

## Hypothèses de conception à ce stade

Les décisions ci-dessus sont des propositions issues de l’analyse initiale du besoin. Elles doivent être confirmées avec Karim Benali avant d’être considérées comme des règles définitives, en particulier pour les interventions de plusieurs jours, la signature obligatoire, le PDF client, les conflits hors ligne et la conservation des données.

## Ressources du projet

- [Fiches persona — Marc et Lina](./personas_thermia_terrain.svg)
- [User flows — Marc et Lina](./user_flows_thermia_terrain.svg)

## Étape 2 — Conception des écrans et validation

La carte des écrans comprend : Connexion → Interventions du jour → Fiche intervention → Compte rendu et pièces → Photos → Signature client → Récapitulatif avant clôture → File de synchronisation. Les états liste vide, hors ligne, synchronisation en cours et erreur sont accessibles dans le prototype.

- [Prototype haute fidélité interactif — format mobile 390 × 844](./prototype_thermia_terrain.html)
- [Wireframes basse fidélité interactifs — niveaux de gris](./wireframes_thermia_terrain.html)
- [Fiche de revue client de 10 minutes](./revue_client_etape2.md)

**État de validation** — Le lien Figma figure ci-dessous. La revue et ses retours restent à confirmer.





# Étape - UML — Thermia Terrain

Les diagrammes sont fournis en sources PlantUML, prêtes à être versionnées et rendues avec PlantUML ou une extension d’éditeur.

## Fichiers

- [Cas d’utilisation](./UML/diagramme_cas_utilisation.png) — technicien, client, planificateur (via le back-office hors périmètre), API factice et service de notification simulé.
- [Fiches descriptives](./UML/fiche_cas_utilisation.md) — « Clôturer une intervention » et « Synchroniser les données », avec préconditions, scénarios, exceptions et postconditions.
- [Activité](./UML/diagramme_activite.png) — parcours terrain avec branches client absent et hors ligne.
- [Classes](./UML/diagramme_class.png) — entités principales, associations, compositions, attributs et multiplicités.
- [États-transitions](./UML/diagramme_etat_transation.png) — cycle de vie des statuts métier d’une intervention.
- [Séquence](./UML/diagramme_sequance.png) — clôture locale hors ligne, file outbox, retour réseau et synchronisation vers l’API.

## Conventions de modèle

- `StatutIntervention` décrit l’avancement métier : `A_FAIRE`, `EN_ROUTE`, `SUR_PLACE`, `TERMINEE`, `CLIENT_ABSENT`.
- `EtatSynchronisation` décrit séparément l’état technique d’une opération ou d’une pièce jointe : `EN_ATTENTE`, `EN_COURS`, `SYNCHRONISEE`, `ERREUR`.
- L’API factice est un système externe; le planificateur utilise son back-office et n’est pas un utilisateur de l’application mobile.
- La file locale utilise des clés d’idempotence pour empêcher les doublons lors des renvois.
- Les durées de conservation, la signature obligatoire, la reprise après absence et la résolution de conflit restent à valider avec Thermia Services.

## Cohérence avec les livrables précédents

Les diagrammes correspondent aux écrans et parcours décrits dans [le prototype](./prototype_thermia_terrain.html), les [user flows](./user_flows_thermia_terrain.svg), le [README projet](./README.md) et les user stories US01–US14.

## Dossier d’analyse et revue

- [Analyse du besoin et critères d’acceptation](./analyse_besoin.md).
- [Maquette Figma Design](https://www.figma.com/design/2oTl7emwm3KUw6EUf8iasw/Thermia-Terrain-%E2%80%94-Revue-client?node-id=1-3) et [prototype Figma Make](https://www.figma.com/make/ig3IKmyR17vSKGv3fk1Wzy/Thermia-Terrain). L’accès dépend des droits du brouillon Figma.
- Les décisions d’entretien et les retours de revue restent à consigner avec le formateur.

Les [sources PlantUML](./UML) accompagnent les rendus et les fiches de cas.

## Lancer l’application avec MySQL

### Prérequis

- Node.js et npm
- MySQL 8 actif
- phpMyAdmin, ou un autre outil pour exécuter des requêtes SQL
- Un téléphone Android connecté au même réseau Wi-Fi que l’ordinateur

### 1. Créer la base

Dans phpMyAdmin, exécuter le contenu de `backend/database/schema.sql`.

Créer ensuite un utilisateur MySQL dédié au backend. Remplacer le mot de passe avant d’exécuter :

```sql
CREATE USER IF NOT EXISTS 'thermia_app'@'localhost'
  IDENTIFIED BY 'REMPLACER_PAR_UN_MOT_DE_PASSE_PERSONNEL';

GRANT ALL PRIVILEGES ON thermia_terrain.*
  TO 'thermia_app'@'localhost';

FLUSH PRIVILEGES;
```


### 2. Configurer le backend:


Créer backend/.env avec les identifiants MySQL de l’ordinateur :
```
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_USER=thermia_app
DB_PASSWORD=REMPLACER_PAR_LE_MOT_DE_PASSE_MYSQL
DB_NAME=thermia_terrain
PUBLIC_API_URL=http://IP_LOCALE_DU_PC:3001
JWT_SECRET=REMPLACER_PAR_UN_SECRET_GENERE
Générer un mot de passe avec openssl rand -hex 24 et un secret JWT avec openssl rand -hex 32. Ne jamais envoyer ces valeurs dans Git.
```


### 3. Installer et démarrer le backend


Depuis un terminal :
```
cd backend
npm ci
npm run seed
npm run set-demo-passwords
npm run dev
```
Le serveur démarre sur le port 3001. npm run seed importe les interventions de démonstration ; npm run set-demo-passwords crée les mots de passe de démonstration.

### 4. Configurer et démarrer l’application mobile:
rouver l’adresse IPv4 locale de l’ordinateur, puis créer thermia-terrain/.env.local :
```
EXPO_PUBLIC_API_URL=http://IP_LOCALE_DU_PC:3001
```

Remplacer IP_LOCALE_DU_PC par la même adresse que dans PUBLIC_API_URL.

Dans un deuxième terminal :

```
cd thermia-terrain
npm ci
npx expo start -c
```

Le téléphone doit être sur le même réseau que l’ordinateur.
Comptes de démonstration
- Marc : marc / terrain
- Lina : lina / terrain
Vérifier l’API
- GET http://IP_LOCALE_DU_PC:3001/health
- POST http://IP_LOCALE_DU_PC:3001/auth/login
La requête de connexion utilise un JSON avec identifiant et motDePasse. L’API renvoie un jeton utilisé pour les routes des interventions.

## Lancer le mode json-server du TP

Dans `thermia-terrain`, exécuter `npm ci`, puis `npm run api:demo` dans un premier terminal. L’API démarre sur le port 3000 avec 15 interventions pour tester le parcours. Les changements sont enregistrés dans la copie locale `server/demo.local.json`.

Dans un deuxième terminal, toujours dans `thermia-terrain`, démarrer Expo avec PowerShell.

```powershell
$env:EXPO_PUBLIC_API_MODE = 'demo'
$env:EXPO_PUBLIC_API_URL = 'http://localhost:3000'
npm run web
```

Sur téléphone, remplacer `localhost` par l’adresse Wi-Fi du PC et utiliser `npx expo start --go --lan`. Se connecter avec `marc` ou `lina` et le mot de passe de démonstration `terrain`. Le planning affiche les interventions affectées au compte démo sans tenir compte des dates historiques du jeu de données. Le compte est simulé dans l’application. Les interventions du jeu de démonstration sont accessibles sur le réseau de test.

Pour tester le hors-ligne, ouvrir le planning en ligne, couper le réseau du téléphone, clôturer une intervention, puis rétablir le réseau. Vérifier que la file revient à zéro et que le statut est visible dans l’API.

Pour revenir à MySQL, retirer le mode démo avec `Remove-Item Env:EXPO_PUBLIC_API_MODE -ErrorAction SilentlyContinue`, régler l’adresse du backend sur le port 3001 et relancer Expo.
