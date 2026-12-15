import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useVisits } from '@/services/store';
import { useThemedStyles } from '@/services/useThemedStyles';
function SyncItem({
  title,
  description,
  synced,
}: {
  title: string;
  description: string;
  synced: boolean;
}) {
  return (
    <View style={styles.syncItem}>
      <View style={[styles.itemIcon, synced && styles.itemIconSynced]}>
        <Text style={[styles.itemIconText, synced && styles.itemIconTextSynced]}>
          {synced ? '✓' : '↻'}
        </Text>
      </View>

      <View style={styles.itemText}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemDescription}>{description}</Text>
      </View>

      <Text style={synced ? styles.syncedLabel : styles.pendingLabel}>
        {synced ? 'Envoyé' : 'En attente'}
      </Text>
    </View>
  );
}

export default function SynchronisationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, state, sync } = useVisits();
    const themedStyles = useThemedStyles(styles);
  const changementsEnAttente =
    data?.queue.filter(operation => operation.visitId === id).length ?? 0;

  const synchronisationEnCours = state === 'Synchronisation en cours';
  const horsLigne = state === 'Hors ligne';
  const erreur = state === 'Erreur' || state === 'Conflit';
  const donneesEnvoyees =
    state === 'Synchronisée' && changementsEnAttente === 0;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        style={themedStyles.screen}
        contentContainerStyle={themedStyles.content}
      >
        <View style={themedStyles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour au récapitulatif"
            onPress={() => router.back()}
            style={({ pressed }) => [
              themedStyles.backButton,
              pressed && themedStyles.pressed,
            ]}
          >
            <Text style={themedStyles.backButtonText}>‹</Text>
          </Pressable>

          <Text style={themedStyles.topBarTitle}>Synchronisation</Text>
          <View style={themedStyles.topBarSpacer} />
        </View>

        <Text style={themedStyles.eyebrow}>INTERVENTION · {id}</Text>
        <Text style={themedStyles.title}>File de synchronisation</Text>
        <Text style={themedStyles.subtitle}>
          {changementsEnAttente === 0
            ? 'Aucun changement en attente.'
            : `${changementsEnAttente} changement(s) en attente pour cette intervention.`}
        </Text>

        {horsLigne && (
          <View style={themedStyles.offlineNotice}>
            <Text style={themedStyles.noticeTitle}>Mode hors ligne</Text>
            <Text style={themedStyles.noticeText}>
              Les données restent sur cet appareil jusqu’au retour du réseau.
            </Text>
          </View>
        )}

        {erreur && (
          <View style={themedStyles.errorNotice}>
            <Text style={themedStyles.errorTitle}>
              {state === 'Conflit'
                ? 'Conflit de synchronisation'
                : 'Synchronisation impossible'}
            </Text>
            <Text style={themedStyles.errorText}>
              Vérifie la connexion puis réessaie. Les données sont conservées
              sur cet appareil.
            </Text>
          </View>
        )}

        {synchronisationEnCours && (
          <View style={themedStyles.progressCard}>
            <Text style={themedStyles.itemTitle}>Synchronisation en cours…</Text>
            <View style={themedStyles.progressTrack}>
              <View style={themedStyles.progressValue} />
            </View>
            <Text style={themedStyles.itemDescription}>
              Envoi des données de l’intervention
            </Text>
          </View>
        )}

        {donneesEnvoyees && (
          <View style={themedStyles.successNotice}>
            <Text style={themedStyles.successText}>
              ✓ Les données sont synchronisées.
            </Text>
          </View>
        )}

        <View style={themedStyles.card}>
          <SyncItem
            title="Statut de l’intervention"
            description="Statut de clôture"
            synced={donneesEnvoyees}
          />
          <SyncItem
            title="Compte rendu et pièces"
            description="Compte rendu et pièces utilisées"
            synced={donneesEnvoyees}
          />
          <SyncItem
            title="Photos et signature"
            description="Éléments joints au bon d’intervention"
            synced={donneesEnvoyees}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={synchronisationEnCours || donneesEnvoyees}
          onPress={() => void sync()}
          style={({ pressed }) => [
            themedStyles.primaryButton,
            (synchronisationEnCours || donneesEnvoyees) &&
              themedStyles.disabledButton,
            pressed && themedStyles.pressed,
          ]}
        >
          <Text style={themedStyles.primaryButtonText}>
            {donneesEnvoyees
              ? 'Synchronisé ✓'
              : erreur
                ? 'Réessayer'
                : synchronisationEnCours
                  ? 'Synchronisation…'
                  : 'Synchroniser maintenant'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/planning')}
          style={({ pressed }) => [
            themedStyles.homeButton,
            pressed && themedStyles.pressed,
          ]}
        >
          <Text style={themedStyles.homeButtonText}>Retour à ma journée</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F6F2',
  },
  content: {
    padding: 20,
    paddingTop: 16,
    paddingBottom: 36,
  },
  topBar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#256342',
    fontSize: 34,
    lineHeight: 38,
  },
  topBarTitle: {
    color: '#17251E',
    fontSize: 16,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 48,
  },
  eyebrow: {
    color: '#65736A',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#17251E',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 6,
  },
  subtitle: {
    color: '#65736A',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
  },
  offlineNotice: {
    backgroundColor: '#FFF2D8',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  noticeTitle: {
    color: '#744808',
    fontSize: 13,
    fontWeight: '800',
  },
  noticeText: {
    color: '#744808',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  errorNotice: {
    backgroundColor: '#FAEAE7',
    borderColor: '#EFC8C3',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  errorTitle: {
    color: '#9E332C',
    fontSize: 13,
    fontWeight: '800',
  },
  errorText: {
    color: '#8F302A',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  successNotice: {
    backgroundColor: '#E5F3E9',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  successText: {
    color: '#22623E',
    fontSize: 13,
    fontWeight: '800',
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
  },
  progressTrack: {
    height: 7,
    borderRadius: 5,
    backgroundColor: '#E5EBE5',
    overflow: 'hidden',
    marginTop: 12,
    marginBottom: 8,
  },
  progressValue: {
    width: '65%',
    height: 7,
    borderRadius: 5,
    backgroundColor: '#256342',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 13,
    marginBottom: 16,
  },
  syncItem: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomColor: '#E8EDE8',
    borderBottomWidth: 1,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#FFF2D8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  itemIconSynced: {
    backgroundColor: '#E5F3E9',
  },
  itemIconText: {
    color: '#80520D',
    fontSize: 18,
    fontWeight: '800',
  },
  itemIconTextSynced: {
    color: '#22623E',
  },
  itemText: {
    flex: 1,
  },
  itemTitle: {
    color: '#17251E',
    fontSize: 13,
    fontWeight: '800',
  },
  itemDescription: {
    color: '#65736A',
    fontSize: 11,
    marginTop: 4,
  },
  pendingLabel: {
    color: '#80520D',
    fontSize: 10,
    fontWeight: '800',
  },
  syncedLabel: {
    color: '#22623E',
    fontSize: 10,
    fontWeight: '800',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: '#256342',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderColor: '#256342',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#256342',
    fontSize: 13,
    fontWeight: '800',
  },
  homeButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  homeButtonText: {
    color: '#526B59',
    fontSize: 13,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.75,
  },
});