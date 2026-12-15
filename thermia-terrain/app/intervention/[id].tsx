import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

type Status =
    | 'À faire'
    | 'En route'
    | 'Sur place'
    | 'Terminée'
    | 'Client absent';

type InterventionDetail = {
    id: string;
    time: string;
    title: string;
    client: string;
    phone: string;
    address: string;
    city: string;
    equipment: string;
    task: string;
    duration: string;
    instructions: string;
    status: Status;
};

const DEMO_DETAILS: Record<string, InterventionDetail> = {
    'INT-001': {
        id: 'INT-001',
        time: '09:00',
        title: 'Entretien chaudière',
        client: 'Mme Martin',
        phone: '06 12 34 56 78',
        address: '12 rue des Lilas',
        city: '93400 Saint-Ouen',
        equipment: 'Chaudière gaz',
        task: 'Entretien annuel',
        duration: '1 h 30',
        instructions: 'Accès par le portail côté cour. Sonner chez Martin.',
        status: 'À faire',
    },
    'INT-002': {
        id: 'INT-002',
        time: '14:00',
        title: 'Diagnostic pompe à chaleur',
        client: 'M. Bernard',
        phone: '06 98 76 54 32',
        address: '8 avenue Victor Hugo',
        city: '93100 Montreuil',
        equipment: 'Pompe à chaleur',
        task: 'Diagnostic',
        duration: '2 h',
        instructions: 'Contacter le client à l’arrivée.',
        status: 'À faire',
    },
};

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
    const intervention = DEMO_DETAILS[id] ?? DEMO_DETAILS['INT-001'];
    const [status, setStatus] = useState<Status>(intervention.status);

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
                        accessibilityLabel="Retour à la liste"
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
                    INTERVENTION · {intervention.time}
                </Text>
                <Text style={styles.title}>{intervention.title}</Text>
                <Text style={styles.reference}>
                    Réf. {intervention.id}
                </Text>

                <View style={styles.statusRow}>
                    <Text style={styles.sectionLabel}>STATUT</Text>
                    <StatusBadge status={status} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>CLIENT ET ADRESSE</Text>
                    <Text style={styles.cardTitle}>{intervention.client}</Text>
                    <Text style={styles.bodyText}>{intervention.address}</Text>
                    <Text style={styles.bodyText}>{intervention.city}</Text>

                    <View style={styles.cardActions}>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => { }}
                            style={styles.smallAction}
                        >
                            <Text style={styles.smallActionText}>☎  Appeler</Text>
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            onPress={() => { }}
                            style={styles.smallAction}
                        >
                            <Text style={styles.smallActionText}>⌖  Itinéraire</Text>
                        </Pressable>
                    </View>
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>À RÉALISER</Text>
                    <Text style={styles.cardTitle}>{intervention.task}</Text>
                    <Text style={styles.bodyText}>{intervention.equipment}</Text>

                    <View style={styles.divider} />

                    <Text style={styles.sectionLabel}>CONSIGNES</Text>
                    <Text style={styles.bodyText}>
                        {intervention.instructions}
                    </Text>

                    <Text style={styles.duration}>
                        Durée estimée · {intervention.duration}
                    </Text>
                </View>

                <View style={styles.actions}>
                    <ActionButton
                        label="Démarrer · En route"
                        onPress={() => setStatus('En route')}
                    />

                    <ActionButton
                        label="Marquer « Sur place »"
                        secondary
                        onPress={() => setStatus('Sur place')}
                    />
                    <ActionButton
                        label="Saisir le compte rendu"
                        secondary
                        onPress={() =>
                            router.push({
                                pathname: '/compte-rendu/[id]',
                                params: { id: intervention.id },
                            })
                        }
                    />
                </View>

                <Text style={styles.footer}>
                    Les autres actions seront ajoutées dans les prochaines étapes.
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
});