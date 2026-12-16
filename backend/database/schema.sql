CREATE DATABASE IF NOT EXISTS thermia_terrain
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE thermia_terrain;

CREATE TABLE IF NOT EXISTS techniciens (
  id VARCHAR(32) PRIMARY KEY,
  nom VARCHAR(120) NOT NULL,
  identifiant VARCHAR(80) NOT NULL UNIQUE,
  mot_de_passe_hash VARCHAR(255) NULL,
  actif BOOLEAN NOT NULL DEFAULT TRUE,
  email VARCHAR(190) NULL UNIQUE,
  doit_changer_mdp BOOLEAN NOT NULL DEFAULT FALSE,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clients (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(160) NOT NULL,
  telephone VARCHAR(30) NULL,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_clients_nom (nom)
);

CREATE TABLE IF NOT EXISTS adresses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  client_id BIGINT UNSIGNED NOT NULL,
  adresse VARCHAR(255) NOT NULL,
  code_postal VARCHAR(12) NOT NULL,
  ville VARCHAR(120) NOT NULL,
  consignes_acces TEXT NULL,

  CONSTRAINT fk_adresses_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS interventions (
  id VARCHAR(32) PRIMARY KEY,
  technicien_id VARCHAR(32) NOT NULL,
  client_id BIGINT UNSIGNED NOT NULL,
  adresse_id BIGINT UNSIGNED NOT NULL,
  date_intervention DATE NOT NULL,
  heure TIME NOT NULL,
  duree_estimee_min SMALLINT UNSIGNED NOT NULL,
  statut ENUM(
    'A_FAIRE',
    'EN_ROUTE',
    'SUR_PLACE',
    'TERMINEE',
    'CLIENT_ABSENT'
  ) NOT NULL DEFAULT 'A_FAIRE',
  equipement VARCHAR(160) NOT NULL,
  motif VARCHAR(255) NOT NULL,
  compte_rendu TEXT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 0,
  last_operation VARCHAR(100) NULL,
  status_at DATETIME NULL,
  sms_simulated_at DATETIME NULL,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modifie_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,

  CONSTRAINT fk_interventions_technicien
    FOREIGN KEY (technicien_id) REFERENCES techniciens(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  CONSTRAINT fk_interventions_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  CONSTRAINT fk_interventions_adresse
    FOREIGN KEY (adresse_id) REFERENCES adresses(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,

  INDEX idx_interventions_technicien_date
    (technicien_id, date_intervention),

  INDEX idx_interventions_statut (statut)
);

CREATE TABLE IF NOT EXISTS pieces_intervention (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intervention_id VARCHAR(32) NOT NULL,
  designation VARCHAR(160) NOT NULL,
  quantite SMALLINT UNSIGNED NOT NULL DEFAULT 1,

  CONSTRAINT fk_pieces_intervention
    FOREIGN KEY (intervention_id) REFERENCES interventions(id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS medias_intervention (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intervention_id VARCHAR(32) NOT NULL,
  type ENUM('PHOTO', 'SIGNATURE') NOT NULL,
  chemin_fichier VARCHAR(500) NOT NULL,
  type_mime VARCHAR(100) NOT NULL,
  cree_le TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_medias_intervention
    FOREIGN KEY (intervention_id) REFERENCES interventions(id)
    ON DELETE CASCADE ON UPDATE CASCADE,

  INDEX idx_medias_intervention_type (intervention_id, type)
);