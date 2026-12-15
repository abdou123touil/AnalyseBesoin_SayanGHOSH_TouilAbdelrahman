import { router } from 'expo-router';
import { Button, Screen } from '@/components/TerrainUI';

export default function NotFound() {
  return <Screen title="Écran introuvable">
    <Button label="Retour à l’accueil" onPress={() => router.replace('/')} />
  </Screen>;
}
