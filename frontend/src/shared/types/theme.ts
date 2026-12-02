export type ThemePreference = 'light' | 'dark' | 'system';

export type ResolvedTheme = 'light' | 'dark';

export interface ThemeContextValue {
  /** Preferência selecionada pelo usuário ('light' | 'dark' | 'system') */
  preference: ThemePreference;
  /** Tema efetivamente aplicado na interface ('light' | 'dark') */
  resolvedTheme: ResolvedTheme;
  /** Atalho booleano indicando se o tema escuro está ativo */
  isDarkMode: boolean;
  /** Atualiza a preferência, persiste em localStorage e alterna `.dark` sem reload */
  setPreference: (preference: ThemePreference) => void;
}
