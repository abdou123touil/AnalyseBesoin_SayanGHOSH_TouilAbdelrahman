import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useVisits } from '@/services/store';
import { useState } from 'react';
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
    const { data, change } = useVisits();
    const visit = data?.visits.find(item => item.id === id);
    const [closing, setClosing] = useState(false);

    async function confirmerCloture() {
        if (!visit) {
            Alert.alert('Intervention introuvable', 'Retourne à la liste et réessaie.');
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
                params: { id },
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
                    <SummaryRow label="Mission" value={visit?.job ?? 'Indisponible'} />
                    <SummaryRow label="Client" value={visit?.client ?? 'Indisponible'} />
                    <SummaryRow label="Adresse" value={visit?.address ?? 'Indisponible'} />
                    <SummaryRow label="Statut" value={visit?.status ?? 'Indisponible'} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Bon d’intervention</Text>
                    <SummaryRow
                        label="Compte rendu"
                        value={visit?.report.trim() ? 'Renseigné' : 'Manquant'}
                    />
                    <SummaryRow
                        label="Pièces utilisées"
                        value={`${visit?.parts.length ?? 0} pièce(s)`}
                    />
                    <SummaryRow
                        label="Photos"
                        value={`${visit?.photos.length ?? 0} photo(s)`}
                    />
                    <SummaryRow
                        label="Signature"
                        value={visit?.signature ? 'Enregistrée' : 'Manquante'}
                    />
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
                    onPress={() => void confirmerCloture()}
                    style={({ pressed }) => [
                        styles.primaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.primaryButtonText}>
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