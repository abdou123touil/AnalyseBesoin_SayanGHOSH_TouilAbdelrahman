import { Redirect, router } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen } from '@/components/TerrainUI';
import { localDay, terminal } from '@/services/model';
import { useVisits } from '@/services/store';

export default function Planning() {
  const { data, ready, sync } = useVisits();
  if (!ready) return <Screen title="Chargement" />;
  if (!data) return <Redirect href="/" />;
  const visits = data.day === localDay() ? [...data.visits].sort((a, b) => a.time.localeCompare(b.time)) : [];
  return <Screen title="Interventions du jour">
    <Text>{data.day}</Text>
    {visits.length === 0 && <Text>Aucune intervention disponible pour aujourd’hui.</Text>}
    {visits.length > 0 && visits.every(terminal) && <Text>Tournée terminée.</Text>}
    {visits.map(visit => <Card key={visit.id} title={visit.time + ' · ' + visit.job}>
      <Text>{visit.address}</Text><Text>{visit.status}</Text>
      <Button label="Ouvrir la fiche" secondary onPress={() => router.push({ pathname: '/intervention/[id]', params: { id: visit.id } })} />
    </Card>)}
    <Button label="Actualiser le planning" secondary onPress={() => void sync()} />
    <Button label="File de synchronisation" onPress={() => router.push('/synchronisation')} />
  </Screen>;
}
