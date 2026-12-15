import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function RecapitulatifScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour à la signature"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Avant clôture</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <Text style={styles.eyebrow}>DERNIÈRE ÉTAPE · {id}</Text>
        <Text style={styles.title}>Récapitulatif</Text>
        <Text style={styles.subtitle}>
          Vérifie les informations avant de terminer l’intervention.
        </Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Intervention</Text>
          <SummaryRow label="Mission" value="Entretien chaudière" />
          <SummaryRow label="Client" value="Mme Martin" />
          <SummaryRow label="Adresse" value="12 rue des Lilas" />
          <SummaryRow label="Statut" value="Sur place" />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Bon d’intervention</Text>
          <SummaryRow label="Compte rendu" value="À vérifier" />
          <SummaryRow label="Pièces utilisées" value="1 pièce" />
          <SummaryRow label="Photos" value="À vérifier" />
          <SummaryRow label="Signature" value="Enregistrée" />
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Avant de terminer</Text>
          <Text style={styles.noticeText}>
            Après confirmation, l’intervention sera marquée comme terminée.
            Les données seront synchronisées avec le bureau.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: '/compte-rendu/[id]',
              params: { id },
            })
          }
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryButtonText}>
            Modifier le compte rendu
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: '/synchronisation/[id]',
              params: { id },
            })
          }
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>
            Confirmer et terminer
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
    fontSize: 28,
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
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#17251E',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryRow: {
    minHeight: 42,
    borderBottomColor: '#E8EDE8',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: {
    color: '#65736A',
    fontSize: 13,
    flex: 1,
  },
  rowValue: {
    color: '#26352D',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },
  notice: {
    backgroundColor: '#FFF2D8',
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
    marginBottom: 14,
  },
  noticeTitle: {
    color: '#744808',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  noticeText: {
    color: '#744808',
    fontSize: 12,
    lineHeight: 18,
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
    fontSize: 15,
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
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});