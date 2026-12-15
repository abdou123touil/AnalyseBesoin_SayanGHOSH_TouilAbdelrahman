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
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondary,
        disabled && styles.disabled,
      ]}
    >
      <Text style={secondary ? styles.secondaryLabel : styles.buttonLabel}>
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
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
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
            <Text accessibilityLiveRegion="polite" style={styles.status}>
              {state}
            </Text>
          )}
          <Text accessibilityRole="header" style={styles.title}>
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
            accessibilityLabel="Fermer le menu"
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuVisible(false)}
          />

          <View style={styles.menuCard}>
            <Text style={styles.menuTitle}>Réglages</Text>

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
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{title}</Text>
      {children}
    </View>
  );
}

export function Notice({ message }: { message: string }) {
  return message ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {message}
    </Text>
  ) : null;
}

export const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f8faf8',
  },
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    backgroundColor: '#113b33',
  },
  brand: {
    flex: 1,
    color: 'white',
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
    backgroundColor: '#28594f',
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
    color: '#142d2a',
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#142d2a',
  },
  status: {
    color: '#145347',
    fontWeight: '700',
  },
  error: {
    color: '#8a2519',
    fontWeight: '700',
  },
  card: {
    padding: 14,
    gap: 8,
    backgroundColor: 'white',
    borderColor: '#c8d5cf',
    borderWidth: 1,
    borderRadius: 12,
  },
  input: {
    minHeight: 48,
    borderColor: '#758e82',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    backgroundColor: 'white',
    fontSize: 16,
    color: '#142d2a',
  },
  button: {
    minHeight: 50,
    minWidth: 48,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#145347',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondary: {
    backgroundColor: 'white',
    borderColor: '#8da29a',
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.55,
  },
  buttonLabel: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryLabel: {
    color: '#142d2a',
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
    width: 240,
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    elevation: 8,
  },
  menuTitle: {
    color: '#142d2a',
    fontSize: 18,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
});