import { useState } from 'react';
import {
    Alert,
    Linking,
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
import type { Status } from '@/services/model';
import { useVisits } from '@/services/store';



function StatusBadge({ status }: { status: Status }) {
    return (
        <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>{status}</Text>
        </View>
    );
}

function ActionButton({
    label,
    secondary = false,
    onPress,
}: {
    label: string;
    secondary?: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [
                styles.actionButton,
                secondary && styles.secondaryButton,
                pressed && styles.buttonPressed,
            ]}
        >
            <Text
                style={[
                    styles.actionButtonText,
                    secondary && styles.secondaryButtonText,
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export default function InterventionScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, ready, state, change } = useVisits();
    const [busy, setBusy] = useState(false);

    if (!ready) {
        return (
            <View style={styles.screen}>
                <Text style={styles.bodyText}>Chargement de l’intervention…</Text>
            </View>
        );
    }

    if (!data) {
        return <Redirect href="/" />;
    }

    const visit = data.visits.find((item) => item.id === id);

    if (!visit) {
        return (
            <View style={styles.screen}>
                <Text style={styles.title}>Intervention introuvable</Text>
                <ActionButton
                    label="Retour au planning"
                    onPress={() => router.replace('/planning')}
                />
            </View>
        );
    }

    async function updateStatus(nextStatus: Status) {
        if (busy) return;

        setBusy(true);

        try {
            const maintenant = new Date().toISOString();

            await change(visit.id, () => ({
                status: nextStatus,
                statusAt: maintenant,
                ...(nextStatus === 'En route'
                    ? { smsSimulatedAt: maintenant }
                    : {}),
            }));

            if (nextStatus === 'En route') {
                Alert.alert(
                    'Notification simulée',
                    'Le client aurait été informé que le technicien est en route. Aucun vrai SMS n’a été envoyé.',
                );
            }
        } catch (problem) {
            Alert.alert(
                'Mise à jour impossible',
                problem instanceof Error
                    ? problem.message
                    : 'Réessaie dans un instant.',
            );
        } finally {
            setBusy(false);
        }
    }
    function signalerClientAbsent() {
        Alert.alert(
            'Signaler le client absent ?',
            'L’intervention sera marquée comme client absent.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer l’absence',
                    style: 'destructive',
                    onPress: () => void updateStatus('Client absent'),
                },
            ],
        );
    }
    async function appelerClient() {
        const telephone = visit.clientPhone?.replace(/[^\d+]/g, '');

        if (!telephone) {
            Alert.alert('Numéro manquant', 'Aucun numéro de téléphone n’est enregistré.');
            return;
        }

        try {
            await Linking.openURL(`tel:${telephone}`);
        } catch {
            Alert.alert('Appel impossible', 'Le téléphone ne peut pas ouvrir le composeur.');
        }
    }

    async function ouvrirItineraire() {
        const destination = encodeURIComponent(visit.address);
        const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;

        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert('Itinéraire impossible', 'Aucune application de cartes n’a pu s’ouvrir.');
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
                        accessibilityLabel="Retour au planning"
                        onPress={() => router.back()}
                        style={({ pressed }) => [
                            styles.backButton,
                            pressed && styles.buttonPressed,
                        ]}
                    >
                        <Text style={styles.backButtonText}>‹</Text>
                    </Pressable>

                    <Text style={styles.topBarTitle}>Fiche intervention</Text>
                    <View style={styles.topBarSpacer} />
                </View>

                <Text style={styles.eyebrow}>
                    INTERVENTION · {visit.time}
                </Text>
                <Text style={styles.title}>{visit.job}</Text>
                <Text style={styles.reference}>Réf. {visit.id}</Text>

                <View style={styles.statusRow}>
                    <Text style={styles.sectionLabel}>STATUT</Text>
                    <StatusBadge status={visit.status} />
                </View>
                {visit.smsSimulatedAt && (
                    <View style={styles.smsNotice}>
                        <Text style={styles.smsNoticeTitle}>
                            Notification client simulée
                        </Text>
                        <Text style={styles.smsNoticeText}>
                            Le client aurait été informé de ton départ le{' '}
                            {new Date(
                                visit.smsSimulatedAt.replace(' ', 'T'),
                            ).toLocaleString('fr-FR')}. Aucun SMS réel n’a été envoyé.
                        </Text>
                    </View>
                )}
                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>CLIENT ET ADRESSE</Text>
                    <Text style={styles.cardTitle}>{visit.client}</Text>
                    <Text style={styles.bodyText}>{visit.address}</Text>
                    <ActionButton
                        label="Appeler le client"
                        secondary
                        onPress={() => void appelerClient()}
                    />

                    <ActionButton
                        label="Ouvrir l’itinéraire"
                        onPress={() => void ouvrirItineraire()}
                    />
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>À RÉALISER</Text>
                    <Text style={styles.cardTitle}>{visit.job}</Text>

                    <View style={styles.divider} />

                    <Text style={styles.sectionLabel}>CONSIGNES</Text>
                    <Text style={styles.bodyText}>{visit.access}</Text>
                </View>

                <View style={styles.actions}>
                    {visit.status === 'Planifiée' && (
                        <ActionButton
                            label={busy ? 'Enregistrement…' : 'Démarrer · En route'}
                            onPress={() => void updateStatus('En route')}
                        />
                    )}

                    {visit.status === 'En route' && (
                        <>
                            <ActionButton
                                label={busy ? 'Enregistrement…' : 'Marquer « Sur place »'}
                                onPress={() => void updateStatus('Sur place')}
                            />
                            <ActionButton
                                label="Signaler le client absent"
                                secondary
                                onPress={signalerClientAbsent}
                            />
                        </>
                    )}

                    {visit.status === 'Sur place' && (
                        <>
                            <ActionButton
                                label="Saisir le compte rendu"
                                secondary
                                onPress={() =>
                                    router.push({
                                        pathname: '/compte-rendu/[id]',
                                        params: { id: visit.id },
                                    })
                                }
                            />
                            <ActionButton
                                label="Signaler le client absent"
                                onPress={signalerClientAbsent}
                            />
                        </>
                    )}

                    {(visit.status === 'Terminée' ||
                        visit.status === 'Client absent') && (
                            <Text style={styles.footer}>
                                Cette intervention est terminée.
                            </Text>
                        )}
                </View>

                <Text style={styles.footer}>Synchronisation · {state}</Text>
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
        fontWeight: '750',
    },
    topBarSpacer: {
        width: 48,
    },
    eyebrow: {
        color: '#65736A',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 1.1,
    },
    title: {
        color: '#17251E',
        fontSize: 27,
        lineHeight: 33,
        fontWeight: '800',
        marginTop: 5,
    },
    reference: {
        color: '#65736A',
        fontSize: 13,
        marginTop: 5,
        marginBottom: 17,
    },
    statusRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    statusBadge: {
        minHeight: 36,
        borderRadius: 18,
        backgroundColor: '#EFF3EF',
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#697C6E',
        marginRight: 7,
    },
    statusText: {
        color: '#394A40',
        fontSize: 12,
        fontWeight: '800',
    },
    sectionLabel: {
        color: '#65736A',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE4DD',
        borderWidth: 1,
        borderRadius: 17,
        padding: 16,
        marginBottom: 12,
    },
    cardTitle: {
        color: '#17251E',
        fontSize: 16,
        fontWeight: '750',
        marginTop: 10,
        marginBottom: 5,
    },
    bodyText: {
        color: '#536158',
        fontSize: 14,
        lineHeight: 21,
        marginTop: 3,
    },
    cardActions: {
        flexDirection: 'row',
        marginTop: 12,
    },
    smallAction: {
        minHeight: 48,
        borderColor: '#256342',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 13,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    smallActionText: {
        color: '#256342',
        fontSize: 13,
        fontWeight: '750',
    },
    divider: {
        height: 1,
        backgroundColor: '#E8EDE8',
        marginVertical: 14,
    },
    duration: {
        color: '#65736A',
        fontSize: 13,
        marginTop: 14,
    },
    actions: {
        marginTop: 6,
    },
    actionButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
        paddingHorizontal: 16,
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
    },
    secondaryButton: {
        backgroundColor: '#FFFFFF',
        borderColor: '#256342',
        borderWidth: 1.5,
    },
    secondaryButtonText: {
        color: '#256342',
    },
    buttonPressed: {
        opacity: 0.75,
    },
    footer: {
        color: '#65736A',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 8,
    },
    smsNotice: {
        backgroundColor: '#E5F3E9',
        borderColor: '#B8D7C2',
        borderWidth: 1,
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
    },
    smsNoticeTitle: {
        color: '#22623E',
        fontSize: 13,
        fontWeight: '800',
    },
    smsNoticeText: {
        color: '#42534A',
        fontSize: 12,
        lineHeight: 18,
        marginTop: 4,
    },
});