import { useState } from 'react';
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useVisits } from '@/services/store';

export default function PhotosScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, change } = useVisits();
    const [busy, setBusy] = useState(false);

    const visit = data?.visits.find((item) => item.id === id);
    const photos = visit?.photos ?? [];

    async function enregistrerPhoto(uri: string, mimeType?: string | null) {
        if (!visit) {
            throw new Error('Intervention introuvable.');
        }

        const documentDirectory = FileSystem.documentDirectory;

        if (!documentDirectory) {
            throw new Error('Stockage local indisponible.');
        }

        const photoDirectory = `${documentDirectory}thermia-photos/`;
        const directoryInfo = await FileSystem.getInfoAsync(photoDirectory);

        if (!directoryInfo.exists) {
            await FileSystem.makeDirectoryAsync(photoDirectory, {
                intermediates: true,
            });
        }

        const extension = mimeType?.includes('png')
            ? 'png'
            : mimeType?.includes('heic')
                ? 'heic'
                : 'jpg';

        const destination =
            `${photoDirectory}${visit.id}-${Date.now()}.${extension}`;

        await FileSystem.copyAsync({
            from: uri,
            to: destination,
        });

        await change(visit.id, (currentVisit) => ({
            photos: [...currentVisit.photos, destination],
        }));
    }

    async function prendrePhoto() {
        if (busy) return;

        setBusy(true);

        try {
            const permission =
                await ImagePicker.requestCameraPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    'Autorisation nécessaire',
                    'Autorise l’accès à la caméra pour prendre une photo.',
                );
                return;
            }

            const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ['images'],
                quality: 0.8,
                allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
                await enregistrerPhoto(
                    result.assets[0].uri,
                    result.assets[0].mimeType,
                );
            }
        } catch (problem) {
            Alert.alert(
                'Photo non enregistrée',
                problem instanceof Error
                    ? problem.message
                    : 'Réessaie dans un instant.',
            );
        } finally {
            setBusy(false);
        }
    }

    async function choisirPhoto() {
        if (busy) return;

        setBusy(true);

        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.8,
                allowsEditing: false,
            });

            if (!result.canceled && result.assets[0]) {
                await enregistrerPhoto(
                    result.assets[0].uri,
                    result.assets[0].mimeType,
                );
            }
        } catch (problem) {
            Alert.alert(
                'Photo non enregistrée',
                problem instanceof Error
                    ? problem.message
                    : 'Réessaie dans un instant.',
            );
        } finally {
            setBusy(false);
        }
    }

    if (!visit) {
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

                <Text style={styles.eyebrow}>ÉTAPE 2 SUR 3 · {visit.id}</Text>
                <Text style={styles.title}>Photos du chantier</Text>
                <Text style={styles.subtitle}>
                    Ajoute des photos utiles pour documenter l’intervention.
                </Text>

                <View style={styles.photoGrid}>
                    {photos.map((uri, index) => (
                        <View key={uri} style={styles.photoTileWithImage}>
                            <Image
                                source={{ uri }}
                                style={styles.photoImage}
                                resizeMode="cover"
                                accessibilityLabel={`Photo ${index + 1} de l’intervention`}
                            />
                            <Text style={styles.photoLabel}>
                                Photo {index + 1}
                            </Text>
                        </View>
                    ))}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Prendre une photo"
                        disabled={busy}
                        onPress={() => void prendrePhoto()}
                        style={({ pressed }) => [
                            styles.addTile,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.addIcon}>📷</Text>
                        <Text style={styles.addLabel}>
                            {busy ? 'Ouverture…' : 'Prendre une photo'}
                        </Text>
                    </Pressable>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Choisir une photo dans la galerie"
                        disabled={busy}
                        onPress={() => void choisirPhoto()}
                        style={({ pressed }) => [
                            styles.addTile,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.addIcon}>▧</Text>
                        <Text style={styles.addLabel}>Choisir dans la galerie</Text>
                    </Pressable>
                </View>

                <View style={styles.infoCard}>
                    <View style={styles.infoIcon}>
                        <Text style={styles.infoIconText}>i</Text>
                    </View>
                    <Text style={styles.infoText}>
                        Les photos sont copiées sur l’appareil et associées à
                        cette intervention.
                    </Text>
                </View>

                <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                        router.push({
                            pathname: '/signature/[id]',
                            params: { id: visit.id },
                        })
                    }
                    style={({ pressed }) => [
                        styles.saveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.saveButtonText}>
                        Continuer · Signature →
                    </Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondaryButtonText}>
                        Retour au compte rendu
                    </Text>
                </Pressable>

                <Text style={styles.footer}>
                    {photos.length} photo(s) · Intervention {visit.id}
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
    photoTileWithImage: {
        width: '48%',
        height: 140,
        borderRadius: 15,
        backgroundColor: '#DDE8DF',
        borderColor: '#CFDBD1',
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 6,
        marginBottom: 12,
        overflow: 'hidden',
    },
    photoImage: {
        width: '100%',
        height: 100,
        borderRadius: 10,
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