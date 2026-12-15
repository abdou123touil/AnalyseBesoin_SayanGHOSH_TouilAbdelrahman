import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';
import { useThemedStyles } from '@/services/useThemedStyles';

type Piece = {
  id: string;
  designation: string;
  quantite: string;
};

export default function CompteRenduScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, change } = useVisits();
  const { colors } = useTheme();
  const themedStyles = useThemedStyles(styles);

  const intervention = data?.visits.find(visit => visit.id === id);

  const [compteRendu, setCompteRendu] = useState('');
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!intervention) return;

    setCompteRendu(intervention.report ?? '');
    setPieces(
      intervention.parts.map((piece, index) => ({
        id: `piece-${index}`,
        designation: piece.name,
        quantite: String(piece.quantity),
      })),
    );
  }, [intervention?.id]);

  function ajouterPiece() {
    setPieces(piecesActuelles => [
      ...piecesActuelles,
      {
        id: `piece-${Date.now()}`,
        designation: '',
        quantite: '1',
      },
    ]);
  }

  function supprimerPiece(pieceId: string) {
    setPieces(piecesActuelles =>
      piecesActuelles.filter(piece => piece.id !== pieceId),
    );
  }

  function modifierPiece(
    pieceId: string,
    champ: 'designation' | 'quantite',
    valeur: string,
  ) {
    setPieces(piecesActuelles =>
      piecesActuelles.map(piece =>
        piece.id === pieceId ? { ...piece, [champ]: valeur } : piece,
      ),
    );
  }

  async function enregistrer(): Promise<boolean> {
    if (!intervention || saving) return false;

    const piecesAvecNom = pieces.filter(
      piece => piece.designation.trim() !== '',
    );

    const quantiteInvalide = piecesAvecNom.some(piece => {
      const quantite = Number(piece.quantite);
      return !Number.isInteger(quantite) || quantite <= 0;
    });

    if (quantiteInvalide) {
      Alert.alert(
        'Quantité invalide',
        'Saisis une quantité entière supérieure à zéro pour chaque pièce.',
      );
      return false;
    }

    setSaving(true);

    try {
      await change(intervention.id, () => ({
        report: compteRendu.trim(),
        parts: piecesAvecNom.map(piece => ({
          name: piece.designation.trim(),
          quantity: Number(piece.quantite),
        })),
      }));

      return true;
    } catch (problem) {
      Alert.alert(
        'Enregistrement impossible',
        problem instanceof Error
          ? problem.message
          : 'Réessaie dans un instant.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <View style={themedStyles.loadingScreen}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={themedStyles.loadingText}>Chargement de l’intervention…</Text>
      </View>
    );
  }

  if (!intervention) {
    return (
      <View style={themedStyles.screen}>
        <Text style={themedStyles.title}>Intervention introuvable</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={themedStyles.saveButton}
        >
          <Text style={themedStyles.saveButtonText}>Retour</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        style={themedStyles.screen}
        contentContainerStyle={themedStyles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={themedStyles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour à la fiche intervention"
            onPress={() => router.back()}
            style={({ pressed }) => [
              themedStyles.backButton,
              pressed && themedStyles.pressed,
            ]}
          >
            <Text style={themedStyles.backButtonText}>‹</Text>
          </Pressable>

          <Text style={themedStyles.topBarTitle}>Compte rendu</Text>
          <View style={themedStyles.topBarSpacer} />
        </View>

        <View style={themedStyles.stepBadge}>
          <Text style={themedStyles.stepBadgeText}>
            ÉTAPE 1 SUR 3 · {intervention.id}
          </Text>
        </View>

        <Text style={themedStyles.title}>Travaux réalisés</Text>
        <Text style={themedStyles.subtitle}>
          Décris les opérations effectuées pendant l’intervention.
        </Text>

        <View style={themedStyles.field}>
          <Text style={themedStyles.label}>Compte rendu</Text>

          <TextInput
            accessibilityLabel="Compte rendu des travaux"
            multiline
            textAlignVertical="top"
            value={compteRendu}
            onChangeText={setCompteRendu}
            placeholder="Ex. Nettoyage du brûleur et contrôle de sécurité…"
            placeholderTextColor={colors.muted}
            style={themedStyles.textArea}
          />

          <Text style={themedStyles.helper}>
            Le texte et les pièces seront enregistrés avec l’intervention.
          </Text>
        </View>

        <View style={themedStyles.partsHeader}>
          <View style={themedStyles.partsHeadingText}>
            <Text style={themedStyles.sectionTitle}>Pièces utilisées</Text>
            <Text style={themedStyles.helper}>
              Ajoute les pièces remplacées.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={ajouterPiece}
            style={({ pressed }) => [
              themedStyles.addButton,
              pressed && themedStyles.pressed,
            ]}
          >
            <Text style={themedStyles.addButtonText}>＋ Ajouter</Text>
          </Pressable>
        </View>

        {pieces.map((piece, index) => (
          <View key={piece.id} style={themedStyles.pieceCard}>
            <View style={themedStyles.pieceHeader}>
              <Text style={themedStyles.pieceNumber}>PIÈCE {index + 1}</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Supprimer la pièce ${index + 1}`}
                onPress={() => supprimerPiece(piece.id)}
                hitSlop={8}
              >
                <Text style={themedStyles.removePieceText}>Supprimer</Text>
              </Pressable>
            </View>

            <TextInput
              accessibilityLabel={`Désignation de la pièce ${index + 1}`}
              value={piece.designation}
              onChangeText={valeur =>
                modifierPiece(piece.id, 'designation', valeur)
              }
              placeholder="Nom de la pièce"
              placeholderTextColor={colors.muted}
              style={themedStyles.input}
            />

            <Text style={themedStyles.quantityLabel}>Quantité</Text>

            <TextInput
              accessibilityLabel={`Quantité de la pièce ${index + 1}`}
              value={piece.quantite}
              onChangeText={valeur =>
                modifierPiece(piece.id, 'quantite', valeur)
              }
              keyboardType="number-pad"
              placeholder="1"
              placeholderTextColor={colors.muted}
              style={themedStyles.input}
            />
          </View>
        ))}

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={async () => {
            const ok = await enregistrer();

            if (ok) {
              router.push({
                pathname: '/photos/[id]',
                params: { id: intervention.id },
              });
            }
          }}
          style={({ pressed }) => [
            themedStyles.saveButton,
            pressed && themedStyles.pressed,
            saving && themedStyles.disabledButton,
          ]}
        >
          <Text style={themedStyles.saveButtonText}>
            {saving ? 'Enregistrement…' : 'Continuer · Photos →'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={async () => {
            const ok = await enregistrer();
            if (ok) router.back();
          }}
          style={({ pressed }) => [
            themedStyles.secondarySaveButton,
            pressed && themedStyles.pressed,
            saving && themedStyles.disabledButton,
          ]}
        >
          <Text style={themedStyles.secondarySaveButtonText}>
            Enregistrer et revenir
          </Text>
        </Pressable>

        <Text style={themedStyles.footer}>
          Les modifications en attente seront synchronisées au retour du réseau.
        </Text>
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
    backgroundColor: '#F4F6F2',
    padding: 24,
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
    marginBottom: 22,
  },
  field: {
    marginBottom: 26,
  },
  label: {
    color: '#26352D',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  textArea: {
    minHeight: 148,
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD6CD',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    color: '#17251E',
    fontSize: 16,
    lineHeight: 23,
  },
  helper: {
    color: '#65736A',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  partsHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  partsHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    color: '#17251E',
    fontSize: 18,
    fontWeight: '800',
  },
  addButton: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F2EB',
  },
  addButtonText: {
    color: '#256342',
    fontSize: 14,
    fontWeight: '800',
  },
  pieceCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE4DD',
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  pieceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pieceNumber: {
    color: '#65736A',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  removePieceText: {
    minHeight: 32,
    color: '#8A2519',
    fontSize: 13,
    fontWeight: '700',
    textAlignVertical: 'center',
  },
  input: {
    minHeight: 50,
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD6CD',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 13,
    color: '#17251E',
    fontSize: 16,
  },
  quantityLabel: {
    color: '#26352D',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 13,
    marginBottom: 8,
  },
  saveButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: '#256342',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingHorizontal: 16,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondarySaveButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderColor: '#256342',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondarySaveButtonText: {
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
  footer: {
    color: '#65736A',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 18,
  },
});