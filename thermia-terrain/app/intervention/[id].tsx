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
