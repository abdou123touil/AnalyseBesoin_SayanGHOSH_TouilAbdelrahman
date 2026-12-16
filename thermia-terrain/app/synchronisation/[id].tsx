import {
  ActivityIndicator,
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
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

function SyncItem({
  title,
  description,
  pending,
  conflict,
}: {
  title: string;
  description: string;
  pending: boolean;
  conflict: boolean;
}) {
  const { colors } = useTheme();

  const label = conflict
    ? 'À vérifier'
    : pending
      ? 'En attente'
      : 'Envoyé';

  const itemColor = conflict
    ? colors.error
    : pending
      ? colors.muted
      : colors.primary;

  return (
    <View
      style={[
        styles.syncItem,
        { borderBottomColor: colors.border },
      ]}
    >
      <View
        style={[
          styles.itemIcon,
          { backgroundColor: colors.surfaceAlt },
        ]}
      >
        <Text style={[styles.itemIconText, { color: itemColor }]}>
          {conflict ? '!' : pending ? '↻' : '✓'}
        </Text>
      </View>

      <View style={styles.itemText}>
        <Text style={[styles.itemTitle, { color: colors.text }]}>
          {title}
        </Text>
        <Text style={[styles.itemDescription, { color: colors.muted }]}>
          {description}
        </Text>
      </View>

      <Text style={[styles.itemStatus, { color: itemColor }]}>
        {label}
      </Text>
    </View>
  );
}

export default function SynchronisationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, conflicts, state, sync } = useVisits();
  const { colors } = useTheme();

  if (!ready) {
    return (
      <View
        style={[
          styles.loadingScreen,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Chargement de la synchronisation…
        </Text>
      </View>
    );
  }

  if (!data?.token) {
    return <Redirect href="/" />;
  }

  const visit = data.visits.find(item => item.id === id);
  const operations = data.queue.filter(operation => operation.visitId === id);

  if (!visit) {
    return (
      <View
        style={[
          styles.loadingScreen,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Intervention introuvable
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/planning')}
          style={[styles.primaryButton, { backgroundColor: colors.header }]}
        >
          <Text style={styles.primaryButtonText}>Retour au planning</Text>
        </Pressable>
      </View>
    );
  }

  const synchronisationEnCours = state === 'Synchronisation en cours';
  const conflit = conflicts.includes(id) || state === 'Conflit';
  const erreur = state === 'Erreur';
  const horsLigne = state === 'Hors ligne';
  const enAttente = operations.length > 0;
  const donneesEnvoyees = !enAttente && !conflit && !erreur;

  const statutEnAttente = operations.some(
    operation => operation.patch.status !== undefined,
  );
  const compteRenduEnAttente = operations.some(
    operation =>
      operation.patch.report !== undefined ||
      operation.patch.parts !== undefined,
  );
  const mediasEnAttente = operations.some(
    operation =>
      operation.patch.photos !== undefined ||
      operation.patch.signature !== undefined,
  );

  const messageEtat = conflit
    ? 'Un conflit doit être vérifié.'
    : horsLigne
      ? 'Les données restent enregistrées sur cet appareil.'
      : erreur
        ? 'L’envoi a échoué. Les données sont conservées.'
        : synchronisationEnCours
          ? 'Envoi des données en cours…'
          : donneesEnvoyees
            ? 'Toutes les données de cette intervention sont envoyées.'
            : `${operations.length} opération(s) à envoyer.`;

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
            accessibilityLabel="Retour au récapitulatif"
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
            Synchronisation
          </Text>

          <View style={styles.topBarSpacer} />
        </View>

        <View
          style={[
            styles.stepBadge,
            { backgroundColor: colors.surfaceAlt },
          ]}
        >
          <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
            INTERVENTION · {visit.id}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          Envoi des données
        </Text>

        <Text style={[styles.subtitle, { color: colors.muted }]}>
          {visit.job} · {visit.client}
        </Text>

        <View
          style={[
            styles.stateCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.stateIcon,
              { backgroundColor: colors.surfaceAlt },
            ]}
          >
            {synchronisationEnCours ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text
                style={[
                  styles.stateIconText,
                  {
                    color: conflit
                      ? colors.error
                      : donneesEnvoyees
                        ? colors.primary
                        : colors.muted,
                  },
                ]}
              >
                {conflit ? '!' : donneesEnvoyees ? '✓' : '↻'}
              </Text>
            )}
          </View>

          <View style={styles.stateCopy}>
            <Text style={[styles.stateTitle, { color: colors.text }]}>
              {conflit
                ? 'Conflit de synchronisation'
                : erreur
                  ? 'Envoi impossible'
                  : horsLigne
                    ? 'Mode hors ligne'
                    : synchronisationEnCours
                      ? 'Synchronisation en cours'
                      : donneesEnvoyees
                        ? 'Données synchronisées'
                        : 'En attente d’envoi'}
            </Text>

            <Text
              style={[
                styles.stateDescription,
                { color: conflit || erreur ? colors.error : colors.muted },
              ]}
            >
              {messageEtat}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Éléments de l’intervention
          </Text>

          <SyncItem
            title="Statut"
            description={`Statut actuel : ${visit.status}`}
            pending={statutEnAttente}
            conflict={conflit}
          />

          <SyncItem
            title="Compte rendu et pièces"
            description={`${visit.parts.length} pièce(s) utilisée(s)`}
            pending={compteRenduEnAttente}
            conflict={conflit}
          />

          <SyncItem
            title="Photos et signature"
            description={`${visit.photos.length} photo(s) · ${
              visit.signature ? 'signature présente' : 'sans signature'
            }`}
            pending={mediasEnAttente}
            conflict={conflit}
          />
        </View>

        {(horsLigne || erreur || conflit) && (
          <View
            style={[
              styles.notice,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.noticeTitle,
                { color: conflit || erreur ? colors.error : colors.text },
              ]}
            >
              {conflit
                ? 'Vérification nécessaire'
                : erreur
                  ? 'Les données sont conservées'
                  : 'Tu es hors ligne'}
            </Text>

            <Text style={[styles.noticeText, { color: colors.muted }]}>
              {conflit
                ? 'Recharge les informations ou contacte le planificateur avant de réessayer.'
                : erreur
                  ? 'Vérifie la connexion puis relance l’envoi. Les modifications restent sur ce téléphone.'
                  : 'La file sera envoyée lorsque la connexion sera rétablie.'}
            </Text>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{
            disabled: synchronisationEnCours || !enAttente,
          }}
          disabled={synchronisationEnCours || !enAttente}
          onPress={() => void sync()}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: colors.header },
            (synchronisationEnCours || !enAttente) && styles.disabledButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>
            {synchronisationEnCours
              ? 'Synchronisation…'
              : conflit || erreur
                ? 'Réessayer'
                : donneesEnvoyees
                  ? 'Déjà synchronisé'
                  : 'Synchroniser maintenant'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/planning')}
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
            Retour à ma journée
          </Text>
        </Pressable>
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
  topBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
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
  stepBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  stepBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 16,
  },
  stateCard: {
    minHeight: 88,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stateIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stateIconText: {
    fontSize: 22,
    fontWeight: '800',
  },
  stateCopy: {
    flex: 1,
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  stateDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    paddingTop: 15,
    paddingBottom: 5,
  },
  syncItem: {
    minHeight: 76,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  itemIconText: {
    fontSize: 18,
    fontWeight: '800',
  },
  itemText: {
    flex: 1,
    paddingRight: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  itemDescription: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  itemStatus: {
    fontSize: 10,
    fontWeight: '800',
  },
  notice: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginTop: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginTop: 10,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  disabledButton: {
    opacity: 0.55,
  },
});