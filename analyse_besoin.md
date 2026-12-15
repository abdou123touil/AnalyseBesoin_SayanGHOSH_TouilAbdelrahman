# Thermia Terrain — Partie 1 — Analyse du besoin

Thermia Services réalise environ 9 000 interventions annuelles avec 28 techniciens et 3 planificateurs. Les plannings sont transmis par SMS, les bons papier sont ressaisis et les photos restent sur les téléphones. Ce fonctionnement retarde la facturation de 10 à 15 jours et complique le suivi des interventions.

L’application mobile donne au technicien son planning, lui permet de documenter chaque visite même sans réseau et transmet son avancement au bureau. Le client signe sur le téléphone du technicien. Une API factice simule le back-office. Le périmètre exclut le développement du back-office, la facturation, la gestion des stocks, le paiement et l’envoi réel de SMS.

## 1. Questions pour l’entretien client

### Métier et interventions

1. Qui crée une intervention et qui peut la modifier ou l’annuler ?
2. Quelles informations doivent apparaître sur une intervention : adresse, contact, équipement, motif, consignes, durée estimée ?
3. Quels statuts voulez-vous suivre exactement et dans quel ordre ?
4. Une intervention peut-elle durer plusieurs jours ? Si oui, comment reprendre le travail le lendemain ?
5. Que doit faire le technicien si le client est absent ou refuse l’intervention ?
6. Le technicien peut-il modifier une intervention ou seulement ajouter son compte rendu ?
7. Faut-il distinguer les interventions urgentes des interventions planifiées ?

### Utilisateurs et usage terrain

8. Un technicien peut-il consulter les interventions d’un collègue ?
9. Le technicien doit-il pouvoir appeler le client depuis la fiche ?
10. Quelles actions sont les plus fréquentes et doivent être accessibles en un ou deux gestes ?
11. Les techniciens portent-ils des gants épais ? Utilisent-ils souvent l’application d’une seule main ?
12. Faut-il prévoir une démonstration ou un accompagnement pour la prise en main ?

### Contraintes techniques

13. Quels modèles ou versions d’Android et d’iOS sont utilisés par les techniciens ?
14. Combien de temps l’application doit-elle fonctionner sans réseau ?
15. Quelles données doivent rester disponibles hors ligne : planning, adresse, consignes, historique ?
16. Comment l’application doit-elle signaler qu’une intervention ou une photo attend d’être synchronisée ?
17. Que faire si deux personnes modifient la même intervention avant la synchronisation ?
18. La prise de photo doit-elle fonctionner uniquement avec l’appareil photo ou aussi depuis la galerie ?

### Données, sécurité et RGPD

19. Quelles données personnelles du client sont nécessaires sur le téléphone ?
20. Combien de temps faut-il conserver les comptes rendus, les photos et les signatures ?
21. Qui peut consulter les comptes rendus, photos et signatures ?
22. Les téléphones sont-ils personnels ou fournis par Thermia Services ?
23. Que doit-il se passer en cas de perte ou de vol du téléphone ?
24. Le client doit-il recevoir une copie du bon d’intervention, par exemple en PDF ou par e-mail ?
25. Quel contenu le SMS « technicien en route » doit-il comporter, et qui déclenche son envoi ?


### Questions complémentaires

26. Combien de temps un technicien déjà authentifié peut-il travailler hors ligne avant de devoir se reconnecter ?
27. Si le client refuse ou ne peut pas signer, qui peut autoriser la clôture et quelle trace faut-il conserver ?
28. Quelle date de livraison visez-vous pour le printemps et qui validera le MVP ?

## 2. Compte rendu d’entretien

**Interlocuteur prévu** — Karim Benali, directeur des opérations, joué par le formateur. **Statut** — Restitution préparatoire fondée sur le brief. Aucun retour d’entretien n’a été fourni. Les décisions proposées sont à soumettre à Karim et la date de validation reste à renseigner.

| Thème | Réponse disponible dans le brief | Décision proposée ou question à trancher |
| --- | --- | --- |
| Planning et affectation (Q1–2, Q6–8) | Le planificateur crée et affecte les interventions. Le technicien consulte sa tournée du jour, les adresses et le travail à réaliser. | Le technicien voit uniquement ses missions et renseigne les données terrain. Le planificateur gère le planning, l’affectation et l’annulation. Valider le détail de la fiche et le traitement des urgences. |
| Statuts et exceptions (Q3–5) | Les statuts attendus sont « En route », « Sur place », « Terminée » et « Client absent ». | Une visite commence à « Planifiée ». L’absence se constate sur place avant les travaux. Pour une mission sur plusieurs jours, proposer une visite par jour. Faire arbitrer le refus de l’intervention et la replanification. |
| Bon d’intervention (Q18, Q21, Q24, Q27) | Le technicien note les travaux et les pièces, prend des photos et recueille la signature à l’écran. | Exiger un compte rendu signé pour clôturer une visite réalisée. En cas d’impossibilité de signer, conserver le brouillon et solliciter le planificateur. Faire valider les dérogations, l’accès aux pièces jointes, le PDF et l’usage de la galerie. |
| Usage terrain (Q9–12) | Le client demande une application simple, utilisable avec des gants si possible. | Mettre en avant la prochaine action et permettre d’ouvrir le composeur depuis la fiche. Confirmer les usages prioritaires, les gants utilisés et les besoins d’accompagnement. |
| Réseau et conflits (Q14–17, Q26) | Certaines chaufferies sont sans réseau. Les planificateurs veulent suivre l’avancement en temps réel. | Proposer une journée hors ligne après chargement du planning, avec une première connexion en ligne. Afficher l’état local et transmettre au retour d’un réseau utilisable. Si le planning a changé, conserver la saisie et signaler le conflit. Définir qui le résout et la durée de validité de la session hors ligne. |
| Appareils et données (Q13, Q19–23) | Le parc comprend des Android et quelques iPhone. Les données de terrain comprennent des coordonnées, des photos et des signatures. | Inventorier le parc. Définir les données utiles, les accès, les durées de conservation sur le téléphone et le serveur et la procédure en cas de perte. |
| Notification (Q25) | Karim souhaite prévenir le client au départ. Le cas pratique prévoit une simulation. | Déclencher la simulation au premier passage à « En route » reçu par l’API si un numéro est renseigné. Faire valider le contenu du message pour un futur envoi réel. |
| Échéance (Q28) | Karim vise une première version au printemps. | Faire préciser la date cible et les personnes chargées de valider le MVP. |

## 3. Personas

### Persona 1 — Marc, technicien expérimenté

- Profil : 54 ans, technicien depuis 25 ans. Utilise son téléphone surtout pour les appels, les SMS et la navigation.
- Contexte : travaille chez des particuliers et dans des locaux techniques, parfois sans réseau et avec des gants.
- Besoins : voir rapidement l’adresse et les consignes, lancer l’itinéraire, marquer son arrivée, saisir un compte rendu, prendre des photos et faire signer le client.
- Difficultés : petits boutons, menus compliqués, formulaires longs, messages d’erreur peu clairs et peur de perdre les informations hors ligne.
- Ce qui l’aide : boutons larges, libellés simples, étapes visibles, sauvegarde automatique et indication claire de l’état de synchronisation.

### Persona 2 — Lina, jeune technicienne

- Profil : 24 ans, technicienne depuis 18 mois. À l’aise avec les applications mobiles.
- Contexte : enchaîne plusieurs interventions par jour et consulte souvent les informations entre deux visites, à l’arrêt.
- Besoins : accéder vite aux détails, passer à l’intervention suivante, joindre une photo ou une note et savoir si le planificateur a bien reçu les changements.
- Difficultés : informations mal organisées, ressaisie, réseau instable et absence de retour après une action.
- Ce qui l’aide : parcours court, navigation cohérente, statut de synchronisation visible et reprise fiable après une interruption.

## 4. Backlog des user stories

Les priorités MoSCoW sont proposées pour le MVP. La simulation de SMS est facultative. Le suivi du planificateur est vérifiable via l’API factice.

### US01 — Se connecter — Must

En tant que technicien, je veux me connecter, afin de consulter uniquement les interventions qui me sont attribuées.

- Étant donné un compte valide et une connexion réseau, quand je saisis mes identifiants pour la première fois, alors j’accède à l’application.
- Étant donné un mot de passe invalide, quand je tente de me connecter, alors un message d’erreur compréhensible apparaît et l’accès est refusé.

### US02 — Voir mes interventions du jour — Must

En tant que technicien, je veux voir la liste de mes interventions du jour, afin de savoir où et quand je dois intervenir.

- Étant donné des interventions affectées à ma journée, quand j’ouvre l’accueil, alors elles sont affichées avec leur horaire, leur adresse et leur statut, par ordre chronologique.
- Étant donné qu’aucune intervention ne m’est affectée, quand j’ouvre l’accueil, alors l’application affiche un message explicatif.

### US03 — Consulter une fiche d’intervention — Must

En tant que technicien, je veux consulter le détail d’une intervention, afin de préparer mon déplacement et mon travail.

- Étant donné une intervention dans ma liste, quand je l’ouvre, alors je vois les informations disponibles sur le client, le lieu et la mission.
- Étant donné que le numéro de téléphone du contact est disponible, quand je le sélectionne, alors l’application me permet de lancer un appel.

### US04 — Déclarer que je suis en route — Must

En tant que technicien, je veux passer une intervention au statut « En route », afin de signaler mon départ.

- Étant donné une intervention planifiée, quand je choisis « En route », alors son statut est mis à jour.
- Étant donné que l’application est hors ligne, quand je choisis « En route », alors le changement est conservé sur le téléphone pour une synchronisation ultérieure.

### US05 — Déclarer mon arrivée — Must

En tant que technicien, je veux passer une intervention au statut « Sur place », afin de signaler que j’ai commencé le travail.

- Étant donné une intervention en cours de déplacement, quand je choisis « Sur place », alors le nouveau statut apparaît sur la fiche.
- Étant donné que l’application est hors ligne, quand je choisis « Sur place », alors le changement est enregistré localement.

### US06 — Saisir un compte rendu — Must

En tant que technicien, je veux saisir le compte rendu, afin de garder une trace des travaux réalisés.

- Étant donné une intervention sur place, quand je saisis un compte rendu et l’enregistre, alors le texte est associé à cette intervention.
- Étant donné que je ferme la fiche avant d’avoir du réseau, quand je la rouvre hors ligne, alors le compte rendu enregistré est toujours présent.

### US07 — Ajouter des pièces utilisées — Must

En tant que technicien, je veux indiquer les pièces utilisées et leurs quantités, afin de documenter le travail effectué.

- Étant donné une intervention « Sur place », quand j’ajoute une pièce et une quantité valide, alors cette pièce apparaît dans la liste des pièces utilisées.
- Étant donné une quantité vide ou invalide, quand j’enregistre la pièce, alors l’application me demande de corriger la saisie.

### US08 — Prendre et joindre des photos — Must

En tant que technicien, je veux prendre des photos liées à l’intervention, afin de documenter l’état du chantier ou les travaux réalisés.

- Étant donné une intervention « Sur place », quand je prends une photo, alors elle est rattachée à cette intervention.
- Étant donné que je suis hors ligne, quand je prends une photo depuis la fiche d’une intervention « Sur place », alors elle est conservée sur le téléphone en attente de synchronisation.

### US09 — Recueillir la signature du client — Must

En tant que technicien, je veux recueillir la signature du client à l’écran, afin de faire valider le bon d’intervention.

- Étant donné une intervention « Sur place », quand le client signe et que j’enregistre la signature, alors celle-ci est liée au compte rendu de l’intervention.
- Étant donné qu’aucune signature n’a été saisie, quand je tente de finaliser le bon, alors l’application m’indique que la signature manque et conserve le brouillon.

### US10 — Déclarer un client absent — Must

En tant que technicien, je veux déclarer le client absent, afin de signaler qu’il n’a pas été possible de réaliser l’intervention.

- Étant donné une intervention « Sur place » dont les travaux n’ont pas commencé, quand je choisis « Client absent », alors le statut de l’intervention est mis à jour.
- Étant donné que je confirme l’absence, quand je confirme l’absence, alors la fiche passe en lecture seule et conserve le commentaire s’il a été saisi.

### US11 — Terminer une intervention — Must

En tant que technicien, je veux terminer une intervention, afin de signaler que le travail est achevé.

- Étant donné une intervention « Sur place » avec un compte rendu renseigné et signé, quand je confirme la clôture, alors son statut devient « Terminée ».
- Étant donné une intervention terminée, quand je consulte sa fiche, alors le statut « Terminée » est visible et la fiche est en lecture seule.

### US12 — Fonctionner hors ligne — Must

En tant que technicien, je veux accéder aux données téléchargées sans réseau, afin de continuer à travailler dans les zones sans couverture.

- Étant donné que les interventions du jour ont été téléchargées, quand le réseau est indisponible, alors je peux les consulter.
- Étant donné des modifications effectuées hors ligne, quand le réseau revient, alors l’application les transmet à l’API et indique leur état de synchronisation.

### US13 — Simuler l’envoi du SMS « en route » — Could

En tant que technicien, je veux déclencher une simulation de notification lorsque je pars, afin de vérifier le parcours prévu pour prévenir le client.

- Étant donné une intervention avec un numéro de client, quand l’API reçoit le premier passage au statut « En route », alors un appel simulé est enregistré.
- Étant donné que l’appel simulé échoue, quand le résultat revient, alors l’application affiche l’échec de la simulation et conserve le statut « En route ».

### US14 — Consulter l’état de synchronisation — Must

En tant que technicien, je veux voir si mes données sont synchronisées, afin de savoir si le bureau les a reçues.

- Étant donné des changements en attente, quand j’affiche la liste des interventions, alors leur état « En attente de synchronisation » est visible.
- Étant donné que la synchronisation réussit, quand je consulte l’intervention, alors son état indique « Synchronisée » après confirmation de tous les envois et pièces jointes par l’API.

### US15 — Reprendre un envoi interrompu — Must

En tant que technicien, je veux reprendre une transmission interrompue, afin que le bureau reçoive mon bon complet.

- Étant donné que l’envoi d’une photo échoue après le transfert du compte rendu, quand le réseau revient et que l’application est ouverte, alors la photo est renvoyée et le compte rendu reste présent en un seul exemplaire.
- Étant donné que l’API signale un conflit sur une visite, quand la synchronisation se poursuit, alors la saisie est conservée, le conflit est affiché et les autres visites continuent à être envoyées.

### US16 — Consulter l’avancement au bureau via l’API — Must

En tant que planificateur, je veux recevoir les changements de statut avec l’heure de l’action, afin de suivre la tournée depuis le système qui simule le back-office.

- Étant donné un technicien qui confirme son arrivée avec un réseau utilisable, quand l’API accepte l’opération, alors l’API expose le statut « Sur place » et l’heure de l’action.
- Étant donné un départ suivi d’une arrivée enregistrés hors ligne, quand la connexion revient et que l’application est ouverte, alors l’API reçoit les transitions dans l’ordre avec les heures enregistrées sur l’appareil.

## 5. Règles de gestion

Les modalités détaillées ci-dessous correspondent aux arbitrages proposés dans le compte rendu.

| ID | Règle |
| --- | --- |
| RG01 | Le technicien accède uniquement aux interventions de son compte. Le planificateur crée, affecte, modifie et annule les interventions côté API. |
| RG02 | Le planning affiche les visites du jour local par horaire croissant. Hors ligne, la consultation porte sur les visites téléchargées dans la session du technicien. |
| RG03 | Une intervention « Planifiée » passe à « En route » sur action du technicien. |
| RG04 | Une intervention « En route » passe à « Sur place » lorsque le technicien confirme son arrivée. |
| RG05 | Une intervention « Sur place » passe à « Terminée » si le compte rendu contient du texte et si la signature correspond à la version actuelle du bon. |
| RG06 | Sur place et avant le début des travaux, le technicien peut confirmer « Client absent », avec un commentaire facultatif. Ce statut clôt la visite côté mobile sans bon signé. Le planificateur gère un éventuel nouveau rendez-vous. |
| RG07 | Un compte rendu appartient à une seule visite. Tant que la visite est « Sur place », le technicien peut enregistrer et reprendre un brouillon. |
| RG08 | Une pièce contient une désignation non vide et une quantité entière strictement positive. La liste de pièces peut être vide. |
| RG09 | Chaque photo prise dans l’application est liée à une visite. Les photos sont facultatives et restent dans l’espace de stockage privé jusqu’à leur transmission. |
| RG10 | Le client signe le compte rendu affiché. La signature est horodatée et attachée à la version du bon. Une modification du compte rendu, des pièces ou des photos impose une nouvelle signature. Si la signature est impossible, le brouillon reste ouvert. |
| RG11 | Les changements sont enregistrés durablement sur le téléphone avant confirmation à l’écran. La file transmet les opérations dans leur ordre pour chaque visite. Une reprise conserve le même identifiant d’opération pour éviter les doublons. |
| RG12 | Si l’envoi risque d’écraser une modification du bureau ou vise une visite réaffectée ou annulée, la file suspend l’envoi de cette visite, conserve la saisie et indique « Conflit — contacter le planificateur ». Les autres visites peuvent se synchroniser. |
| RG13 | Les visites « Terminée » et « Client absent » sont en lecture seule. La synchronisation poursuit l’envoi des opérations déjà enregistrées. |
| RG14 | Le premier passage à « En route » accepté par l’API déclenche au plus une simulation de SMS si un numéro est disponible. L’échec de la simulation laisse le statut inchangé. |
| RG15 | Thermia Services valide les durées de conservation, les droits d’accès et la procédure de suppression avant l’utilisation de données réelles. |
| RG16 | La première connexion requiert un réseau. Hors ligne, l’accès reprend avec une session locale encore valide. Une session expirée demande une reconnexion sans supprimer les opérations en attente. |
| RG17 | Pour la conception du MVP, les travaux sur plusieurs jours sont planifiés en visites distinctes. Les dérogations pour les visites impossibles à clôturer restent à valider. |

## 6. Exigences non fonctionnelles

| ID | Exigence | Vérification prévue |
| --- | --- | --- |
| ENF01 | Après connexion et téléchargement, le planning et les fiches du jour restent exploitables pendant une journée de travail sans réseau. Statuts, comptes rendus, pièces, photos et signatures s’enregistrent localement. | Passer en mode avion, traiter une visite complète, fermer puis relancer l’application et contrôler les données sauvegardées. |
| ENF02 | La synchronisation reprend automatiquement quand l’application est ouverte et qu’un réseau utilisable revient. La fiche affiche les états « En attente », « Synchronisation en cours », « Synchronisée », « Échec » et « Conflit » selon le résultat. | Couper le réseau en cours de transfert, le rétablir, puis vérifier l’ordre des opérations et l’absence de doublon après relance. |
| ENF03 | Les actions terrain disposent de cibles tactiles d’au moins 48 × 48 dp sur Android et 48 × 48 pt sur iOS, avec de l’espace entre elles. L’action principale est visible sur la fiche. Les formulaires donnent un retour visible après chaque action et conservent les saisies enregistrées. | Vérifier les dimensions et faire réaliser les parcours « En route » et « Sur place » à une main, avec les gants tactiles du parc et des techniciens aux niveaux d’aisance variés. |
| ENF04 | Viser un contraste d’au moins 4,5:1 pour les textes courants. Chaque état possède un libellé et chaque commande importante un nom accessible. L’agrandissement du texte conserve l’accès aux actions. | Mesurer le contraste, augmenter la taille du texte et tester le parcours principal avec TalkBack et VoiceOver. |
| ENF05 | Limiter l’accès aux comptes autorisés. Protéger les secrets de session dans le stockage sécurisé du système et les données de terrain dans l’espace privé de l’application. Prévoir HTTPS et le contrôle de l’affectation côté serveur avant usage réel. | Vérifier l’isolement entre deux comptes, le verrouillage après expiration de session et l’absence de secrets dans les journaux. |
| ENF06 | Limiter les données collectées à celles nécessaires à l’intervention. Garder les photos et signatures dans l’espace de l’application. Avant mise en production, Thermia Services doit documenter les finalités, la base légale, les destinataires, l’information des personnes, l’exercice des droits, les durées de conservation et la procédure en cas de perte. Le prototype utilise des données fictives. | Contrôler les champs, les permissions et la destination des photos sur le prototype. Faire valider les règles de conservation, de purge et de perte d’appareil avant toute utilisation réelle. |
| ENF07 | Les parcours, les autorisations caméra, la signature et la reprise de synchronisation fonctionnent sur Android et iOS. Fixer les versions minimales après inventaire du parc et validation sur les appareils représentatifs. | Exécuter le même scénario en ligne et hors ligne sur un Android et un iPhone du parc cible, dont les modèles les plus anciens retenus pour la recette. |
