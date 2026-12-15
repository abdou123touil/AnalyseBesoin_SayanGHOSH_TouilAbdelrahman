import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import AsyncStorage from './storage';

export type ThemeMode = 'light' | 'dark';

const palettes = {
  light: {
    background: '#F4F6F2',
    surface: '#FFFFFF',
    surfaceAlt: '#E8F2EB',
    text: '#17251E',
    muted: '#65736A',
    primary: '#256342',
    header: '#113B33',
    border: '#DCE4DD',
    error: '#8A2519',
  },
  dark: {
    background: '#101714',
    surface: '#19241F',
    surfaceAlt: '#243A2F',
    text: '#F2F7F3',
    muted: '#B0BDB5',
    primary: '#69C08A',
    header: '#0C2822',
    border: '#34443B',
    error: '#FF9A90',
  },
};

type ThemeContextValue = {
  mode: ThemeMode;
  colors: typeof palettes.light;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const themeStorageKey = 'thermia.theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    AsyncStorage.getItem(themeStorageKey)
      .then(saved => {
        if (saved === 'light' || saved === 'dark') {
          setMode(saved);
        }
      })
      .catch(() => undefined);
  }, []);

  function toggleTheme() {
    setMode(current => {
      const next = current === 'light' ? 'dark' : 'light';
      void AsyncStorage.setItem(themeStorageKey, next).catch(() => undefined);
      return next;
    });
  }

  return (
    <ThemeContext.Provider
      value={{ mode, colors: palettes[mode], toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const theme = useContext(ThemeContext);

  if (!theme) {
    throw new Error('ThemeProvider est requis.');
  }

  return theme;
}