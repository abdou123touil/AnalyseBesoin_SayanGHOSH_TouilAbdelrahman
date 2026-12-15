import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useVisits } from '@/services/store';

export function Button({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled}
    onPress={onPress} style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}>
    <Text style={secondary ? styles.secondaryLabel : styles.buttonLabel}>{label}</Text>
  </Pressable>;
}

export function Screen({ title, children, back }: { title: string; children?: ReactNode; back?: () => void }) {
  const { state, data } = useVisits();
  return <SafeAreaView style={styles.safe}>
    <View style={styles.header}>
      {back && <Button label="Retour" secondary onPress={back} />}
      <Text style={styles.brand}>Thermia Terrain</Text>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {data && <Text accessibilityLiveRegion="polite" style={styles.status}>{state}</Text>}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {children}
    </ScrollView>
  </SafeAreaView>;
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return <View style={styles.card}><Text style={styles.label}>{title}</Text>{children}</View>;
}
export function Notice({ message }: { message: string }) {
  return message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null;
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8faf8' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: '#113b33' },
  brand: { color: 'white', fontSize: 18, fontWeight: '700' },
  content: { padding: 20, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: '#142d2a' },
  label: { fontSize: 16, fontWeight: '700', color: '#142d2a' },
  status: { color: '#145347', fontWeight: '700' },
  error: { color: '#8a2519', fontWeight: '700' },
  card: { padding: 14, gap: 8, backgroundColor: 'white', borderColor: '#c8d5cf', borderWidth: 1, borderRadius: 12 },
  input: { minHeight: 48, borderColor: '#758e82', borderWidth: 1, borderRadius: 10, padding: 10, backgroundColor: 'white', fontSize: 16, color: '#142d2a' },
  button: { minHeight: 50, minWidth: 48, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#145347', justifyContent: 'center', alignItems: 'center' },
  secondary: { backgroundColor: 'white', borderColor: '#8da29a', borderWidth: 1 },
  disabled: { opacity: 0.55 },
  buttonLabel: { color: 'white', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  secondaryLabel: { color: '#142d2a', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  photo: { width: '100%', height: 165, resizeMode: 'contain' },
  multiline: { minHeight: 125, textAlignVertical: 'top' },
});
