import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Redirect, router } from 'expo-router';
import { Button, Screen } from '@/components/TerrainUI';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function Synchronisation() {
  const { data, ready, conflicts, state, sync } = useVisits();
  const { colors } = useTheme();

  if (!ready) return <Screen title="Chargement" />;
  if (!data?.token) return <Redirect href="/" />;

  const ids = [...new Set(data.queue.map(item => item.visitId))];
  const synchronisationEnCours = state === 'Synchronisation en cours';

  return (
    <Screen
      title="Synchronisation"
      back={() => router.replace('/planning')}
    >
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Les changements faits sur le terrain sont conservés ici jusqu’à leur
        envoi.
      </Text>

      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.summaryIcon,
            { backgroundColor: colors.surfaceAlt },
          ]}
        >
          {synchronisationEnCours ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.summaryIconText, { color: colors.primary }]}>
              {ids.length === 0 ? '✓' : '↻'}
            </Text>
          )}
        </View>

        <View style={styles.summaryCopy}>
          <Text style={[styles.summaryTitle, { color: colors.text }]}>
            {ids.length === 0
              ? 'Tout est à jour'
              : `${ids.length} intervention(s) à envoyer`}
          </Text>
          <Text style={[styles.summarySubtitle, { color: colors.muted }]}>
            {data.queue.length} opération(s) en attente · {state}
          </Text>
        </View>
      </View>

      {ids.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Aucun envoi en attente
          </Text>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Les interventions et les changements enregistrés apparaîtront ici
            lorsqu’ils devront être synchronisés.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            À synchroniser
          </Text>

          {ids.map(id => {
            const visit = data.visits.find(item => item.id === id);
            const operationCount = data.queue.filter(
              item => item.visitId === id,
            ).length;
            const hasConflict = conflicts.includes(id);

            const message = hasConflict
              ? 'Conflit à vérifier'
              : state === 'Erreur'
                ? 'Envoi échoué · données conservées'
                : synchronisationEnCours
                  ? 'Envoi en cours'
                  : 'En attente d’envoi';

            const labelColor = hasConflict ? colors.error : colors.primary;

            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={`Détails de synchronisation pour ${visit?.job ?? id}`}
                onPress={() =>
                  router.push({
                    pathname: '/synchronisation/[id]',
                    params: { id },
                  })
                }
                style={({ pressed }) => [
                  styles.visitCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.visitTopRow}>
                  <View style={styles.visitTitleArea}>
                    <Text style={[styles.visitTitle, { color: colors.text }]}>
                      {visit?.job ?? id}
                    </Text>
                    <Text style={[styles.visitMeta, { color: colors.muted }]}>
                      {visit?.time ? `${visit.time} · ` : ''}
                      Réf. {id}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.operationCount,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <Text
                      style={[
                        styles.operationCountText,
                        { color: colors.text },
                      ]}
                    >
                      {operationCount}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.visitFooter,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: labelColor },
                    ]}
                  />
                  <Text style={[styles.visitStatus, { color: labelColor }]}>
                    {message}
                  </Text>
                  <Text style={[styles.openDetails, { color: colors.primary }]}>
                    Détails →
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <Button
        label={
          synchronisationEnCours
            ? 'Synchronisation en cours…'
            : state === 'Erreur' || state === 'Conflit'
              ? 'Réessayer'
              : 'Synchroniser maintenant'
        }
        disabled={synchronisationEnCours || ids.length === 0}
        onPress={() => void sync()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 14,
  },
  summaryCard: {
    minHeight: 86,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  summaryIconText: {
    fontSize: 23,
    fontWeight: '800',
  },
  summaryCopy: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  summarySubtitle: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  list: {
    gap: 10,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2,
  },
  visitCard: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 14,
  },
  visitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  visitTitleArea: {
    flex: 1,
  },
  visitTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  visitMeta: {
    fontSize: 12,
    marginTop: 4,
  },
  operationCount: {
    minWidth: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  operationCountText: {
    fontSize: 14,
    fontWeight: '800',
  },
  visitFooter: {
    minHeight: 42,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
  },
  visitStatus: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  openDetails: {
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
});