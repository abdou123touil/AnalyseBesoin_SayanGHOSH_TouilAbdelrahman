import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Screen } from '@/components/TerrainUI';
import { localDay, terminal } from '@/services/model';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function Planning() {
  const { data, ready, sync, state } = useVisits();
  const { colors } = useTheme();

  if (!ready) return <Screen title="Chargement" />;
  if (!data?.token) return <Redirect href="/" />;
  if (data.mustChangePassword) {
    return <Redirect href="/change-password" />;
  }
  const visits =
    data.day === localDay()
      ? [...data.visits].sort((a, b) => a.time.localeCompare(b.time))
      : [];

  const total = visits.length;
  const completed = visits.filter(terminal).length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  const prochaine = visits.find(visit => !terminal(visit));
  const pendingCount = data.queue.length;

  const dateAffichee = new Date(`${data.day}T12:00:00`).toLocaleDateString(
    'fr-FR',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    },
  );

  function ouvrirIntervention(id: string) {
    router.push({
      pathname: '/intervention/[id]',
      params: { id },
    });
  }

  return (
    <Screen title="Ma tournée">
      <View style={styles.intro}>
        <Text style={[styles.date, { color: colors.muted }]}>
          {dateAffichee}
        </Text>
        <Text style={[styles.introText, { color: colors.text }]}>
          Ta journée, en un coup d’œil.
        </Text>
      </View>

      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.summaryTop}>
          <View>
            <Text style={[styles.summaryLabel, { color: colors.muted }]}>
              AVANCEMENT
            </Text>
            <Text style={[styles.summaryNumber, { color: colors.text }]}>
              {completed}
              <Text style={[styles.summaryTotal, { color: colors.muted }]}>
                {' '}
                / {total}
              </Text>
            </Text>
            <Text style={[styles.summaryCaption, { color: colors.muted }]}>
              interventions terminées
            </Text>
          </View>

          <View
            style={[
              styles.progressCircle,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          >
            <Text style={[styles.progressPercent, { color: colors.primary }]}>
              {progress}%
            </Text>
          </View>
        </View>

        <View
          accessibilityLabel={`Tournée terminée à ${progress} pour cent`}
          style={[
            styles.progressTrack,
            { backgroundColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress}%`,
                backgroundColor: colors.primary,
              },
            ]}
          />
        </View>
      </View>

      {prochaine ? (
        <View
          style={[
            styles.nextCard,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.nextCardHeader}>
            <Text style={[styles.sectionEyebrow, { color: colors.primary }]}>
              À SUIVRE
            </Text>
            <Text style={[styles.nextTime, { color: colors.text }]}>
              {prochaine.time}
            </Text>
          </View>

          <Text style={[styles.nextJob, { color: colors.text }]}>
            {prochaine.job}
          </Text>
          <Text style={[styles.nextClient, { color: colors.muted }]}>
            {prochaine.client}
          </Text>
          <Text style={[styles.nextAddress, { color: colors.muted }]}>
            {prochaine.address}
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => ouvrirIntervention(prochaine.id)}
            style={({ pressed }) => [
              styles.nextButton,
              { backgroundColor: colors.header },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.nextButtonText}>Ouvrir la fiche</Text>
            <Text style={styles.nextArrow}>→</Text>
          </Pressable>
        </View>
      ) : total > 0 ? (
        <View
          style={[
            styles.doneCard,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.doneTitle, { color: colors.primary }]}>
            Tournée terminée
          </Text>
          <Text style={[styles.doneText, { color: colors.muted }]}>
            Toutes les interventions de la journée sont clôturées.
          </Text>
        </View>
      ) : null}

      <View style={styles.agendaHeader}>
        <View>
          <Text style={[styles.agendaTitle, { color: colors.text }]}>
            Interventions
          </Text>
          <Text style={[styles.agendaSubtitle, { color: colors.muted }]}>
            {total} rendez-vous aujourd’hui
          </Text>
        </View>
      </View>

      {visits.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.emptyMark,
              { backgroundColor: colors.surfaceAlt },
            ]}
          >
            <Text style={[styles.emptyMarkText, { color: colors.primary }]}>
              —
            </Text>
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Journée libre
          </Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Aucune intervention n’est prévue pour aujourd’hui.
          </Text>
        </View>
      ) : (
        <View style={styles.visitList}>
          {visits.map(visit => {
            const isTerminal = terminal(visit);
            const isAbsent = visit.status === 'Client absent';
            const badgeColor = isAbsent ? colors.error : colors.primary;

            return (
              <Pressable
                key={visit.id}
                accessibilityRole="button"
                accessibilityLabel={`${visit.time}, ${visit.job}, ${visit.client}. Ouvrir la fiche.`}
                onPress={() => ouvrirIntervention(visit.id)}
                style={({ pressed }) => [
                  styles.visitCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderLeftColor: isTerminal
                      ? colors.primary
                      : colors.header,
                  },
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.visitTopRow}>
                  <Text style={[styles.visitTime, { color: colors.text }]}>
                    {visit.time}
                  </Text>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: badgeColor },
                      ]}
                    />
                    <Text style={[styles.statusText, { color: badgeColor }]}>
                      {visit.status}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.visitJob, { color: colors.text }]}>
                  {visit.job}
                </Text>
                <Text style={[styles.visitClient, { color: colors.muted }]}>
                  {visit.client}
                </Text>
                <Text style={[styles.visitAddress, { color: colors.muted }]}>
                  {visit.address}
                </Text>

                <View
                  style={[
                    styles.visitFooter,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <Text style={[styles.visitId, { color: colors.muted }]}>
                    Réf. {visit.id}
                  </Text>
                  <Text style={[styles.visitAction, { color: colors.primary }]}>
                    Voir la fiche →
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View
        style={[
          styles.syncCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.syncInfo}>
          <Text style={[styles.syncTitle, { color: colors.text }]}>
            Synchronisation
          </Text>
          <Text style={[styles.syncStatus, { color: colors.muted }]}>
            {pendingCount > 0
              ? `${pendingCount} modification(s) en attente`
              : state}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ouvrir la file de synchronisation"
          onPress={() => router.push('/synchronisation')}
          style={({ pressed }) => [
            styles.syncButton,
            { borderColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.syncButtonText, { color: colors.primary }]}>
            Voir
          </Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => void sync()}
        style={({ pressed }) => [
          styles.refreshButton,
          { borderColor: colors.border },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.refreshButtonText, { color: colors.muted }]}>
          Actualiser le planning
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 8,
  },
  date: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  introText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  summaryCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginTop: 8,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryNumber: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryTotal: {
    fontSize: 21,
    fontWeight: '600',
  },
  summaryCaption: {
    fontSize: 13,
    marginTop: 1,
  },
  progressCircle: {
    width: 68,
    height: 68,
    borderWidth: 4,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressPercent: {
    fontSize: 16,
    fontWeight: '800',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 18,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  nextCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginTop: 14,
  },
  nextCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  nextTime: {
    fontSize: 14,
    fontWeight: '800',
  },
  nextJob: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    marginTop: 12,
  },
  nextClient: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  nextAddress: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  nextButton: {
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  nextArrow: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  doneCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 17,
    marginTop: 14,
  },
  doneTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  doneText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  agendaHeader: {
    marginTop: 24,
    marginBottom: 10,
  },
  agendaTitle: {
    fontSize: 21,
    fontWeight: '800',
  },
  agendaSubtitle: {
    fontSize: 13,
    marginTop: 3,
  },
  visitList: {
    gap: 10,
  },
  visitCard: {
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 17,
    padding: 15,
  },
  visitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 9,
  },
  visitTime: {
    fontSize: 16,
    fontWeight: '800',
  },
  statusBadge: {
    minHeight: 32,
    borderRadius: 16,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  visitJob: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
  },
  visitClient: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  visitAddress: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  visitFooter: {
    borderTopWidth: 1,
    marginTop: 13,
    paddingTop: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  visitId: {
    fontSize: 11,
    fontWeight: '600',
  },
  visitAction: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 26,
  },
  emptyMark: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyMarkText: {
    fontSize: 28,
    fontWeight: '700',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 5,
  },
  syncCard: {
    minHeight: 70,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  syncInfo: {
    flex: 1,
    paddingRight: 12,
  },
  syncTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  syncStatus: {
    fontSize: 12,
    marginTop: 3,
  },
  syncButton: {
    minWidth: 58,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButtonText: {
    fontSize: 13,
    fontWeight: '800',
  },
  refreshButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  cardPressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
});