import { View } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';

export default function SignaturePad({ onSave, onEmpty }: { onSave: (value: string) => void; onEmpty: () => void }) {
  return <View style={{ height: 270 }}>
    <SignatureCanvas onOK={onSave} onEmpty={onEmpty} descriptionText="Signature du client"
      clearText="Effacer" confirmText="Enregistrer" />
  </View>;
}
