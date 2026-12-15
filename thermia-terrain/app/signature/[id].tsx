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
import SignaturePad from '@/components/SignaturePad';
import { useVisits } from '@/services/store';

export default function SignatureScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, change } = useVisits();
    const visit = data?.visits.find(item => item.id === id);

    const [nomSignataire, setNomSignataire] = useState(visit?.client ?? '');
    const [signatureEnregistree, setSignatureEnregistree] = useState(
        Boolean(visit?.signature),
    );
    const [saving, setSaving] = useState(false);

    async function enregistrerSignature(signature: string) {
        if (!visit) {
            Alert.alert('Intervention introuvable', 'Retourne à la liste et réessaie.');
            return;
        }

        if (!nomSignataire.trim()) {
            Alert.alert(
                'Nom manquant',
                'Saisis le nom du signataire avant d’enregistrer.',
            );
            return;
        }

        try {
            setSaving(true);
            await change(visit.id, () => ({ signature }));
            setSignatureEnregistree(true);
        } catch (error) {
            Alert.alert(
                'Enregistrement impossible',
                error instanceof Error ? error.message : 'Réessaie.',
            );
        } finally {
            setSaving(false);
        }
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
                        accessibilityLabel="Retour aux photos"
                        onPress={() => router.back()}
                        style={({ pressed }) => [
                            styles.backButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.backButtonText}>‹</Text>
                    </Pressable>

                    <Text style={styles.topBarTitle}>Signature client</Text>
                    <View style={styles.topBarSpacer} />
                </View>

                <Text style={styles.eyebrow}>ÉTAPE 3 SUR 3 · {id}</Text>
                <Text style={styles.title}>Faire signer le client</Text>
                <Text style={styles.subtitle}>
                    Le client signe dans la zone, puis appuie sur « Enregistrer ».
                </Text>

                {!visit ? (
                    <View style={styles.warningMessage}>
                        <Text style={styles.warningText}>
                            Intervention introuvable. Retourne à la liste des interventions.
                        </Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.field}>
                            <Text style={styles.label}>Nom du signataire</Text>
                            <TextInput
                                accessibilityLabel="Nom du signataire"
                                value={nomSignataire}
                                onChangeText={setNomSignataire}
                                placeholder="Nom et prénom"
                                placeholderTextColor="#87938A"
                                style={styles.input}
                            />
                        </View>

                        <Text style={styles.label}>Signature</Text>

                        <View style={styles.signatureArea}>
                            <SignaturePad
                                onSave={enregistrerSignature}
                                onEmpty={() =>
                                    Alert.alert(
                                        'Signature vide',
                                        'Demande au client de signer dans la zone.',
                                    )
                                }
                            />
                        </View>
                        <Pressable
                            accessibilityRole="button"
                            disabled={saving}
                            onPress={() => {
                                Alert.alert(
                                    'Conseil',
                                    'Signe dans la zone, puis utilise le bouton Enregistrer du pavé de signature.',
                                );
                            }}
                            style={({ pressed }) => [
                                styles.primaryButton,
                                pressed && styles.pressed,
                                saving && styles.disabledButton,
                            ]}
                        >
                            <Text style={styles.primaryButtonText}>
                                {saving ? 'Enregistrement…' : 'Enregistrer la signature'}
                            </Text>
                        </Pressable>
                        <Text style={styles.helper}>
                            {saving
                                ? 'Enregistrement de la signature…'
                                : 'La signature est enregistrée sur le téléphone. Elle sera synchronisée avec l’API dès que possible.'}
                        </Text>

                        {signatureEnregistree && (
                            <View style={styles.successMessage}>
                                <Text style={styles.successText}>
                                    ✓ Signature enregistrée
                                </Text>
                            </View>
                        )}

                        {signatureEnregistree && (
                            <Pressable
                                accessibilityRole="button"
                                onPress={() =>
                                    router.push({
                                        pathname: '/recapitulatif/[id]',
                                        params: { id },
                                    })
                                }
                                style={({ pressed }) => [
                                    styles.continueButton,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text style={styles.continueButtonText}>
                                    Continuer · Récapitulatif →
                                </Text>
                            </Pressable>
                        )}
                    </>
                )}

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondaryButtonText}>Retour aux photos</Text>
                </Pressable>

                <Text style={styles.footer}>
                    Intervention {id} · Données de démonstration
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
        marginBottom: 22,
    },
    field: {
        marginBottom: 20,
    },
    label: {
        color: '#26352D',
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 7,
    },
    input: {
        minHeight: 50,
        backgroundColor: '#FFFFFF',
        borderColor: '#CBD6CD',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 13,
        color: '#17251E',
        fontSize: 15,
    },
    signatureArea: {
        minHeight: 330,
        backgroundColor: '#FFFFFF',
        borderColor: '#9EAEA1',
        borderWidth: 1.5,
        borderRadius: 15,
        padding: 8,
        overflow: 'hidden',
    },
    helper: {
        color: '#65736A',
        fontSize: 12,
        lineHeight: 17,
        marginTop: 7,
    },
    successMessage: {
        minHeight: 46,
        borderRadius: 12,
        backgroundColor: '#E5F3E9',
        justifyContent: 'center',
        paddingHorizontal: 13,
        marginTop: 16,
    },
    successText: {
        color: '#22623E',
        fontSize: 13,
        fontWeight: '800',
    },
    warningMessage: {
        borderRadius: 12,
        backgroundColor: '#FFF2D6',
        padding: 14,
        marginTop: 12,
    },
    warningText: {
        color: '#664B12',
        fontSize: 14,
        lineHeight: 20,
    },
    continueButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
    },
    continueButtonText: {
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
        marginTop: 10,
    },
    secondaryButtonText: {
        color: '#256342',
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