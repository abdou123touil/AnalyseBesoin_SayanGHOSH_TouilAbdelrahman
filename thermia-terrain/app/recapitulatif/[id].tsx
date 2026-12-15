import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';
import { useThemedStyles } from '@/services/useThemedStyles';

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const themedStyles = useThemedStyles(styles);

  return (
    <View style={themedStyles.summaryRow}>
      <Text style={themedStyles.rowLabel}>{label}</Text>
      <Text style={themedStyles.rowValue}>{value}</Text>
    </View>
  );
}

export default function RecapitulatifScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, change } = useVisits();
  const { colors } = useTheme();
  const themedStyles = useThemedStyles(styles);
  const [closing, setClosing] = useState(false);

  const visit = data?.visits.find(item => item.id === id);

  async function confirmerCloture() {
    if (!visit || closing) {
      if (!visit) {
        Alert.alert(
          'Intervention introuvable',
          'Retourne à la liste et réessaie.',
        );
      }
      return;
    }

    if (!visit.report.trim()) {
      Alert.alert(
        'Compte rendu manquant',
        'Ajoute un compte rendu avant de clôturer l’intervention.',
      );
      return;
    }

    if (!visit.signature) {
      Alert.alert(
        'Signature manquante',
        'Fais signer le client avant de clôturer l’intervention.',
      );
      return;
    }

    try {
      setClosing(true);

      await change(visit.id, () => ({
        status: 'Terminée',
        statusAt: new Date().toISOString(),
      }));

      router.push({
        pathname: '/synchronisation/[id]',
        params: { id: visit.id },
      });
    } catch (error) {
      Alert.alert(
        'Clôture impossible',
        error instanceof Error ? error.message : 'Réessaie.',
      );
    } finally {
      setClosing(false);
    }
  }

  if (!ready) {
    return (
      <View style={themedStyles.loadingScreen}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={themedStyles.loadingText}>
          Chargement du récapitulatif…
        </Text>
      </View>
    );
  }

  if (!visit) {
    return (
      <View style={themedStyles.screen}>
        <Text style={themedStyles.title}>Intervention introuvable</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/planning')}
          style={themedStyles.primaryButton}
        >
          <Text style={themedStyles.primaryButtonText}>
            Retour au planning
          </Text>
        </Pressable>
      </View>
    );
  }

  const rapportRenseigne = Boolean(visit.report.trim());
  const signatureEnregistree = Boolean(visit.signature);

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
            accessibilityLabel="Retour à la signature"
            onPress={() => router.back()}
            style={({ pressed }) => [
              themedStyles.backButton,
              pressed && themedStyles.pressed,
            ]}
          >
            <Text style={themedStyles.backButtonText}>‹</Text>
          </Pressable>

          <Text style={themedStyles.topBarTitle}>Avant clôture</Text>
          <View style={themedStyles.topBarSpacer} />
        </View>

        <View style={themedStyles.stepBadge}>
          <Text style={themedStyles.stepBadgeText}>
            DERNIÈRE ÉTAPE · {visit.id}
          </Text>
        </View>

        <Text style={themedStyles.title}>Récapitulatif</Text>
        <Text style={themedStyles.subtitle}>
          Vérifie les informations avant de terminer l’intervention.
        </Text>

        <View style={themedStyles.card}>
          <Text style={themedStyles.sectionTitle}>Intervention</Text>

          <SummaryRow label="Mission" value={visit.job || 'Indisponible'} />
          <SummaryRow label="Client" value={visit.client || 'Indisponible'} />
          <SummaryRow label="Adresse" value={visit.address || 'Indisponible'} />
          <SummaryRow label="Statut" value={visit.status || 'Indisponible'} />
        </View>

        <View style={themedStyles.card}>
          <Text style={themedStyles.sectionTitle}>Bon d’intervention</Text>

          <SummaryRow
            label="Compte rendu"
            value={rapportRenseigne ? 'Renseigné' : 'Manquant'}
          />
          <SummaryRow
            label="Pièces utilisées"
            value={`${visit.parts.length} pièce(s)`}
          />
          <SummaryRow
            label="Photos"
            value={`${visit.photos.length} photo(s)`}
          />
          <SummaryRow
            label="Signature"
            value={signatureEnregistree ? 'Enregistrée' : 'Manquante'}
          />
        </View>

        <View style={themedStyles.notice}>
          <Text
            style={[
              themedStyles.noticeTitle,
              { color: colors.text },
            ]}
          >
            Avant de terminer
          </Text>
          <Text
            style={[
              themedStyles.noticeText,
              { color: colors.muted },
            ]}
          >
            Après confirmation, l’intervention sera marquée comme terminée.
            Les données seront synchronisées avec le bureau.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: '/compte-rendu/[id]',
              params: { id: visit.id },
            })
          }
          style={({ pressed }) => [
            themedStyles.secondaryButton,
            pressed && themedStyles.pressed,
          ]}
        >
          <Text style={themedStyles.secondaryButtonText}>
            Modifier le compte rendu
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: closing }}
          disabled={closing}
          onPress={() => void confirmerCloture()}
          style={({ pressed }) => [
            themedStyles.primaryButton,
            pressed && themedStyles.pressed,
            closing && themedStyles.disabledButton,
          ]}
        >
          <Text style={themedStyles.primaryButtonText}>
            {closing ? 'Clôture en cours…' : 'Confirmer et terminer'}
          </Text>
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
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: '#F4F6F2',
  },
  loadingText: {
    color: '#65736A',
    fontSize: 15,
    fontWeight: '600',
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
    borderRadius: 16,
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
  stepBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F2EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  stepBadgeText: {
    color: '#256342',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    color: '#17251E',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    marginTop: 2,
  },
  subtitle: {
    color: '#65736A',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 7,
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#17251E',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 5,
  },
  summaryRow: {
    minHeight: 46,
    borderBottomColor: '#E8EDE8',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    color: '#65736A',
    fontSize: 14,
    flex: 1,
  },
  rowValue: {
    color: '#26352D',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },
  notice: {
    backgroundColor: '#FFF2D8',
    borderRadius: 16,
    padding: 15,
    marginTop: 4,
    marginBottom: 14,
  },
  noticeTitle: {
    color: '#744808',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  noticeText: {
    color: '#744808',
    fontSize: 13,
    lineHeight: 19,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: '#256342',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderColor: '#256342',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: '#256342',
    fontSize: 15,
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