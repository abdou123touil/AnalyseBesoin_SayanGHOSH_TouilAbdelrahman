import { useState } from 'react';
import {
  ActivityIndicator,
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
import {
  Redirect,
  Stack,
  router,
  useLocalSearchParams,
} from 'expo-router';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function PhotosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, ready, change } = useVisits();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);

  const visit = data?.visits.find(item => item.id === id);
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

    const destination = `${photoDirectory}${visit.id}-${Date.now()}.${extension}`;

    await FileSystem.copyAsync({
      from: uri,
      to: destination,
    });

    await change(visit.id, currentVisit => ({
      photos: [...currentVisit.photos, destination],
    }));
  }

  async function prendrePhoto() {
    if (busy) return;

    setBusy(true);

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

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

  if (!ready) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          Chargement des photos…
        </Text>
      </View>
    );
  }

  if (!data?.token) {
    return <Redirect href="/" />;
  }

  if (!visit) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundTitle, { color: colors.text }]}>
          Intervention introuvable
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={[styles.primaryButton, { backgroundColor: colors.header }]}
        >
          <Text style={styles.primaryButtonText}>Retour</Text>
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
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retour au compte rendu"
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
            Photos
          </Text>

          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.stepBadge}>
          <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
            ÉTAPE 2 SUR 3 · {visit.id}
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>
          Photos du chantier
        </Text>

        <Text style={[styles.subtitle, { color: colors.muted }]}>
          Documente les travaux ou l’état de l’équipement.
        </Text>

        <View
          style={[
            styles.photoCountCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.photoCountMark,
              { backgroundColor: colors.surfaceAlt },
            ]}
          >
            <Text style={[styles.photoCountNumber, { color: colors.primary }]}>
              {photos.length}
            </Text>
          </View>

          <View style={styles.photoCountCopy}>
            <Text style={[styles.photoCountTitle, { color: colors.text }]}>
              {photos.length === 1 ? 'Photo enregistrée' : 'Photos enregistrées'}
            </Text>
            <Text style={[styles.photoCountSubtitle, { color: colors.muted }]}>
              Enregistrées sur cet appareil avec l’intervention.
            </Text>
          </View>
        </View>

        <View style={styles.photoGrid}>
          {photos.map((uri, index) => (
            <View
              key={uri}
              style={[
                styles.photoTile,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Image
                source={{ uri }}
                style={styles.photoImage}
                resizeMode="cover"
                accessibilityLabel={`Photo ${index + 1} de l’intervention`}
              />
              <View
                style={[
                  styles.photoCaption,
                  { backgroundColor: colors.surface },
                ]}
              >
                <Text style={[styles.photoLabel, { color: colors.text }]}>
                  Photo {index + 1}
                </Text>
              </View>
            </View>
          ))}

          {photos.length === 0 && (
            <View
              style={[
                styles.emptyPhotos,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.emptyPhotosMark, { color: colors.primary }]}>
                +
              </Text>
              <Text style={[styles.emptyPhotosTitle, { color: colors.text }]}>
                Pas encore de photo
              </Text>
              <Text style={[styles.emptyPhotosText, { color: colors.muted }]}>
                Les images ajoutées apparaîtront ici.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.photoActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Prendre une photo"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => void prendrePhoto()}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.header },
              pressed && !busy && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <Text style={styles.primaryButtonIcon}>＋</Text>
            <Text style={styles.primaryButtonText}>
              {busy ? 'Ouverture…' : 'Prendre une photo'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choisir une photo dans la galerie"
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={() => void choisirPhoto()}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              pressed && !busy && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              Choisir dans la galerie
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.infoIcon, { backgroundColor: colors.surface }]}>
            <Text style={[styles.infoIconText, { color: colors.primary }]}>
              i
            </Text>
          </View>

          <Text style={[styles.infoText, { color: colors.text }]}>
            Les photos sont copiées sur l’appareil et associées à cette
            intervention. Elles seront envoyées avec les changements en attente.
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
            styles.primaryButton,
            styles.continueButton,
            { backgroundColor: colors.header },
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>
            Continuer · Signature →
          </Text>
        </Pressable>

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
            Retour au compte rendu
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
  notFoundTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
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
    backgroundColor: '#E8F2EB',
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
    marginBottom: 17,
  },
  photoCountCard: {
    minHeight: 78,
    borderWidth: 1,
    borderRadius: 18,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  photoCountMark: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  photoCountNumber: {
    fontSize: 19,
    fontWeight: '800',
  },
  photoCountCopy: {
    flex: 1,
  },
  photoCountTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  photoCountSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  photoTile: {
    width: '48%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 6,
    marginBottom: 12,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: 112,
    borderRadius: 11,
  },
  photoCaption: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  photoLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyPhotos: {
    width: '100%',
    minHeight: 150,
    borderWidth: 1,
    borderRadius: 17,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    marginBottom: 12,
  },
  emptyPhotosMark: {
    fontSize: 30,
    fontWeight: '500',
    marginBottom: 3,
  },
  emptyPhotosTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyPhotosText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  photoActions: {
    gap: 9,
    marginTop: 2,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: 14,
  },
  primaryButtonIcon: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '500',
    marginRight: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  infoCard: {
    minHeight: 76,
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  infoIconText: {
    fontSize: 15,
    fontWeight: '800',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  continueButton: {
    marginTop: 18,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
  footer: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
  },
});