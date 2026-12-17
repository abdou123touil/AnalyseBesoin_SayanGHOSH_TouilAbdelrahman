import AsyncStorage from './storage';
import NetInfo from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  demoMode,
  changeTechnicianPassword,
  getVisits,
  upload,
  loginTechnician,
  setApiToken,
} from './api';
import { localDay, type Snapshot, type Visit } from './model';

type SyncState = 'En ligne' | 'Hors ligne' | 'Synchronisation en cours' | 'Synchronisée' | 'Erreur' | 'Conflit';
type Store = {
  data: Snapshot | null; ready: boolean; state: SyncState; conflicts: string[];
  login: (user: string, password: string) => Promise<boolean>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  change: (id: string, buildPatch: (visit: Visit) => Partial<Visit>) => Promise<void>;
  logout: () => Promise<void>;
  sync: () => Promise<void>;
};
const Context = createContext<Store | null>(null);
const key = demoMode ? 'thermia.demo.v1' : 'thermia.v1';

export function VisitProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<SyncState>('En ligne');
  const [conflicts, setConflicts] = useState<string[]>([]);
  const latest = useRef<Snapshot | null>(null);
  const jobs = useRef(Promise.resolve());
  const syncing = useRef(false);

  function serialize<T>(job: () => Promise<T>) {
    const next = jobs.current.then(job);
    jobs.current = next.then(() => undefined, () => undefined);
    return next;
  }

  async function save(next: Snapshot) {
    await AsyncStorage.setItem(key, JSON.stringify(next));
    latest.current = next;
    setData(next);
  }

  async function sync() {
    if (
      syncing.current ||
      !latest.current?.token ||
      latest.current.mustChangePassword
    ) {
      return;
    }
    if (syncing.current || !latest.current?.token) return;
    syncing.current = true;
    try {
      const connection = await NetInfo.fetch();
      if (connection.isConnected === false) { setState('Hors ligne'); return; }
      setState('Synchronisation en cours');
      const blocked = new Set<string>();
      for (const operation of latest.current.queue) {
        if (blocked.has(operation.visitId)) continue;
        const remote = await upload(operation, latest.current.user);
        if (!remote) { blocked.add(operation.visitId); continue; }
        await serialize(async () => {
          const snapshot = latest.current!;
          await save({ ...snapshot, queue: snapshot.queue.filter(item => item.id !== operation.id) });
        });
      }
      const remote = await getVisits(latest.current.user);
      await serialize(async () => {
        const snapshot = latest.current!;
        const pending = new Set(snapshot.queue.map(item => item.visitId));
        const visits = remote.filter(visit => !pending.has(visit.id));
        visits.push(...snapshot.visits.filter(visit => pending.has(visit.id)));
        await save({ ...snapshot, day: localDay(), visits });
      });
      setConflicts([...blocked]);
      setState(blocked.size ? 'Conflit' : 'Synchronisée');
    } catch {
      const connection = await NetInfo.fetch().catch(() => null);
      setState(connection?.isConnected === false ? 'Hors ligne' : 'Erreur');
    } finally {
      syncing.current = false;
    }
  }

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then(raw => {
      if (!active || !raw) return;
      latest.current = JSON.parse(raw) as Snapshot;
      setData(latest.current);
      setApiToken(latest.current.token ?? null);
      void sync();
    }).catch(() => setState('Erreur')).finally(() => { if (active) setReady(true); });
    const unsubscribe = NetInfo.addEventListener(connection => {
      if (connection.isConnected === false) setState('Hors ligne');
      else void sync();
    });
    const poll = setInterval(() => { if (latest.current?.queue.length) void sync(); }, 12000);
    return () => { active = false; unsubscribe(); clearInterval(poll); };
    // These callbacks read current state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(user: string, password: string) {
    const session = await loginTechnician(user, password);
    const identifiant = session.technician.identifiant;
    if (session.mustChangePassword) {
      const previous = latest.current;
      const sameUser = previous?.user === identifiant;

      await serialize(() =>
        save({
          user: identifiant,
          day: localDay(),
          visits: sameUser ? previous.visits : [],
          queue: sameUser ? previous.queue : [],
          token: session.token,
          mustChangePassword: true,
        }),
      );

      return true;
    }
    const previous = latest.current;

    const remoteVisits = await getVisits(identifiant);
    const queue =
      previous?.user === identifiant ? previous.queue : [];
    const pendingIds = new Set(queue.map(operation => operation.visitId));

    const visits = remoteVisits.map(remoteVisit => {
      if (!pendingIds.has(remoteVisit.id)) return remoteVisit;

      return (
        previous?.visits.find(localVisit => localVisit.id === remoteVisit.id) ??
        remoteVisit
      );
    });

    for (const localVisit of previous?.visits ?? []) {
      if (
        pendingIds.has(localVisit.id) &&
        !visits.some(visit => visit.id === localVisit.id)
      ) {
        visits.push(localVisit);
      }
    }

    await serialize(() =>
      save({
        user: identifiant,
        day: localDay(),
        visits,
        queue,
        token: session.token,
      }),
    );

    setState('En ligne');
    return false;
  }
  async function changePassword(
    currentPassword: string,
    newPassword: string,
  ) {
    const snapshot = latest.current;
    if (!snapshot) throw new Error('Session introuvable.');

    const session = await changeTechnicianPassword(
      currentPassword,
      newPassword,
    );

    await serialize(() =>
      save({
        ...latest.current!,
        token: session.token,
        mustChangePassword: false,
      }),
    );

    setState('En ligne');
    void sync();
  }
  async function logout() {
    if (syncing.current) {
      throw new Error(
        'Attends la fin de la synchronisation avant de te déconnecter.',
      );
    }

    await serialize(async () => {
      await AsyncStorage.removeItem(key);
      latest.current = null;
      setData(null);
      setApiToken(null);
      setConflicts([]);
      setState('En ligne');
    });
  }
  async function change(id: string, buildPatch: (visit: Visit) => Partial<Visit>) {
    await serialize(async () => {
      const snapshot = latest.current;
      const visit = snapshot?.visits.find(item => item.id === id);
      if (!snapshot || !visit) throw new Error('Intervention indisponible.');
      const patch = buildPatch(visit);
      const operation = { id: Date.now() + '-' + Math.random().toString(36).slice(2), visitId: id, version: visit.version, patch };
      await save({
        ...snapshot,
        visits: snapshot.visits.map(item => item.id === id ? { ...item, ...patch, version: item.version + 1 } : item),
        queue: [...snapshot.queue, operation],
      });
    });
    void sync();
  }

  return (
    <Context.Provider
      value={{
        data,
        ready,
        state,
        conflicts,
        login,
        changePassword,
        logout,
        change,
        sync,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useVisits() {
  const store = useContext(Context);
  if (!store) throw new Error('VisitProvider est requis.');
  return store;
}
