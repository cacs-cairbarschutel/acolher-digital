/**
 * Inicialização síncrona do tema antes do primeiro paint (previne FOUC).
 * Arquivo estático dedicado compatível com CSP estrita (DESIGN_v3.md v3.1 Seção 9.6.3 e 14.2).
 */
(function initThemePreference() {
  var STORAGE_KEY = 'acolherdigital.theme-preference';
  var pref = 'system';

  try {
    var saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      pref = saved;
    }
  } catch (_) {
    // Fallback seguro para 'system' em ambientes com storage restrito
  }

  var systemDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  var isDarkMode = pref === 'dark' || (pref === 'system' && systemDark);

  document.documentElement.classList.toggle('dark', isDarkMode);
})();
