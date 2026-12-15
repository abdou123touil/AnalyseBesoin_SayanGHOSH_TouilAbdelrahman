import { Stack } from 'expo-router';
import { VisitProvider } from '@/services/store';
import { ThemeProvider } from '@/services/theme';

export default function Layout() {
  return (
    <ThemeProvider>
      <VisitProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </VisitProvider>
    </ThemeProvider>
  );
}