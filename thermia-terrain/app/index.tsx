import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { Button, Notice, Screen, styles } from '@/components/TerrainUI';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function Login() {
  const { data, ready, login } = useVisits();
  const { colors } = useTheme();

  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!ready) return <Screen title="Chargement" />;
  if (data?.token) {
  return (
    <Redirect
      href={data.mustChangePassword ? '/change-password' : '/planning'}
    />
  );
}

  return (
    <Screen title="Ouvrir ma tournée">
      <Text style={{ color: colors.muted, fontSize: 15 }}>
        Compte de démonstration · marc / terrain
      </Text>

      <Text style={[styles.label, { color: colors.text }]}>
        Identifiant
      </Text>

      <TextInput
        accessibilityLabel="Identifiant"
        autoCapitalize="none"
        autoCorrect={false}
        value={user}
        onChangeText={setUser}
        placeholder="Identifiant"
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
      />

      <Text style={[styles.label, { color: colors.text }]}>
        Mot de passe
      </Text>

      <TextInput
        accessibilityLabel="Mot de passe"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        placeholder="Mot de passe"
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
      />

      <Notice message={error} />

      <Button
        label={busy ? 'Connexion en cours…' : 'Se connecter'}
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          setError('');

          try {
            const mustChangePassword = await login(user, password);
router.replace(
  mustChangePassword ? '/change-password' : '/planning',
);
          } catch (problem) {
            setError(
              problem instanceof Error
                ? problem.message
                : 'Connexion impossible.',
            );
          } finally {
            setBusy(false);
          }
        }}
      />
    </Screen>
  );
}