import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  getInterventionsForDay,
  type ApiIntervention,
} from '../../services/interventionApi';
type StatusTone = 'pending' | 'route' | 'done';

type Intervention = {
  id: string;
  time: string;
  address: string;
  city: string;
  client: string;
  task: string;
  duration: string;
  status: string;
  tone: StatusTone;
};

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours} h ${remainingMinutes}`;
  }

  if (hours > 0) {
    return `${hours} h`;
  }

  return `${remainingMinutes} min`;
}

function toCardData(item: ApiIntervention): Intervention {
  const statusInfo: Record<
    ApiIntervention['statut'],
    { label: string; tone: StatusTone }
  > = {
    A_FAIRE: { label: 'À faire', tone: 'pending' },
    EN_ROUTE: { label: 'En route', tone: 'route' },
    SUR_PLACE: { label: 'Sur place', tone: 'route' },
    TERMINEE: { label: 'Terminée', tone: 'done' },
    CLIENT_ABSENT: { label: 'Client absent', tone: 'route' },
  };

  const status = statusInfo[item.statut];

  return {
    id: item.id,
    time: item.heure,
    address: item.adresse,
    city: `${item.codePostal} ${item.ville}`,
    client: item.clientNom,
    task: `${item.equipement} · ${item.motif}`,
    duration: formatDuration(item.dureeEstimeeMin),
    status: status.label,
    tone: status.tone,
  };
}
function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: StatusTone;
}) {
  return (
    <View style={[styles.badge, styles[`badge_${tone}`]]}>
      <View style={[styles.statusDot, styles[`dot_${tone}`]]} />
      <Text style={[styles.badgeText, styles[`badgeText_${tone}`]]}>
        {label}
      </Text>
    </View>
  );
}

function InterventionCard({ item }: { item: Intervention }) {
  return (
    <Link
      href={{
        pathname: '/intervention/[id]',
        params: { id: item.id },
      }}
      asChild
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.time}, ${item.task}, ${item.address}, ${item.status}`}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.cardTop}>
          <Text style={styles.time}>{item.time}</Text>
          <StatusBadge label={item.status} tone={item.tone} />
        </View>

        <Text style={styles.address}>{item.address}</Text>
        <Text style={styles.meta}>
          {item.city} · {item.client}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.task}>{item.task}</Text>

        <View style={styles.cardBottom}>
          <Text style={styles.meta}>Durée estimée · {item.duration}</Text>
          <Text style={styles.openLabel}>Détail ›</Text>
        </View>
      </Pressable>
    </Link>
  );
}

export default function TodayScreen() {
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadInterventions() {
      setLoading(true);
      setError(null);

      const now = new Date();
      const date = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');

      try {
        const data = await getInterventionsForDay('TECH-001', date);

        if (active) {
          setInterventions(data.map(toCardData));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger le planning.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInterventions();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>THERMIA TERRAIN</Text>
          <Text style={styles.greeting}>Bonjour, Marc</Text>
        </View>

        <View
          accessible
          accessibilityLabel="Profil de Marc"
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>M</Text>
        </View>
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.eyebrow}>AUJOURD’HUI</Text>
        <Text style={styles.title}>Ma journée</Text>
        <Text style={styles.subtitle}>
          {loading
            ? 'Chargement du planning…'
            : `${interventions.length} interventions prévues`}
        </Text>
      </View>

      {loading && (
        <View style={styles.stateCard}>
          <ActivityIndicator color="#256342" />
          <Text style={styles.stateText}>Chargement des interventions…</Text>
        </View>
      )}

      {!loading && error && (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Planning indisponible</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((value) => value + 1)}
            style={styles.retryButton}
          >
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && interventions.length === 0 && (
        <View style={styles.stateCard}>
          <Text style={styles.stateTitle}>Aucune intervention prévue</Text>
          <Text style={styles.stateText}>
            Le planning ne contient aucune intervention pour aujourd’hui.
          </Text>
        </View>
      )}

      {!loading &&
        !error &&
        interventions.map((item) => (
          <InterventionCard key={item.id} item={item} />
        ))}

      <View style={styles.syncCard}>
        <View style={styles.syncIcon}>
          <Text style={styles.syncIconText}>✓</Text>
        </View>
        <View style={styles.syncTextBlock}>
          <Text style={styles.syncTitle}>Données à jour</Text>
          <Text style={styles.meta}>Dernière synchronisation · 08:42</Text>
        </View>
      </View>

      <Text style={styles.footer}>
        Les changements seront enregistrés sur cet appareil.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F6F2',
  },
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  eyebrow: {
    color: '#65736A',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  greeting: {
    color: '#17251E',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#256342',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardPressed: {
    opacity: 0.8,
  },
  titleBlock: {
    marginBottom: 18,
  },
  title: {
    color: '#17251E',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 4,
  },
  subtitle: {
    color: '#65736A',
    fontSize: 14,
    marginTop: 5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  time: {
    color: '#17251E',
    fontSize: 19,
    fontWeight: '800',
  },
  badge: {
    minHeight: 34,
    borderRadius: 17,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge_pending: {
    backgroundColor: '#EFF3EF',
  },
  badge_route: {
    backgroundColor: '#FFF2D8',
  },
  badge_done: {
    backgroundColor: '#E5F3E9',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  dot_pending: {
    backgroundColor: '#697C6E',
  },
  dot_route: {
    backgroundColor: '#EDA42F',
  },
  dot_done: {
    backgroundColor: '#25864E',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  badgeText_pending: {
    color: '#394A40',
  },
  badgeText_route: {
    color: '#80520D',
  },
  badgeText_done: {
    color: '#22623E',
  },
  address: {
    color: '#17251E',
    fontSize: 17,
    fontWeight: '750',
    marginTop: 15,
  },
  meta: {
    color: '#65736A',
    fontSize: 13,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E8EDE8',
    marginVertical: 13,
  },
  task: {
    color: '#26352D',
    fontSize: 14,
    fontWeight: '650',
  },
  cardBottom: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  openLabel: {
    color: '#256342',
    fontSize: 14,
    fontWeight: '800',
  },
  syncCard: {
    minHeight: 70,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  syncIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#E5F3E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  syncIconText: {
    color: '#256342',
    fontSize: 19,
    fontWeight: '800',
  },
  syncTextBlock: {
    flex: 1,
  },
  syncTitle: {
    color: '#17251E',
    fontSize: 14,
    fontWeight: '750',
  },
  footer: {
    color: '#65736A',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
  stateCard: {
    minHeight: 100,
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stateTitle: {
    color: '#17251E',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateText: {
    color: '#65736A',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 8,
  },
  retryButtonText: {
    color: '#256342',
    fontSize: 14,
    fontWeight: '800',
  },
});