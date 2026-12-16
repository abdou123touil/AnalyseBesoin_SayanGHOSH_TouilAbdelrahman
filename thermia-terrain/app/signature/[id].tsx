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
import {
    Redirect,
    Stack,
    router,
    useLocalSearchParams,
} from 'expo-router';
import SignaturePad from '@/components/SignaturePad';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function SignatureScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, ready, change } = useVisits();
    const { colors } = useTheme();
    const [signatureEnCours, setSignatureEnCours] = useState(false);
    const visit = data?.visits.find(item => item.id === id);

    const [nomSignataire, setNomSignataire] = useState('');
    const [signatureEnregistree, setSignatureEnregistree] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!visit) return;

        setNomSignataire(visit.client ?? '');
        setSignatureEnregistree(Boolean(visit.signature));
    }, [visit?.id]);

    async function enregistrerSignature(signature: string) {
        if (!visit) {
            Alert.alert(
                'Intervention introuvable',
                'Retourne à la liste et réessaie.',
            );
            return;
        }

        if (saving) return;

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

            Alert.alert(
                'Signature enregistrée',
                'La signature est conservée sur le téléphone et sera synchronisée dès que possible.',
            );
        } catch (error) {
            Alert.alert(
                'Enregistrement impossible',
                error instanceof Error ? error.message : 'Réessaie.',
            );
        } finally {
            setSaving(false);
        }
    }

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
                    Chargement de la signature…
                </Text>
            </View>
        );
    }

    if (!data?.token) {
        return <Redirect href="/" />;
    }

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

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />

            <ScrollView
                style={[styles.screen, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                scrollEnabled={!signatureEnCours}
            >
                <View style={styles.topBar}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Retour aux photos"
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
                        Signature client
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
                        ÉTAPE 3 SUR 3 · {visit.id}
                    </Text>
                </View>

                <Text style={[styles.title, { color: colors.text }]}>
                    Faire signer le client
                </Text>

                <Text style={[styles.subtitle, { color: colors.muted }]}>
                    Saisis le nom du signataire, puis fais signer le client dans la zone.
                </Text>

                <View
                    style={[
                        styles.signerCard,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                >
                    <Text style={[styles.label, { color: colors.text }]}>
                        Nom du signataire
                    </Text>

                    <TextInput
                        accessibilityLabel="Nom du signataire"
                        value={nomSignataire}
                        onChangeText={setNomSignataire}
                        placeholder="Nom et prénom"
                        placeholderTextColor={colors.muted}
                        autoCapitalize="words"
                        style={[
                            styles.input,
                            {
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                                color: colors.text,
                            },
                        ]}
                    />

                    <Text style={[styles.signerHint, { color: colors.muted }]}>
                        Client prévu : {visit.client}
                    </Text>
                </View>

                <View style={styles.signatureHeading}>
                    <View>
                        <Text style={[styles.sectionTitle, { color: colors.text }]}>
                            Signature
                        </Text>
                        <Text style={[styles.sectionHint, { color: colors.muted }]}>
                            Demande au client de signer dans le cadre.
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.signatureState,
                            {
                                backgroundColor: signatureEnregistree
                                    ? colors.surfaceAlt
                                    : colors.surface,
                                borderColor: colors.border,
                            },
                        ]}
                    >
                        <Text
                            style={[
                                styles.signatureStateText,
                                {
                                    color: signatureEnregistree
                                        ? colors.primary
                                        : colors.muted,
                                },
                            ]}
                        >
                            {signatureEnregistree ? 'Enregistrée' : 'À signer'}
                        </Text>
                    </View>
                </View>

                <View
                    style={[
                        styles.signatureArea,
                        {
                            backgroundColor: '#FFFFFF',
                            borderColor: colors.border,
                        },
                    ]}
                >
                    <SignaturePad
                        onBegin={() => setSignatureEnCours(true)}
                        onEnd={() => setSignatureEnCours(false)}
                        onSave={enregistrerSignature}
                        onEmpty={() =>
                            Alert.alert(
                                'Signature vide',
                                'Demande au client de signer dans la zone.',
                            )
                        }
                    />
                </View>

                <View
                    style={[
                        styles.helperCard,
                        { backgroundColor: colors.surfaceAlt },
                    ]}
                >
                    <Text style={[styles.helperText, { color: colors.text }]}>
                        {saving
                            ? 'Enregistrement de la signature…'
                            : 'La signature est sauvegardée sur cet appareil. Elle sera synchronisée avec le serveur dès que la connexion sera disponible.'}
                    </Text>
                </View>

                {signatureEnregistree && (
                    <View
                        accessibilityLiveRegion="polite"
                        style={[
                            styles.successMessage,
                            {
                                backgroundColor: colors.surfaceAlt,
                                borderColor: colors.border,
                            },
                        ]}
                    >
                        <Text style={[styles.successText, { color: colors.primary }]}>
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
                                params: { id: visit.id },
                            })
                        }
                        style={({ pressed }) => [
                            styles.primaryButton,
                            { backgroundColor: colors.header },
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.primaryButtonText}>
                            Continuer · Récapitulatif →
                        </Text>
                    </Pressable>
                )}

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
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
                        Retour aux photos
                    </Text>
                </Pressable>

                <Text style={[styles.footer, { color: colors.muted }]}>
                    Intervention {visit.id}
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
        fontSize: 28,
        lineHeight: 34,
        fontWeight: '800',
    },
    subtitle: {
        fontSize: 15,
        lineHeight: 22,
        marginTop: 7,
        marginBottom: 18,
    },
    signerCard: {
        borderWidth: 1,
        borderRadius: 18,
        padding: 15,
        marginBottom: 21,
    },
    label: {
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 8,
    },
    input: {
        minHeight: 50,
        borderWidth: 1,
        borderRadius: 13,
        paddingHorizontal: 13,
        fontSize: 16,
    },
    signerHint: {
        fontSize: 12,
        marginTop: 8,
    },
    signatureHeading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
    },
    sectionHint: {
        fontSize: 13,
        marginTop: 3,
    },
    signatureState: {
        minHeight: 36,
        borderWidth: 1,
        borderRadius: 18,
        paddingHorizontal: 11,
        justifyContent: 'center',
    },
    signatureStateText: {
        fontSize: 12,
        fontWeight: '800',
    },
    signatureArea: {
        minHeight: 300,
        borderWidth: 1,
        borderRadius: 18,
        padding: 8,
        overflow: 'hidden',
    },
    helperCard: {
        borderRadius: 14,
        padding: 13,
        marginTop: 12,
    },
    helperText: {
        fontSize: 13,
        lineHeight: 19,
    },
    successMessage: {
        minHeight: 48,
        borderWidth: 1,
        borderRadius: 14,
        justifyContent: 'center',
        paddingHorizontal: 14,
        marginTop: 12,
    },
    successText: {
        fontSize: 14,
        fontWeight: '800',
    },
    primaryButton: {
        minHeight: 54,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 14,
        marginTop: 12,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
        textAlign: 'center',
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
    footer: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 16,
    },
});