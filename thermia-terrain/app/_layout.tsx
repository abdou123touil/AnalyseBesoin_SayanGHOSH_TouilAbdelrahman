import { Stack } from 'expo-router';
import { VisitProvider } from '@/services/store';

export default function Layout() {
  return <VisitProvider><Stack screenOptions={{ headerShown: false }} /></VisitProvider>;
}
