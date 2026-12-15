import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

export default function SignatureScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [nomSignataire, setNomSignataire] = useState('Claire Martin');
    const [signatureEnregistree, setSignatureEnregistree] = useState(false);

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
                    Le client signe dans la zone prévue sur le téléphone.
                </Text>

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
                    {signatureEnregistree ? (
                        <>
                            <Text style={styles.signatureDemo}>Signature enregistrée</Text>
                            <View style={styles.signatureLine} />
                        </>
                    ) : (
                        <>
                            <Text style={styles.signaturePlaceholder}>✍</Text>
                            <Text style={styles.signatureHint}>
                                Zone de signature du client
                            </Text>
                            <View style={styles.signatureLine} />
                        </>
                    )}
                </View>

                <Text style={styles.helper}>
                    La signature tactile sera activée dans une prochaine étape.
                </Text>

                {signatureEnregistree && (
                    <View style={styles.successMessage}>
                        <Text style={styles.successText}>✓ Signature enregistrée</Text>
                    </View>
                )}

                <Pressable
                    accessibilityRole="button"
                    onPress={() => setSignatureEnregistree(true)}
                    style={({ pressed }) => [
                        styles.primaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.primaryButtonText}>
                        Enregistrer la signature (démo)
                    </Text>
                </Pressable>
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

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondaryButtonText}>
                        Retour aux photos
                    </Text>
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
    continueButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        borderColor: '#256342',
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
    continueButtonText: {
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
        marginBottom: 22,
    },
    field: {
        marginBottom: 20,
    },
    label: {
        color: '#26352D',
        fontSize: 13,
        fontWeight: '750',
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
        height: 230,
        backgroundColor: '#FFFFFF',
        borderColor: '#9EAEA1',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
    },
    signaturePlaceholder: {
        color: '#7C9381',
        fontSize: 36,
    },
    signatureHint: {
        color: '#65736A',
        fontSize: 14,
        marginTop: 8,
    },
    signatureDemo: {
        color: '#256342',
        fontSize: 18,
        fontWeight: '700',
        fontStyle: 'italic',
    },
    signatureLine: {
        position: 'absolute',
        left: 22,
        right: 22,
        bottom: 40,
        height: 1,
        backgroundColor: '#CFD8D0',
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
    primaryButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 22,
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