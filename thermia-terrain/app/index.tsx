import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { Button, Notice, Screen, styles } from '@/components/TerrainUI';
import { useVisits } from '@/services/store';

export default function Login() {
  const { data, ready, login } = useVisits();
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!ready) return <Screen title="Chargement" />;
  if (data?.token) return <Redirect href="/planning" />;
  return <Screen title="Ouvrir ma tournée">
    <Text>Compte de démonstration · marc / terrain</Text>
    <Text style={styles.label}>Identifiant</Text>
    <TextInput accessibilityLabel="Identifiant" autoCapitalize="none" style={styles.input} value={user} onChangeText={setUser} />
    <Text style={styles.label}>Mot de passe</Text>
    <TextInput accessibilityLabel="Mot de passe" secureTextEntry style={styles.input} value={password} onChangeText={setPassword} />
    <Notice message={error} />
    <Button label={busy ? 'Connexion en cours…' : 'Se connecter'} disabled={busy} onPress={async () => {
      setBusy(true);
      setError('');
      try { await login(user, password); router.replace('/planning'); }
      catch (problem) { setError(problem instanceof Error ? problem.message : 'Connexion impossible.'); }
      finally { setBusy(false); }
    }} />
  </Screen>;
}
