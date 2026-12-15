import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';

type SignaturePadProps = {
    onSave: (signature: string) => void;
    onEmpty: () => void;
};

export default function SignaturePad({ onSave, onEmpty }: SignaturePadProps) {
    const signatureRef = useRef<any>(null);

    return (
        <View style={styles.container}>
            <SignatureCanvas
                ref={signatureRef}
                onOK={onSave}
                onEmpty={onEmpty}
                descriptionText="Signez ici"
                clearText="Effacer"
                confirmText="Enregistrer"
                webStyle={`
                    .m-signature-pad--footer {
                        display: none;
                    }
                    html, body {
                        margin: 0;
                        padding: 0;
                    }
                `}
                style={styles.canvas}
            />

            <View style={styles.buttons}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Effacer la signature"
                    onPress={() => signatureRef.current?.clearSignature()}
                    style={({ pressed }) => [
                        styles.clearButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.clearButtonText}>Effacer</Text>
                </Pressable>

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Enregistrer la signature"
                    onPress={() => signatureRef.current?.readSignature()}
                    style={({ pressed }) => [
                        styles.saveButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.saveButtonText}>Enregistrer</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    canvas: {
        height: 220,
        width: '100%',
    },
    buttons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 10,
    },
    clearButton: {
        flex: 1,
        minHeight: 52,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: '#256342',
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    clearButtonText: {
        color: '#256342',
        fontSize: 15,
        fontWeight: '800',
    },
    saveButton: {
        flex: 1,
        minHeight: 52,
        borderRadius: 12,
        backgroundColor: '#256342',
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
    },
    pressed: {
        opacity: 0.75,
    },
});