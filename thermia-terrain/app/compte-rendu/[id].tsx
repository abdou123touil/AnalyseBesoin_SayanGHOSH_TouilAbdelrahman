import { useState } from 'react';
import {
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

type Piece = {
    id: string;
    designation: string;
    quantite: string;
};

export default function CompteRenduScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, change } = useVisits();

    const intervention = data?.visits.find((visit) => visit.id === id);

    const [compteRendu, setCompteRendu] = useState(
        intervention?.report ?? '',
    );

    const [pieces, setPieces] = useState<Piece[]>(
        () =>
            intervention?.parts.map((piece, index) => ({
                id: `piece-${index}`,
                designation: piece.name,
                quantite: String(piece.quantity),
            })) ?? [],
    );

    const [saving, setSaving] = useState(false);

    function ajouterPiece() {
        setPieces((piecesActuelles) => [
            ...piecesActuelles,
            {
                id: `piece-${Date.now()}`,
                designation: '',
                quantite: '1',
            },
        ]);
    }

    function modifierPiece(
        pieceId: string,
        champ: 'designation' | 'quantite',
        valeur: string,
    ) {
        setPieces((piecesActuelles) =>
            piecesActuelles.map((piece) =>
                piece.id === pieceId ? { ...piece, [champ]: valeur } : piece,
            ),
        );
    }

    async function enregistrer(): Promise<boolean> {
        if (!intervention || saving) {
            return false;
        }

        const piecesAvecNom = pieces.filter(
            (piece) => piece.designation.trim() !== '',
        );

        const quantiteInvalide = piecesAvecNom.some((piece) => {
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
                parts: piecesAvecNom.map((piece) => ({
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

    if (!intervention) {
        return (
            <View style={styles.screen}>
                <Text style={styles.title}>Intervention introuvable</Text>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={styles.saveButton}
                >
                    <Text style={styles.saveButtonText}>Retour</Text>
                </Pressable>
            </View>
        );
    }

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />

            <ScrollView
                style={styles.screen}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.topBar}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Retour à la fiche intervention"
                        onPress={() => router.back()}
                        style={({ pressed }) => [
                            styles.backButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.backButtonText}>‹</Text>
                    </Pressable>

                    <Text style={styles.topBarTitle}>Compte rendu</Text>
                    <View style={styles.topBarSpacer} />
                </View>

                <Text style={styles.eyebrow}>
                    ÉTAPE 1 SUR 3 · {intervention.id}
                </Text>
                <Text style={styles.title}>Travaux réalisés</Text>
                <Text style={styles.subtitle}>
                    Décris les opérations effectuées pendant l’intervention.
                </Text>

                <View style={styles.field}>
                    <Text style={styles.label}>Compte rendu</Text>
                    <TextInput
                        accessibilityLabel="Compte rendu des travaux"
                        multiline
                        textAlignVertical="top"
                        value={compteRendu}
                        onChangeText={setCompteRendu}
                        placeholder="Ex. Nettoyage du brûleur et contrôle de sécurité…"
                        placeholderTextColor="#87938A"
                        style={styles.textArea}
                    />
                    <Text style={styles.helper}>
                        Le texte et les pièces seront enregistrés avec l’intervention.
                    </Text>
                </View>

                <View style={styles.partsHeader}>
                    <View>
                        <Text style={styles.sectionTitle}>Pièces utilisées</Text>
                        <Text style={styles.helper}>
                            Ajoute les pièces remplacées.
                        </Text>
                    </View>

                    <Pressable
                        accessibilityRole="button"
                        onPress={ajouterPiece}
                        style={({ pressed }) => [
                            styles.addButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.addButtonText}>＋ Ajouter</Text>
                    </Pressable>
                </View>

                {pieces.map((piece, index) => (
                    <View key={piece.id} style={styles.pieceCard}>
                        <Text style={styles.pieceNumber}>
                            PIÈCE {index + 1}
                        </Text>

                        <TextInput
                            accessibilityLabel={`Désignation de la pièce ${index + 1}`}
                            value={piece.designation}
                            onChangeText={(valeur) =>
                                modifierPiece(piece.id, 'designation', valeur)
                            }
                            placeholder="Nom de la pièce"
                            placeholderTextColor="#87938A"
                            style={styles.input}
                        />

                        <Text style={[styles.label, styles.quantityLabel]}>
                            Quantité
                        </Text>
                        <TextInput
                            accessibilityLabel={`Quantité de la pièce ${index + 1}`}
                            value={piece.quantite}
                            onChangeText={(valeur) =>
                                modifierPiece(piece.id, 'quantite', valeur)
                            }
                            keyboardType="number-pad"
                            style={styles.input}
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
                        styles.saveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.saveButtonText}>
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
                        styles.secondarySaveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondarySaveButtonText}>
                        Enregistrer et revenir
                    </Text>
                </Pressable>

                <Text style={styles.footer}>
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
    content: {
        padding: 20,
        paddingTop: 16,
        paddingBottom: 36,
    },
    secondarySaveButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        borderColor: '#256342',
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    secondarySaveButtonText: {
        color: '#256342',
        fontSize: 15,
        fontWeight: '800',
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
        fontSize: 27,
        fontWeight: '800',
        marginTop: 6,
    },
    subtitle: {
        color: '#65736A',
        fontSize: 14,
        lineHeight: 20,
        marginTop: 6,
        marginBottom: 20,
    },
    field: {
        marginBottom: 24,
    },
    label: {
        color: '#26352D',
        fontSize: 13,
        fontWeight: '750',
        marginBottom: 7,
    },
    textArea: {
        minHeight: 140,
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD6CD',
        borderWidth: 1,
        borderRadius: 14,
        padding: 13,
        color: '#17251E',
        fontSize: 15,
        lineHeight: 21,
    },
    helper: {
        color: '#65736A',
        fontSize: 12,
        lineHeight: 17,
        marginTop: 6,
    },
    partsHeader: {
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    sectionTitle: {
        color: '#17251E',
        fontSize: 17,
        fontWeight: '800',
    },
    addButton: {
        minHeight: 48,
        borderRadius: 12,
        paddingHorizontal: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#E8F2EB',
    },
    addButtonText: {
        color: '#256342',
        fontSize: 13,
        fontWeight: '800',
    },
    pieceCard: {
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE4DD',
        borderWidth: 1,
        borderRadius: 15,
        padding: 14,
        marginBottom: 10,
    },
    pieceNumber: {
        color: '#65736A',
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
        marginBottom: 10,
    },
    input: {
        minHeight: 48,
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD6CD',
        borderWidth: 1,
        borderRadius: 11,
        paddingHorizontal: 12,
        color: '#17251E',
        fontSize: 15,
    },
    quantityLabel: {
        marginTop: 12,
    },
    saveButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.75,
    },
    footer: {
        color: '#65736A',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 18,
    },
});