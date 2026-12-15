import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

export default function PhotosScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [photos, setPhotos] = useState<string[]>([]);

    function ajouterVignetteDemo() {
        setPhotos((photosActuelles) => [
            ...photosActuelles,
            `Photo ${photosActuelles.length + 1}`,
        ]);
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
                        accessibilityLabel="Retour au compte rendu"
                        onPress={() => router.back()}
                        style={({ pressed }) => [
                            styles.backButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.backButtonText}>‹</Text>
                    </Pressable>

                    <Text style={styles.topBarTitle}>Photos</Text>
                    <View style={styles.topBarSpacer} />
                </View>

                <Text style={styles.eyebrow}>ÉTAPE 2 SUR 3 · {id}</Text>
                <Text style={styles.title}>Photos du chantier</Text>
                <Text style={styles.subtitle}>
                    Ajoute des photos utiles pour documenter l’intervention.
                </Text>

                <View style={styles.photoGrid}>
                    {photos.map((photo) => (
                        <View key={photo} style={styles.photoTile}>
                            <Text style={styles.photoIcon}>▧</Text>
                            <Text style={styles.photoLabel}>{photo}</Text>
                        </View>
                    ))}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Ajouter une photo de démonstration"
                        onPress={ajouterVignetteDemo}
                        style={({ pressed }) => [
                            styles.addTile,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.addIcon}>＋</Text>
                        <Text style={styles.addLabel}>Ajouter une photo</Text>
                    </Pressable>
                </View>

                <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                        <Text style={styles.infoIconText}>i</Text>
                    </View>
                    <Text style={styles.infoText}>
                        En mode hors ligne, les photos seront conservées sur l’appareil
                        en attendant la synchronisation.
                    </Text>
                </View>

                <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                        router.push({
                            pathname: '/signature/[id]',
                            params: { id },
                        })
                    }
                    style={({ pressed }) => [
                        styles.saveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.saveButtonText}>Continuer · Signature →</Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondaryButtonText}>Retour au compte rendu</Text>
                </Pressable>

                <Text style={styles.footer}>
                    {photos.length} photo(s) · Intervention {id}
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
    photoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    photoTile: {
        width: '48%',
        height: 140,
        borderRadius: 15,
        backgroundColor: '#DDE8DF',
        borderColor: '#CFDBD1',
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    photoIcon: {
        color: '#52705B',
        fontSize: 34,
        fontWeight: '700',
    },
    photoLabel: {
        color: '#405449',
        fontSize: 13,
        fontWeight: '700',
        marginTop: 8,
    },
    addTile: {
        width: '48%',
        minHeight: 140,
        borderRadius: 15,
        backgroundColor: '#FFFFFF',
        borderColor: '#8EAA95',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        padding: 10,
    },
    addIcon: {
        color: '#256342',
        fontSize: 30,
        fontWeight: '600',
    },
    addLabel: {
        color: '#256342',
        fontSize: 13,
        fontWeight: '800',
        textAlign: 'center',
        marginTop: 6,
    },
    infoCard: {
        minHeight: 76,
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE4DD',
        borderWidth: 1,
        borderRadius: 15,
        padding: 13,
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    infoIcon: {
        width: 32,
        height: 32,
        borderRadius: 11,
        backgroundColor: '#E8F2EB',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    infoIconText: {
        color: '#256342',
        fontWeight: '800',
    },
    infoText: {
        flex: 1,
        color: '#536158',
        fontSize: 12,
        lineHeight: 17,
    },
    saveButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 18,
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