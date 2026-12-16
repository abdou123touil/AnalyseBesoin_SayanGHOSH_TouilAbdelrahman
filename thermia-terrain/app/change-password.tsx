import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { Text, TextInput } from 'react-native';
import {
  Button,
  Notice,
  Screen,
  styles,
} from '@/components/TerrainUI';
import { useTheme } from '@/services/theme';
import { useVisits } from '@/services/store';

export default function ChangePasswordScreen() {
  const { data, ready, changePassword } = useVisits();
  const { colors } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Screen title="Chargement" />;
  if (!data?.token) return <Redirect href="/" />;

  if (!data.mustChangePassword) {
    return <Redirect href="/planning" />;
  }

  async function enregistrer() {
    setError('');

    if (newPassword.length < 10) {
      setError('Le nouveau mot de passe doit contenir au moins 10 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setBusy(true);

    try {
      await changePassword(currentPassword, newPassword);
      router.replace('/planning');
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'Changement de mot de passe impossible.',
      );
    } finally {
      setBusy(false);
    }
  }

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  return (
    <Screen title="Créer ton mot de passe">
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22 }}>
        Pour protéger ton compte, remplace le mot de passe temporaire avant
        d’ouvrir ta tournée.
      </Text>

      <Text style={[styles.label, { color: colors.text }]}>
        Mot de passe temporaire
      </Text>
      <TextInput
        accessibilityLabel="Mot de passe temporaire"
        autoCapitalize="none"
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
        style={inputStyle}
      />

      <Text style={[styles.label, { color: colors.text }]}>
        Nouveau mot de passe
      </Text>
      <TextInput
        accessibilityLabel="Nouveau mot de passe"
        autoCapitalize="none"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder="10 caractères minimum"
        placeholderTextColor={colors.muted}
        style={inputStyle}
      />

      <Text style={[styles.label, { color: colors.text }]}>
        Confirmer le nouveau mot de passe
      </Text>
      <TextInput
        accessibilityLabel="Confirmer le nouveau mot de passe"
        autoCapitalize="none"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        style={inputStyle}
      />

      <Notice message={error} />

      <Button
        label={busy ? 'Enregistrement…' : 'Enregistrer et continuer'}
        disabled={busy}
        onPress={() => void enregistrer()}
      />
    </Screen>
  );
}