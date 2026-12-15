<<<<<<< HEAD
import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

type Status =
    | 'À faire'
    | 'En route'
    | 'Sur place'
    | 'Terminée'
    | 'Client absent';

type InterventionDetail = {
    id: string;
    time: string;
    title: string;
    client: string;
    phone: string;
    address: string;
    city: string;
    equipment: string;
    task: string;
    duration: string;
    instructions: string;
    status: Status;
};

const DEMO_DETAILS: Record<string, InterventionDetail> = {
    'INT-001': {
        id: 'INT-001',
        time: '09:00',
        title: 'Entretien chaudière',
        client: 'Mme Martin',
        phone: '06 12 34 56 78',
        address: '12 rue des Lilas',
        city: '93400 Saint-Ouen',
        equipment: 'Chaudière gaz',
        task: 'Entretien annuel',
        duration: '1 h 30',
        instructions: 'Accès par le portail côté cour. Sonner chez Martin.',
        status: 'À faire',
    },
    'INT-002': {
        id: 'INT-002',
        time: '14:00',
        title: 'Diagnostic pompe à chaleur',
        client: 'M. Bernard',
        phone: '06 98 76 54 32',
        address: '8 avenue Victor Hugo',
        city: '93100 Montreuil',
        equipment: 'Pompe à chaleur',
        task: 'Diagnostic',
        duration: '2 h',
        instructions: 'Contacter le client à l’arrivée.',
        status: 'À faire',
    },
};

function StatusBadge({ status }: { status: Status }) {
    return (
        <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>{status}</Text>
        </View>
    );
}

function ActionButton({
    label,
    secondary = false,
    onPress,
}: {
    label: string;
    secondary?: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => [
                styles.actionButton,
                secondary && styles.secondaryButton,
                pressed && styles.buttonPressed,
            ]}
        >
            <Text
                style={[
                    styles.actionButtonText,
                    secondary && styles.secondaryButtonText,
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );
}

export default function InterventionScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const intervention = DEMO_DETAILS[id] ?? DEMO_DETAILS['INT-001'];
    const [status, setStatus] = useState<Status>(intervention.status);

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />

            <ScrollView
                style={styles.screen}
                contentContainerStyle={styles.content}
            >
                <View style={styles.topBar}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Retour à la liste"
                        onPress={() => router.back()}
                        style={({ pressed }) => [
                            styles.backButton,
                            pressed && styles.buttonPressed,
                        ]}
                    >
                        <Text style={styles.backButtonText}>‹</Text>
                    </Pressable>

                    <Text style={styles.topBarTitle}>Fiche intervention</Text>

                    <View style={styles.topBarSpacer} />
                </View>

                <Text style={styles.eyebrow}>
                    INTERVENTION · {intervention.time}
                </Text>
                <Text style={styles.title}>{intervention.title}</Text>
                <Text style={styles.reference}>
                    Réf. {intervention.id}
                </Text>

                <View style={styles.statusRow}>
                    <Text style={styles.sectionLabel}>STATUT</Text>
                    <StatusBadge status={status} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>CLIENT ET ADRESSE</Text>
                    <Text style={styles.cardTitle}>{intervention.client}</Text>
                    <Text style={styles.bodyText}>{intervention.address}</Text>
                    <Text style={styles.bodyText}>{intervention.city}</Text>

                    <View style={styles.cardActions}>
                        <Pressable
                            accessibilityRole="button"
                            onPress={() => { }}
                            style={styles.smallAction}
                        >
                            <Text style={styles.smallActionText}>☎  Appeler</Text>
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            onPress={() => { }}
                            style={styles.smallAction}
                        >
                            <Text style={styles.smallActionText}>⌖  Itinéraire</Text>
                        </Pressable>
                    </View>
                </View>

                <View style={styles.card}>
                    <Text style={styles.sectionLabel}>À RÉALISER</Text>
                    <Text style={styles.cardTitle}>{intervention.task}</Text>
                    <Text style={styles.bodyText}>{intervention.equipment}</Text>

                    <View style={styles.divider} />

                    <Text style={styles.sectionLabel}>CONSIGNES</Text>
                    <Text style={styles.bodyText}>
                        {intervention.instructions}
                    </Text>

                    <Text style={styles.duration}>
                        Durée estimée · {intervention.duration}
                    </Text>
                </View>

                <View style={styles.actions}>
                    <ActionButton
                        label="Démarrer · En route"
                        onPress={() => setStatus('En route')}
                    />

                    <ActionButton
                        label="Marquer « Sur place »"
                        secondary
                        onPress={() => setStatus('Sur place')}
                    />
                    <ActionButton
                        label="Saisir le compte rendu"
                        secondary
                        onPress={() =>
                            router.push({
                                pathname: '/compte-rendu/[id]',
                                params: { id: intervention.id },
                            })
                        }
                    />
                </View>

                <Text style={styles.footer}>
                    Les autres actions seront ajoutées dans les prochaines étapes.
                </Text>
            </ScrollView>
        </>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#F4F6F2',
    },
    content: {
        padding: 20,
        paddingTop: 16,
        paddingBottom: 36,
    },
    topBar: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 22,
    },
    backButton: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#E8F2EB',
        alignItems: 'center',
        justifyContent: 'center',
    },
    backButtonText: {
        color: '#256342',
        fontSize: 34,
        lineHeight: 38,
    },
    topBarTitle: {
        color: '#17251E',
        fontSize: 16,
        fontWeight: '750',
    },
    topBarSpacer: {
        width: 48,
    },
    eyebrow: {
        color: '#65736A',
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 1.1,
    },
    title: {
        color: '#17251E',
        fontSize: 27,
        lineHeight: 33,
        fontWeight: '800',
        marginTop: 5,
    },
    reference: {
        color: '#65736A',
        fontSize: 13,
        marginTop: 5,
        marginBottom: 17,
    },
    statusRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    statusBadge: {
        minHeight: 36,
        borderRadius: 18,
        backgroundColor: '#EFF3EF',
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#697C6E',
        marginRight: 7,
    },
    statusText: {
        color: '#394A40',
        fontSize: 12,
        fontWeight: '800',
    },
    sectionLabel: {
        color: '#65736A',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE4DD',
        borderWidth: 1,
        borderRadius: 17,
        padding: 16,
        marginBottom: 12,
    },
    cardTitle: {
        color: '#17251E',
        fontSize: 16,
        fontWeight: '750',
        marginTop: 10,
        marginBottom: 5,
    },
    bodyText: {
        color: '#536158',
        fontSize: 14,
        lineHeight: 21,
        marginTop: 3,
    },
    cardActions: {
        flexDirection: 'row',
        marginTop: 12,
    },
    smallAction: {
        minHeight: 48,
        borderColor: '#256342',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 13,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    smallActionText: {
        color: '#256342',
        fontSize: 13,
        fontWeight: '750',
    },
    divider: {
        height: 1,
        backgroundColor: '#E8EDE8',
        marginVertical: 14,
    },
    duration: {
        color: '#65736A',
        fontSize: 13,
        marginTop: 14,
    },
    actions: {
        marginTop: 6,
    },
    actionButton: {
        minHeight: 52,
        borderRadius: 14,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
        paddingHorizontal: 16,
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
    },
    secondaryButton: {
        backgroundColor: '#FFFFFF',
        borderColor: '#256342',
        borderWidth: 1.5,
    },
    secondaryButtonText: {
        color: '#256342',
    },
    buttonPressed: {
        opacity: 0.75,
    },
    footer: {
        color: '#65736A',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 8,
    },
});
=======
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useState } from 'react';
import { Image, Platform, Text, TextInput } from 'react-native';
import SignaturePad from '@/components/SignaturePad';
import { Button, Card, Notice, Screen, styles } from '@/components/TerrainUI';
import { editable, type Visit } from '@/services/model';
import { useVisits } from '@/services/store';

const stages = ['fiche', 'rapport', 'photos', 'signature', 'bilan'] as const;
type Stage = typeof stages[number];

export default function InterventionRoute() {
  const { id, etape } = useLocalSearchParams<{ id: string; etape?: Stage }>();
  const { data, ready } = useVisits();
  if (!ready) return <Screen title="Chargement" />;
  if (!data) return <Redirect href="/" />;
  const visit = data.visits.find(item => item.id === id);
  if (!visit) return <Screen title="Intervention indisponible" back={() => router.replace('/planning')} />;
  const stage = etape && stages.includes(etape) && editable(visit) ? etape : 'fiche';
  return <Intervention key={visit.id + stage} visit={visit} stage={stage} />;
}

function Intervention({ visit, stage }: { visit: Visit; stage: Stage }) {
  const { change } = useVisits();
  const [report, setReport] = useState(visit.report);
  const [part, setPart] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmAbsent, setConfirmAbsent] = useState(false);

  const go = (next: Stage) => router.setParams({ etape: next });
  const back = () => {
    const index = stages.indexOf(stage);
    if (index === 0) router.replace('/planning'); else go(stages[index - 1]);
  };

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try { await task(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'L’opération a échoué.'); }
    finally { setBusy(false); }
  }

  function edit(build: (current: Visit) => Partial<Visit>) {
    return change(visit.id, current => {
      if (!editable(current)) throw new Error('Cette intervention est en lecture seule.');
      return build(current);
    });
  }

  function transition(before: Visit['status'], after: Visit['status']) {
    return change(visit.id, current => {
      if (current.status !== before) throw new Error('Ce changement de statut est indisponible.');
      if (after === 'Terminée' && (!current.report.trim() || !current.signature)) {
        throw new Error('Renseignez le compte rendu et recueillez la signature avant de clôturer.');
      }
      const statusAt = new Date().toISOString();
      return { status: after, statusAt, ...(after === 'En route' ? { smsSimulatedAt: statusAt } : {}) };
    });
  }

  async function saveReport() {
    if (report !== visit.report) await edit(() => ({ report, signature: '' }));
  }

  async function addPhoto() {
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) throw new Error('Autorisez l’accès à l’appareil photo.');
    }
    const result = Platform.OS === 'web'
      ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] })
      : await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] });
    if (result.canceled) return;
    const asset = result.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > 720) {
      context.resize(asset.width > asset.height ? { width: 720 } : { height: 720 });
    }
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.55, base64: true });
    if (!saved.base64) throw new Error('La photo n’a pas pu être enregistrée.');
    const photo = 'data:image/jpeg;base64,' + saved.base64;
    await edit(current => ({ photos: [...current.photos, photo], signature: '' }));
  }

  const titles = { fiche: visit.job, rapport: 'Compte rendu et pièces', photos: 'Photos', signature: 'Signature client', bilan: 'Vérifier le bon' };
  return <Screen title={titles[stage]} back={back}>
    <Notice message={error} />
    {stage === 'fiche' && <>
      <Card title={visit.status}><Text>{visit.time} · {visit.client}</Text><Text>{visit.address}</Text><Text>{visit.access}</Text></Card>
      {visit.report !== '' && !editable(visit) && <Card title="Compte rendu"><Text>{visit.report}</Text></Card>}
      {visit.status === 'Planifiée' && <Button label="Je suis en route" disabled={busy} onPress={() => void run(() => transition('Planifiée', 'En route'))} />}
      {visit.status === 'En route' && <Button label="Je suis sur place" disabled={busy} onPress={() => void run(() => transition('En route', 'Sur place'))} />}
      {editable(visit) && <>
        <Button label="Ouvrir le compte rendu" onPress={() => go('rapport')} />
        {!visit.report.trim() && visit.parts.length === 0 && visit.photos.length === 0 && <>
          <Button label={confirmAbsent ? 'Confirmer l’absence' : 'Déclarer le client absent'} secondary disabled={busy} onPress={() => {
            if (!confirmAbsent) { setConfirmAbsent(true); return; }
            void run(async () => { await transition('Sur place', 'Client absent'); router.replace('/planning'); });
          }} />
          {confirmAbsent && <Button label="Annuler" secondary onPress={() => setConfirmAbsent(false)} />}
        </>}
      </>}
    </>}
    {stage === 'rapport' && <>
      <Text style={styles.label}>Travaux réalisés</Text>
      <TextInput accessibilityLabel="Travaux réalisés" multiline value={report} onChangeText={setReport} style={[styles.input, styles.multiline]} />
      <Button label="Enregistrer le brouillon" secondary disabled={busy} onPress={() => void run(saveReport)} />
      <Card title="Pièces utilisées">
        {visit.parts.map((item, index) => <Text key={index}>{item.name} × {item.quantity}</Text>)}
        <TextInput accessibilityLabel="Désignation" placeholder="Désignation" value={part} onChangeText={setPart} style={styles.input} />
        <TextInput accessibilityLabel="Quantité" inputMode="numeric" value={quantity} onChangeText={setQuantity} style={styles.input} />
        <Button label="Ajouter la pièce" secondary disabled={busy} onPress={() => void run(async () => {
          const number = Number(quantity);
          if (!part.trim() || !Number.isInteger(number) || number < 1) throw new Error('Indiquez une désignation et une quantité entière positive.');
          await edit(current => ({ parts: [...current.parts, { name: part.trim(), quantity: number }], signature: '' }));
          setPart('');
          setQuantity('1');
        })} />
      </Card>
      <Button label="Continuer vers les photos" disabled={busy} onPress={() => void run(async () => { await saveReport(); go('photos'); })} />
    </>}
    {stage === 'photos' && <>
      {visit.photos.length === 0 && <Text>Aucune photo jointe. Les photos sont facultatives.</Text>}
      {visit.photos.map((uri, index) => <Image key={index} accessible accessibilityLabel={'Photo ' + (index + 1)} source={{ uri }} style={styles.photo} />)}
      <Button label={Platform.OS === 'web' ? 'Choisir une image' : 'Prendre une photo'} secondary disabled={busy} onPress={() => void run(addPhoto)} />
      <Button label="Continuer vers la signature" disabled={busy} onPress={() => go('signature')} />
    </>}
    {stage === 'signature' && <>
      <Card title="Bon présenté au client">
        <Text>{visit.report || 'Compte rendu à compléter.'}</Text>
        {visit.parts.map((item, index) => <Text key={index}>{item.name} × {item.quantity}</Text>)}
        <Text>{visit.photos.length} photo(s)</Text>
      </Card>
      {visit.signature !== '' && <Button label="Utiliser la signature enregistrée" secondary onPress={() => go('bilan')} />}
      <SignaturePad onEmpty={() => setError('Ajoutez la signature du client.')} onSave={signature => void run(async () => {
        if (!visit.report.trim()) throw new Error('Complétez le compte rendu avant de faire signer le client.');
        await edit(() => ({ signature }));
        go('bilan');
      })} />
    </>}
    {stage === 'bilan' && <>
      <Card title="Travaux"><Text>{visit.report || 'Compte rendu manquant'}</Text></Card>
      <Card title="Pièces">{visit.parts.length ? visit.parts.map((item, index) => <Text key={index}>{item.name} × {item.quantity}</Text>) : <Text>Aucune pièce</Text>}</Card>
      <Card title="Photos et signature"><Text>{visit.photos.length} photo(s)</Text><Text>{visit.signature ? 'Signature enregistrée' : 'Signature manquante'}</Text></Card>
      <Button label="Clôturer l’intervention" disabled={busy} onPress={() => void run(async () => {
        await transition('Sur place', 'Terminée');
        router.replace('/planning');
      })} />
      <Button label="Modifier le compte rendu" secondary onPress={() => go('rapport')} />
    </>}
  </Screen>;
}
>>>>>>> 536aba57ee850236423d09606a01fb73bf231705
