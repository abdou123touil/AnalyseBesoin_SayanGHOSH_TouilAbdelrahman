import { useCallback, useEffect, useMemo, useState } from 'react';
import './index.css';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001')
  .replace(/\/+$/, '');

type Technician = {
  id: string;
  nom: string;
  identifiant: string;
  email: string;
  actif: boolean | number;
  nombreInterventions: number;
};

type Intervention = {
  id: string;
  technicienId: string;
  technicienNom: string;
  date: string;
  heure: string;
  dureeEstimeeMin: number;
  statut: string;
  clientNom: string;
  clientTelephone: string | null;
  adresse: string;
  codePostal: string;
  ville: string;
  equipement: string;
  motif: string;
  consignes: string;
  compteRendu: string;
};

type AdminSession = {
  token: string;
  admin: {
    id: string;
    nom: string;
    identifiant: string;
  };
};

type NewIntervention = {
  technicienId: string;
  date: string;
  heure: string;
  dureeEstimeeMin: number;
  clientNom: string;
  clientTelephone: string;
  adresse: string;
  codePostal: string;
  ville: string;
  equipement: string;
  motif: string;
  consignes: string;
};

const statuses = [
  { value: 'A_FAIRE', label: 'À faire' },
  { value: 'EN_ROUTE', label: 'En route' },
  { value: 'SUR_PLACE', label: 'Sur place' },
  { value: 'TERMINEE', label: 'Terminée' },
  { value: 'CLIENT_ABSENT', label: 'Client absent' },
];

function dateLocaleAujourdHui() {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

async function requestApi<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (init.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });

  const text = await response.text();
  const result = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(result?.message || `Erreur API (${response.status}).`);
  }

  return result as T;
}

function statusLabel(status: string) {
  return statuses.find(item => item.value === status)?.label ?? status;
}

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem('thermia_admin_token') ?? '',
  );
  const [adminName, setAdminName] = useState(
    () => sessionStorage.getItem('thermia_admin_name') ?? 'Administrateur',
  );

  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [activeTab, setActiveTab] = useState<'interventions' | 'technicians'>(
    'interventions',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTechnician, setFilterTechnician] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [login, setLogin] = useState({ identifiant: '', motDePasse: '' });
  const [loginBusy, setLoginBusy] = useState(false);
  const [showAdminPasswordForm, setShowAdminPasswordForm] = useState(false);
  const [adminPasswordForm, setAdminPasswordForm] = useState({
    actuel: '',
    nouveau: '',
    confirmation: '',
  });
  const [changingAdminPassword, setChangingAdminPassword] = useState(false);
  const [showInterventionForm, setShowInterventionForm] = useState(false);
  const [newIntervention, setNewIntervention] = useState<NewIntervention>({
    technicienId: '',
    date: dateLocaleAujourdHui(),
    heure: '09:00',
    dureeEstimeeMin: 90,
    clientNom: '',
    clientTelephone: '',
    adresse: '',
    codePostal: '',
    ville: '',
    equipement: '',
    motif: '',
    consignes: '',
  });

  const [newTechnician, setNewTechnician] = useState({
    nom: '',
    identifiant: '',
    email: '',
  });

  const [invitationEnvoyee, setInvitationEnvoyee] = useState('');
  const [createdPassword, setCreatedPassword] = useState('');

  const deconnecter = useCallback(() => {
    sessionStorage.removeItem('thermia_admin_token');
    sessionStorage.removeItem('thermia_admin_name');
    setToken('');
    setTechnicians([]);
    setInterventions([]);
    setNotice('');
    setError('');
  }, []);

  const chargerDonnees = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError('');

    try {
      const [techniciansResult, interventionsResult] = await Promise.all([
        requestApi<Technician[]>('/admin/techniciens', token),
        requestApi<Intervention[]>('/admin/interventions', token),
      ]);

      setTechnicians(techniciansResult);
      setInterventions(interventionsResult);
    } catch (problem) {
      const message =
        problem instanceof Error ? problem.message : 'Chargement impossible.';
      setError(message);

      if (message.toLowerCase().includes('session')) {
        deconnecter();
      }
    } finally {
      setLoading(false);
    }
  }, [token, deconnecter]);

  useEffect(() => {
    void chargerDonnees();
  }, [chargerDonnees]);

  async function seConnecter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setError('');

    try {
      const result = await requestApi<AdminSession>('/admin/auth/login', undefined, {
        method: 'POST',
        body: JSON.stringify(login),
      });

      sessionStorage.setItem('thermia_admin_token', result.token);
      sessionStorage.setItem('thermia_admin_name', result.admin.nom);
      setAdminName(result.admin.nom);
      setToken(result.token);
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Connexion administrateur impossible.',
      );
    } finally {
      setLoginBusy(false);
    }
  }
  async function changerMotDePasseAdmin(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (adminPasswordForm.nouveau.length < 10) {
      setError('Le nouveau mot de passe doit contenir au moins 10 caractères.');
      return;
    }

    if (adminPasswordForm.nouveau !== adminPasswordForm.confirmation) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setChangingAdminPassword(true);

    try {
      const result = await requestApi<{ message: string }>(
        '/admin/auth/change-password',
        token,
        {
          method: 'POST',
          body: JSON.stringify({
            motDePasseActuel: adminPasswordForm.actuel,
            nouveauMotDePasse: adminPasswordForm.nouveau,
          }),
        },
      );

      setAdminPasswordForm({
        actuel: '',
        nouveau: '',
        confirmation: '',
      });
      setShowAdminPasswordForm(false);
      setNotice(result.message);
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Changement de mot de passe impossible.',
      );
    } finally {
      setChangingAdminPassword(false);
    }
  }
  async function modifierIntervention(
    interventionId: string,
    patch: Partial<Pick<Intervention, 'technicienId' | 'statut'>>,
  ) {
    setError('');
    setNotice('');

    try {
      await requestApi(`/admin/interventions/${interventionId}`, token, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });

      setNotice('Intervention mise à jour.');
      await chargerDonnees();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Modification de l’intervention impossible.',
      );
    }
  }

  async function creerIntervention(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');

    try {
      await requestApi('/admin/interventions', token, {
        method: 'POST',
        body: JSON.stringify({
          ...newIntervention,
          clientTelephone: newIntervention.clientTelephone || null,
          dureeEstimeeMin: Number(newIntervention.dureeEstimeeMin),
        }),
      });

      setShowInterventionForm(false);
      setNewIntervention({
        technicienId: '',
        date: dateLocaleAujourdHui(),
        heure: '09:00',
        dureeEstimeeMin: 90,
        clientNom: '',
        clientTelephone: '',
        adresse: '',
        codePostal: '',
        ville: '',
        equipement: '',
        motif: '',
        consignes: '',
      });
      setNotice('Intervention créée et affectée.');
      await chargerDonnees();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Création de l’intervention impossible.',
      );
    }
  }

  async function creerTechnicien(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setInvitationEnvoyee('');

    try {
      const result = await requestApi<{ message: string }>(
        '/admin/techniciens',
        token,
        {
          method: 'POST',
          body: JSON.stringify(newTechnician),
        },
      );

      setNewTechnician({ nom: '', identifiant: '', email: '' });
      setInvitationEnvoyee(result.message);
      setNotice('Technicien créé et invitation envoyée.');
      await chargerDonnees();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Création du technicien impossible.',
      );
    }
  }

  async function basculerTechnicien(technician: Technician) {
    const actif = Boolean(technician.actif);

    try {
      await requestApi(`/admin/techniciens/${technician.id}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ actif: !actif }),
      });

      setNotice(
        !actif
          ? `${technician.nom} a été activé.`
          : `${technician.nom} a été désactivé.`,
      );
      await chargerDonnees();
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Modification du technicien impossible.',
      );
    }
  }

  const interventionsFiltrees = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return interventions.filter(intervention => {
      const matchesSearch =
        !normalizedSearch ||
        [
          intervention.id,
          intervention.clientNom,
          intervention.adresse,
          intervention.ville,
          intervention.motif,
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesStatus =
        !filterStatus || intervention.statut === filterStatus;
      const matchesTechnician =
        !filterTechnician ||
        intervention.technicienId === filterTechnician;
      const matchesDate =
        !filterDate || intervention.date === filterDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesTechnician &&
        matchesDate
      );
    });
  }, [
    interventions,
    search,
    filterStatus,
    filterTechnician,
    filterDate,
  ]);

  const aFaire = interventions.filter(item => item.statut === 'A_FAIRE').length;
  const enCours = interventions.filter(
    item => item.statut === 'EN_ROUTE' || item.statut === 'SUR_PLACE',
  ).length;
  const terminees = interventions.filter(
    item =>
      item.statut === 'TERMINEE' || item.statut === 'CLIENT_ABSENT',
  ).length;

  if (!token) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-mark">T</div>
          <p className="eyebrow">THERMIA SERVICES</p>
          <h1>Back-office</h1>
          <p className="muted">
            Connecte-toi pour organiser les interventions terrain.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={seConnecter} className="form-stack">
            <label>
              Identifiant
              <input
                autoComplete="username"
                value={login.identifiant}
                onChange={event =>
                  setLogin({ ...login, identifiant: event.target.value })
                }
                required
              />
            </label>

            <label>
              Mot de passe
              <input
                type="password"
                autoComplete="current-password"
                value={login.motDePasse}
                onChange={event =>
                  setLogin({ ...login, motDePasse: event.target.value })
                }
                required
              />
            </label>

            <button className="button button-primary" disabled={loginBusy}>
              {loginBusy ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">T</div>
          <div>
            <strong>Thermia</strong>
            <span>Services terrain</span>
          </div>
        </div>

        <p className="sidebar-label">GESTION</p>

        <button
          className={`nav-item ${activeTab === 'interventions' ? 'nav-item-active' : ''}`}
          onClick={() => setActiveTab('interventions')}
        >
          <span className="nav-icon">▦</span>
          Interventions
          <span className="nav-count">{interventions.length}</span>
        </button>

        <button
          className={`nav-item ${activeTab === 'technicians' ? 'nav-item-active' : ''}`}
          onClick={() => setActiveTab('technicians')}
        >
          <span className="nav-icon">♙</span>
          Techniciens
          <span className="nav-count">{technicians.length}</span>
        </button>

        <div className="sidebar-bottom">
          <div className="admin-chip">
            <span className="admin-avatar">
              {adminName.slice(0, 1).toUpperCase()}
            </span>
            <span className="admin-name">{adminName}</span>
          </div>
          <button
            className="logout-button"
            onClick={() => {
              setError('');
              setShowAdminPasswordForm(true);
            }}
          >
            Modifier mon mot de passe
          </button>
          <button className="logout-button" onClick={deconnecter}>
            Se déconnecter
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="top-header">
          <div>
            <p className="eyebrow">ESPACE ADMINISTRATEUR</p>
            <h1>
              {activeTab === 'interventions'
                ? 'Vue des interventions'
                : 'Équipe terrain'}
            </h1>
          </div>

          <button
            className="button button-quiet"
            onClick={() => void chargerDonnees()}
            disabled={loading}
          >
            {loading ? 'Actualisation…' : 'Actualiser'}
          </button>
        </header>

        {error && <div className="alert alert-error">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}

        {activeTab === 'interventions' ? (
          <>
            <section className="stats-grid">
              <article className="stat-card">
                <span className="stat-label">Total planifié</span>
                <strong>{interventions.length}</strong>
                <span className="stat-foot">Toutes les interventions</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">À faire</span>
                <strong>{aFaire}</strong>
                <span className="stat-foot">En attente de départ</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">En cours</span>
                <strong>{enCours}</strong>
                <span className="stat-foot">En route ou sur place</span>
              </article>
              <article className="stat-card">
                <span className="stat-label">Terminées</span>
                <strong>{terminees}</strong>
                <span className="stat-foot">Clôturées ou client absent</span>
              </article>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Planning</h2>
                  <p>Consulte, affecte et mets à jour les interventions.</p>
                </div>
                <button
                  className="button button-primary"
                  onClick={() => setShowInterventionForm(true)}
                >
                  + Nouvelle intervention
                </button>
              </div>

              <div className="filters">
                <input
                  className="search-input"
                  placeholder="Rechercher client, ville, motif…"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />

                <input
                  type="date"
                  value={filterDate}
                  onChange={event => setFilterDate(event.target.value)}
                />

                <select
                  value={filterStatus}
                  onChange={event => setFilterStatus(event.target.value)}
                >
                  <option value="">Tous les statuts</option>
                  {statuses.map(status => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>

                <select
                  value={filterTechnician}
                  onChange={event => setFilterTechnician(event.target.value)}
                >
                  <option value="">Toute l’équipe</option>
                  {technicians.map(technician => (
                    <option key={technician.id} value={technician.id}>
                      {technician.nom}
                    </option>
                  ))}
                </select>
              </div>

              {loading ? (
                <div className="empty-state">Chargement des interventions…</div>
              ) : interventionsFiltrees.length === 0 ? (
                <div className="empty-state">
                  Aucune intervention ne correspond aux filtres.
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Intervention</th>
                        <th>Client</th>
                        <th>Horaire</th>
                        <th>Technicien</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interventionsFiltrees.map(intervention => (
                        <tr key={intervention.id}>
                          <td>
                            <strong>{intervention.motif}</strong>
                            <span className="table-sub">
                              {intervention.date} · {intervention.id}
                            </span>
                          </td>
                          <td>
                            <strong>{intervention.clientNom}</strong>
                            <span className="table-sub">
                              {intervention.ville} · {intervention.adresse}
                            </span>
                          </td>
                          <td>
                            <strong>{intervention.heure}</strong>
                            <span className="table-sub">
                              {intervention.dureeEstimeeMin} min
                            </span>
                          </td>
                          <td>
                            <select
                              aria-label={`Technicien affecté à ${intervention.id}`}
                              value={intervention.technicienId}
                              onChange={event =>
                                void modifierIntervention(intervention.id, {
                                  technicienId: event.target.value,
                                })
                              }
                            >
                              {technicians
                                .filter(technician => Boolean(technician.actif))
                                .map(technician => (
                                  <option key={technician.id} value={technician.id}>
                                    {technician.nom}
                                  </option>
                                ))}
                            </select>
                          </td>
                          <td>
                            <select
                              aria-label={`Statut de ${intervention.id}`}
                              className={`status-select status-${intervention.statut}`}
                              value={intervention.statut}
                              onChange={event =>
                                void modifierIntervention(intervention.id, {
                                  statut: event.target.value,
                                })
                              }
                            >
                              {statuses.map(status => (
                                <option key={status.value} value={status.value}>
                                  {statusLabel(status.value)}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Techniciens</h2>
                <p>Gère les accès et l’activité de l’équipe terrain.</p>
              </div>
            </div>

            <form className="technician-form" onSubmit={creerTechnicien}>
              <label>
                Nom complet
                <input
                  value={newTechnician.nom}
                  onChange={event =>
                    setNewTechnician({
                      ...newTechnician,
                      nom: event.target.value,
                    })
                  }
                  required
                />
              </label>
              <label>
                Identifiant
                <input
                  value={newTechnician.identifiant}
                  onChange={event =>
                    setNewTechnician({
                      ...newTechnician,
                      identifiant: event.target.value,
                    })
                  }
                  required
                />
              </label>
              <label>
                Adresse e-mail
                <input
                  type="email"
                  autoComplete="email"
                  value={newTechnician.email}
                  onChange={event =>
                    setNewTechnician({
                      ...newTechnician,
                      email: event.target.value,
                    })
                  }
                  required
                />
              </label>
              <button className="button button-primary">
                Ajouter un technicien
              </button>
            </form>

            {invitationEnvoyee && (
              <div className="alert alert-success">
                {invitationEnvoyee}
              </div>
            )}

            <div className="technician-list">
              {technicians.map(technician => {
                const actif = Boolean(technician.actif);

                return (
                  <article className="technician-card" key={technician.id}>
                    <div className="technician-avatar">
                      {technician.nom.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="technician-info">
                      <strong>{technician.nom}</strong>
                      <span>
                        {technician.identifiant} · {technician.email} ·{' '}
                        {technician.nombreInterventions} intervention(s)
                      </span>
                    </div>
                    <span className={`active-pill ${actif ? 'is-active' : ''}`}>
                      {actif ? 'Actif' : 'Désactivé'}
                    </span>
                    <button
                      className="button button-quiet"
                      onClick={() => void basculerTechnicien(technician)}
                    >
                      {actif ? 'Désactiver' : 'Activer'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {showInterventionForm && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setShowInterventionForm(false);
            }
          }}
        >
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-intervention-title"
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">PLANNING</p>
                <h2 id="create-intervention-title">Nouvelle intervention</h2>
              </div>
              <button
                className="icon-button"
                aria-label="Fermer"
                onClick={() => setShowInterventionForm(false)}
              >
                ×
              </button>
            </div>

            <form className="modal-form" onSubmit={creerIntervention}>
              <div className="form-grid">
                <label>
                  Client
                  <input
                    value={newIntervention.clientNom}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        clientNom: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Téléphone
                  <input
                    type="tel"
                    value={newIntervention.clientTelephone}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        clientTelephone: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="span-two">
                  Adresse
                  <input
                    value={newIntervention.adresse}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        adresse: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Code postal
                  <input
                    value={newIntervention.codePostal}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        codePostal: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Ville
                  <input
                    value={newIntervention.ville}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        ville: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Date
                  <input
                    type="date"
                    value={newIntervention.date}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        date: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Heure
                  <input
                    type="time"
                    value={newIntervention.heure}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        heure: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Durée estimée (minutes)
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={newIntervention.dureeEstimeeMin}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        dureeEstimeeMin: Number(event.target.value),
                      })
                    }
                    required
                  />
                </label>

                <label>
                  Technicien
                  <select
                    value={newIntervention.technicienId}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        technicienId: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Choisir un technicien</option>
                    {technicians
                      .filter(technician => Boolean(technician.actif))
                      .map(technician => (
                        <option key={technician.id} value={technician.id}>
                          {technician.nom}
                        </option>
                      ))}
                  </select>
                </label>

                <label>
                  Équipement
                  <input
                    value={newIntervention.equipement}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        equipement: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label className="span-two">
                  Motif
                  <input
                    value={newIntervention.motif}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        motif: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label className="span-two">
                  Consignes d’accès
                  <textarea
                    rows={3}
                    value={newIntervention.consignes}
                    onChange={event =>
                      setNewIntervention({
                        ...newIntervention,
                        consignes: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setShowInterventionForm(false)}
                >
                  Annuler
                </button>
                <button className="button button-primary">
                  Créer l’intervention
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {showAdminPasswordForm && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setShowAdminPasswordForm(false);
            }
          }}
        >
          <section
            className="modal-card password-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-password-title"
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">SÉCURITÉ</p>
                <h2 id="admin-password-title">Modifier mon mot de passe</h2>
              </div>
              <button
                className="icon-button"
                aria-label="Fermer"
                onClick={() => setShowAdminPasswordForm(false)}
              >
                ×
              </button>
            </div>

            <form className="form-stack" onSubmit={changerMotDePasseAdmin}>
              <label>
                Mot de passe actuel
                <input
                  type="password"
                  autoComplete="current-password"
                  value={adminPasswordForm.actuel}
                  onChange={event =>
                    setAdminPasswordForm({
                      ...adminPasswordForm,
                      actuel: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Nouveau mot de passe
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  value={adminPasswordForm.nouveau}
                  onChange={event =>
                    setAdminPasswordForm({
                      ...adminPasswordForm,
                      nouveau: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Confirmer le nouveau mot de passe
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={10}
                  value={adminPasswordForm.confirmation}
                  onChange={event =>
                    setAdminPasswordForm({
                      ...adminPasswordForm,
                      confirmation: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => setShowAdminPasswordForm(false)}
                >
                  Annuler
                </button>
                <button
                  className="button button-primary"
                  disabled={changingAdminPassword}
                >
                  {changingAdminPassword ? 'Enregistrement…' : 'Modifier'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;