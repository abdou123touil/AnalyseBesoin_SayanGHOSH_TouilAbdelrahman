import { useState, type ReactNode } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondary,
        {
          backgroundColor: secondary ? colors.surface : colors.primary,
          borderColor: secondary ? colors.border : colors.primary,
        },
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          secondary ? styles.secondaryLabel : styles.buttonLabel,
          { color: secondary ? colors.text : '#FFFFFF' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Screen({
  title,
  children,
  back,
}: {
  title: string;
  children?: ReactNode;
  back?: () => void;
}) {
  const { state, data, logout } = useVisits();
  const { mode, colors, toggleTheme } = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);

  function demanderDeconnexion() {
    setMenuVisible(false);

    const changementsEnAttente = data?.queue.length ?? 0;
    const message =
      changementsEnAttente > 0
        ? `${changementsEnAttente} changement(s) ne sont pas synchronisés. Si tu te déconnectes, ils seront supprimés de ce téléphone.`
        : 'Ta session sera supprimée de ce téléphone.';

    Alert.alert('Se déconnecter ?', message, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Se déconnecter',
        style: 'destructive',
        onPress: () => {
          void logout()
            .then(() => router.replace('/'))
            .catch(error => {
              Alert.alert(
                'Déconnexion impossible',
                error instanceof Error ? error.message : 'Réessaie.',
              );
            });
        },
      },
    ]);
  }

  return (
    <>
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
      >
        <View style={[styles.header, { backgroundColor: colors.header }]}>
          {back && (
            <Button label="Retour" secondary onPress={back} />
          )}

          <Text style={styles.brand}>Thermia Terrain</Text>

          {data?.token ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ouvrir les réglages"
              onPress={() => setMenuVisible(true)}
              style={({ pressed }) => [
                styles.settingsBubble,
                { backgroundColor: colors.primary },
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.settingsIcon}>⚙</Text>
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          {data && (
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.status, { color: colors.primary }]}
            >
              {state}
            </Text>
          )}

          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {title}
          </Text>

          {children}
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer le menu"
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuVisible(false)}
          />

          <View style={[styles.menuCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.menuTitle, { color: colors.text }]}>
              Réglages
            </Text>

            <Button
              label={
                mode === 'dark'
                  ? 'Passer au thème clair'
                  : 'Passer au thème sombre'
              }
              secondary
              onPress={toggleTheme}
            />

            <Button
              label="Se déconnecter"
              disabled={state === 'Synchronisation en cours'}
              onPress={demanderDeconnexion}
            />

            <Button
              label="Fermer"
              secondary
              onPress={() => setMenuVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Notice({ message }: { message: string }) {
  const { colors } = useTheme();

  return message ? (
    <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>
      {message}
    </Text>
  ) : null;
}

export const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
  },
  brand: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 48,
  },
  settingsBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: {
    color: '#FFFFFF',
    fontSize: 25,
  },
  content: {
    padding: 20,
    gap: 12,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
  },
  status: {
    fontWeight: '700',
  },
  error: {
    fontWeight: '700',
  },
  card: {
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
  },
  input: {
    minHeight: 48,
    borderColor: '#758e82',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#FFFFFF',
    fontSize: 16,
    color: '#142d2a',
  },
  button: {
    minHeight: 50,
    minWidth: 48,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondary: {},
  disabled: {
    opacity: 0.55,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryLabel: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  photo: {
    width: '100%',
    height: 165,
    resizeMode: 'contain',
  },
  multiline: {
    minHeight: 125,
    textAlignVertical: 'top',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 80,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  menuCard: {
    width: 260,
    gap: 12,
    padding: 16,
    borderRadius: 16,
    elevation: 8,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});