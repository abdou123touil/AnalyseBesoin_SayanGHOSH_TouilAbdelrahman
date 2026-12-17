import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Redirect,
  Stack,
  router,
  useLocalSearchParams,
} from 'expo-router';
import type { Status } from '@/services/model';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

function StatusBadge({ status }: { status: Status }) {
  const { colors } = useTheme();
  const isAbsent = status === 'Client absent';
  const statusColor = isAbsent ? colors.error : colors.primary;

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      <Text style={[styles.statusText, { color: statusColor }]}>{status}</Text>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        {
          backgroundColor: secondary ? colors.surface : colors.header,
          borderColor: secondary ? colors.border : colors.header,
        },
        secondary && styles.secondaryActionButton,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.actionButtonText,
          { color: secondary ? colors.text : '#FFFFFF' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function InterventionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, state, change } = useVisits();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  if (!ready) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Chargement de l’intervention…
        </Text>
      </View>
    );
  }

  if (!data?.token) {
    return <Redirect href="/" />;
  }

  const selectedVisit = data.visits.find(item => item.id === id);

  if (!selectedVisit) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundTitle, { color: colors.text }]}>
          Intervention introuvable
        </Text>
        <ActionButton
          label="Retour au planning"
          onPress={() => router.replace('/planning')}
        />
      </View>
    );
  }

  const visit = selectedVisit;

  async function updateStatus(nextStatus: Status) {
    if (busy) return;

    setBusy(true);

    try {
      const maintenant = new Date().toISOString();

      await change(visit.id, () => ({
        status: nextStatus,
        statusAt: maintenant,
        ...(nextStatus === 'En route'
          ? { smsSimulatedAt: maintenant }
          : {}),
      }));

      if (nextStatus === 'En route') {
        Alert.alert(
          'Notification simulée',
          'Le client aurait été informé que le technicien est en route. Aucun vrai SMS n’a été envoyé.',
        );
      }
    } catch (problem) {
      Alert.alert(
        'Mise à jour impossible',
        problem instanceof Error
          ? problem.message
          : 'Réessaie dans un instant.',
      );
    } finally {
      setBusy(false);
    }
  }

  function signalerClientAbsent() {
    Alert.alert(
      'Signaler le client absent ?',
      'L’intervention sera marquée comme client absent.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer l’absence',
          style: 'destructive',
          onPress: () => void updateStatus('Client absent'),
        },
      ],
    );
  }

  async function appelerClient() {
    const telephone = visit.clientPhone?.replace(/[^\d+]/g, '');

    if (!telephone) {
      Alert.alert(
        'Numéro manquant',
        'Aucun numéro de téléphone n’est enregistré.',
      );
      return;
    }

    try {
      await Linking.openURL(`tel:${telephone}`);
    } catch {
      Alert.alert(
        'Appel impossible',
        'Le téléphone ne peut pas ouvrir le composeur.',
      );
    }
  }

  async function ouvrirItineraire() {
    const destination = encodeURIComponent(visit.address);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Itinéraire impossible',
        'Aucune application de cartes n’a pu s’ouvrir.',
      );
    }
  }

  const estTerminee =
    visit.status === 'Terminée' || visit.status === 'Client absent';

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        style={[styles.screen, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour au planning"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.backButtonText, { color: colors.text }]}>
              ‹
            </Text>
          </Pressable>

          <Text style={[styles.topBarTitle, { color: colors.text }]}>
            Intervention
          </Text>

          <View style={styles.topBarSpacer} />
        </View>

        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.heroTopRow}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>
              {visit.time} · RÉF. {visit.id}
            </Text>
            <StatusBadge status={visit.status} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            {visit.job}
          </Text>

          <Text style={[styles.clientName, { color: colors.muted }]}>
            {visit.client}
          </Text>
        </View>

        {visit.smsSimulatedAt && (
          <View
            style={[
              styles.smsNotice,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.smsTitle, { color: colors.text }]}>
              Notification client simulée
            </Text>
            <Text style={[styles.smsText, { color: colors.muted }]}>
              Le client aurait été informé de ton départ le{' '}
              {new Date(
                visit.smsSimulatedAt.replace(' ', 'T'),
              ).toLocaleString('fr-FR')}
              . Aucun SMS réel n’a été envoyé.
            </Text>
          </View>
        )}

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionEyebrow, { color: colors.muted }]}>
            ADRESSE DU RENDEZ-VOUS
          </Text>
          <Text style={[styles.address, { color: colors.text }]}>
            {visit.address}
          </Text>

          <View style={styles.locationActions}>
            <View style={styles.actionColumn}>
              <ActionButton
                label="Appeler le client"
                secondary
                onPress={() => void appelerClient()}
              />
            </View>
            <View style={styles.actionColumn}>
              <ActionButton
                label="Itinéraire"
                onPress={() => void ouvrirItineraire()}
              />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionEyebrow, { color: colors.muted }]}>
            CONSIGNES
          </Text>
          <Text style={[styles.instructions, { color: colors.text }]}>
            {visit.access || 'Aucune consigne particulière enregistrée.'}
          </Text>
        </View>

        <View style={styles.nextActionSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {estTerminee ? 'Intervention clôturée' : 'Prochaine action'}
          </Text>

          {visit.status === 'Planifiée' && (
            <ActionButton
              label={busy ? 'Enregistrement…' : 'Démarrer · En route'}
              disabled={busy}
              onPress={() => void updateStatus('En route')}
            />
          )}

          {visit.status === 'En route' && (
            <>
              <ActionButton
                label={busy ? 'Enregistrement…' : 'Marquer « Sur place »'}
                disabled={busy}
                onPress={() => void updateStatus('Sur place')}
              />
              <ActionButton
                label="Signaler le client absent"
                secondary
                disabled={busy}
                onPress={signalerClientAbsent}
              />
            </>
          )}

          {visit.status === 'Sur place' && (
            <>
              <ActionButton
                label="Saisir le compte rendu"
                onPress={() =>
                  router.push({
                    pathname: '/compte-rendu/[id]',
                    params: { id: visit.id },
                  })
                }
              />
              <ActionButton
                label="Signaler le client absent"
                secondary
                onPress={signalerClientAbsent}
              />
            </>
          )}

          {estTerminee && (
            <View
              style={[
                styles.finishedNotice,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.finishedText, { color: colors.primary }]}>
                {visit.status === 'Client absent'
                  ? 'Le client a été signalé absent.'
                  : 'Cette intervention est terminée.'}
              </Text>
            </View>
          )}
        </View>

        <Text style={[styles.syncFooter, { color: colors.muted }]}>
          Synchronisation · {state}
        </Text>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 16,
    paddingBottom: 36,
  },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
  },
  notFoundTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
  },
  topBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 34,
    lineHeight: 38,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 48,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 17,
    marginBottom: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  statusBadge: {
    minHeight: 34,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 15,
  },
  clientName: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 5,
  },
  smsNotice: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  smsTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  smsText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  address: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    marginTop: 8,
  },
  locationActions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 14,
  },
  actionColumn: {
    flex: 1,
  },
  actionButton: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginBottom: 9,
  },
  secondaryActionButton: {
    borderWidth: 1,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  instructions: {
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8,
  },
  nextActionSection: {
    marginTop: 9,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 11,
  },
  finishedNotice: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 15,
  },
  finishedText: {
    fontSize: 14,
    fontWeight: '700',
  },
  syncFooter: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.55,
  },
});
