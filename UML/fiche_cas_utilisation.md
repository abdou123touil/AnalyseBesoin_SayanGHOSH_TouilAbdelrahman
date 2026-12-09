Fiches descriptives des cas d’utilisation

Les fiches reprennent le périmètre du MVP et la maquette Thermia Terrain. Les points marqués **À valider** sont des hypothèses nécessaires au modèle, pas des décisions client confirmées.

## UC-01 — Clôturer une intervention

| Rubrique | Description |
|---|---|
| Objectif | Enregistrer le résultat d’une intervention réalisée et rendre le bon disponible au bureau. |
| Acteur principal | Technicien |
| Acteur associé | Client, pour la signature sur l’écran du technicien |
| Déclencheur | Le technicien choisit « Confirmer et terminer » dans l’écran de récapitulatif. |
| Préconditions | Le technicien est authentifié. L’intervention est affectée à ce technicien et a le statut `SUR_PLACE`. Les informations de la fiche ont été téléchargées ou sont encore disponibles localement. |
| Postconditions succès | Le statut métier devient `TERMINEE`. Le compte rendu, les pièces, photos et signature sont associés à l’intervention. Une opération de synchronisation est créée si une transmission serveur est nécessaire. |
| Postconditions échec | Les saisies valides restent enregistrées localement; l’intervention n’est pas déclarée terminée si une donnée obligatoire manque. |
| Règles liées | RG04, RG05, RG07–RG11. |

### Déroulement nominal

1. Le technicien ouvre la fiche d’une intervention `SUR_PLACE`.
2. Il saisit le compte rendu des travaux réalisés.
3. Il ajoute les pièces utilisées et leurs quantités, s’il y en a.
4. Il ajoute les photos utiles, s’il y en a.
5. Le client signe sur l’appareil; le technicien enregistre le nom du signataire.
6. L’application affiche le récapitulatif : intervention, compte rendu, pièces, photos et signature.
7. Le technicien confirme la clôture.
8. L’application valide les champs obligatoires.
9. L’application enregistre de manière atomique le bon et le statut `TERMINEE` dans le stockage local.
10. Si le réseau est disponible, l’application place les modifications dans la file et lance ou programme la synchronisation. Sinon, elle affiche « En attente de synchronisation ».
11. L’application confirme au technicien que le bon est enregistré.

### Exceptions et variantes

- **A1 — Compte rendu manquant :** l’application indique le champ à compléter et bloque la clôture. Les autres saisies restent conservées.
- **A2 — Signature manquante :** selon l’hypothèse actuelle, l’application bloque la clôture normale et propose de revenir à l’étape de signature. Le traitement d’un refus ou d’une impossibilité de signer est **à valider**.
- **A3 — Client absent :** le technicien choisit « Client absent » depuis la fiche; l’application enregistre le statut `CLIENT_ABSENT`, éventuellement une note, et ne crée pas un bon `TERMINEE`. Le planificateur traite la suite hors de l’application mobile.
- **A4 — Réseau indisponible :** l’application termine l’enregistrement local et garde les opérations dans la file de synchronisation. Aucune donnée saisie n’est perdue.
- **A5 — Échec local :** si l’écriture locale échoue, l’application ne confirme pas la clôture et affiche une erreur avec une possibilité de réessayer.

## UC-02 — Synchroniser les données

| Rubrique | Description |
|---|---|
| Objectif | Transmettre à l’API factice les modifications réalisées sur l’appareil et mettre à jour leur état de synchronisation. |
| Acteur principal | Application mobile (déclenchement automatique au retour réseau ou demande du technicien) |
| Acteurs secondaires | Technicien, API factice |
| Déclencheur | Le réseau revient, le technicien sélectionne « Synchroniser maintenant », ou une nouvelle opération est enregistrée en ligne. |
| Préconditions | Une ou plusieurs opérations persistées localement sont `EN_ATTENTE`. L’application peut obtenir une connexion à l’API. |
| Postconditions succès | L’API a confirmé la réception; les opérations concernées sont `SYNCHRONISEE` et la file est actualisée. |
| Postconditions échec | Les opérations non confirmées restent conservées localement. Une erreur ou un conflit est visible au technicien. |
| Règles liées | RG02, RG11, RG12, RG14. |

### Déroulement nominal

1. L’application détecte le retour du réseau ou le technicien demande une synchronisation.
2. L’application charge les opérations `EN_ATTENTE` de la file locale dans l’ordre requis.
3. Elle regroupe les données associées à chaque intervention : statut, compte rendu, pièces, photos et signature.
4. Elle transmet une opération à l’API factice avec une clé d’idempotence.
5. L’API valide l’opération et renvoie un accusé de réception et, si nécessaire, les identifiants distants.
6. L’application marque l’opération comme `SYNCHRONISEE` dans le stockage local.
7. Elle répète les étapes 4 à 6 pour les autres opérations en attente.
8. L’application affiche la progression, puis confirme que les données ont été envoyées.

### Exceptions et variantes

- **B1 — Réseau absent ou perdu pendant l’envoi :** arrêt ou suspension de la tentative; les opérations non confirmées restent `EN_ATTENTE` pour une nouvelle tentative.
- **B2 — Erreur temporaire API ou délai dépassé :** conserver l’opération, incrémenter le compteur de tentatives et afficher « Erreur » ou « En attente ».
- **B3 — Opération déjà reçue :** l’API reconnaît la clé d’idempotence et ne crée pas de doublon; elle renvoie le résultat initial.
- **B4 — Conflit de version :** l’API renvoie un conflit. L’application conserve une trace locale et signale le cas. La résolution (serveur prioritaire, choix utilisateur ou autre) est **à valider**; le prototype ne tranche pas ce comportement.
- **B5 — Pièce jointe trop volumineuse ou invalide :** l’API refuse le fichier; le fichier reste local et l’application indique quel élément doit être corrigé.

## Questions de décision avant implémentation

1. La signature est-elle obligatoire pour toutes les clôtures ? Quelle procédure pour un refus ou une impossibilité ?
2. Une intervention `CLIENT_ABSENT` est-elle terminale dans l’application, ou doit-elle pouvoir être reprise par le technicien ?
3. Le système est-il autoritatif côté serveur en cas de conflit, ou faut-il présenter le conflit au planificateur ?
4. Les photos et signatures peuvent-elles être synchronisées indépendamment du statut et du compte rendu ?
5. Combien de temps conserver les données dans la file locale après confirmation serveur ?
