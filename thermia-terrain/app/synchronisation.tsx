import { Redirect, router } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen } from '@/components/TerrainUI';
import { useVisits } from '@/services/store';
import { useTheme } from '@/services/theme';

export default function Synchronisation() {
  const { data, ready, conflicts, state, sync } = useVisits();
  const { colors } = useTheme();

  if (!ready) return <Screen title="Chargement" />;
  if (!data) return <Redirect href="/" />;

  const ids = [...new Set(data.queue.map(item => item.visitId))];

  return (
    <Screen
      title="File de synchronisation"
      back={() => router.replace('/planning')}
    >
      {ids.length === 0 && (
        <Text style={{ color: colors.muted, fontSize: 16 }}>
          Aucun envoi en attente.
        </Text>
      )}

      {ids.map(id => {
        const message = conflicts.includes(id)
          ? 'Conflit · Contacter le planificateur'
          : state === 'Erreur'
            ? 'Échec · Données conservées'
            : state === 'Synchronisation en cours'
              ? state
              : 'En attente';

        return (
          <Card
            key={id}
            title={data.visits.find(visit => visit.id === id)?.job || id}
          >
            <Text style={{ color: colors.text, fontSize: 15 }}>
              {message}
            </Text>

            <Text style={{ color: colors.muted, fontSize: 14 }}>
              {data.queue.filter(item => item.visitId === id).length}{' '}
              opération(s)
            </Text>
          </Card>
        );
      })}

      <Button
        label="Réessayer"
        onPress={() => void sync()}
        disabled={state === 'Synchronisation en cours'}
      />
    </Screen>
  );
}