import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ResolvedTheme, ThemeContextValue, ThemePreference } from '../types/theme';

export const THEME_STORAGE_KEY = 'acolherdigital.theme-preference';
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';

export const ThemeContext = createContext<ThemeContextValue | null>(null);

function isValidThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readStoredPreference(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemePreference(saved)) {
      return saved;
    }
  } catch {
    // Fallback para 'system' quando storage estiver indisponível
  }
  return 'system';
}

function getSystemIsDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_MEDIA_QUERY).matches
  );
}

function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return systemDark ? 'dark' : 'light';
}

function applyDarkClass(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
}

/**
 * Gerenciador central de tema alinhado à Seção 9.6 e 14.2 do DESIGN_v3.md (v3.1).
 *
 * Regras de precedência:
 * 1. Preferência manual salva em `localStorage` (`acolherdigital.theme-preference`).
 * 2. Fallback dinâmico para `window.matchMedia('(prefers-color-scheme: dark)')`.
 *
 * A troca atua exclusivamente sobre a classe `.dark` em `<html>`, sem reload
 * e sem remontagem da árvore React, preservando formulários, abas, drawers e scroll.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredPreference());
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemIsDark());

  const resolvedTheme = resolveTheme(preference, systemDark);
  const isDarkMode = resolvedTheme === 'dark';

  // Sincroniza a classe `.dark` no root sempre que o tema efetivo mudar
  useEffect(() => {
    applyDarkClass(isDarkMode);
  }, [isDarkMode]);

  // Monitora alterações do sistema operacional apenas enquanto a preferência for 'system'
  useEffect(() => {
    if (preference !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [preference]);

  const setPreference = useCallback((nextPreference: ThemePreference) => {
    const safePreference = isValidThemePreference(nextPreference) ? nextPreference : 'system';
    const currentSystemDark = getSystemIsDark();

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, safePreference);
    } catch {
      // Continua funcionando em memória caso storage esteja bloqueado
    }

    setSystemDark(currentSystemDark);
    setPreferenceState(safePreference);
    applyDarkClass(resolveTheme(safePreference, currentSystemDark) === 'dark');
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isDarkMode,
      setPreference,
    }),
    [preference, resolvedTheme, isDarkMode, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
