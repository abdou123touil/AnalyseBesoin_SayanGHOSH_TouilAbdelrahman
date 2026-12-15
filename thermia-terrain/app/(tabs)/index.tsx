import { Redirect } from 'expo-router';
import { Screen } from '@/components/TerrainUI';
import { useVisits } from '@/services/store';

export default function LegacyHomeRedirect() {
  const { data, ready } = useVisits();

  if (!ready) {
    return <Screen title="Chargement" />;
  }

  if (!data?.token) {
    return <Redirect href="/" />;
  }

  return <Redirect href="/planning" />;
}