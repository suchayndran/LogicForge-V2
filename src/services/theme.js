/**
 * Theme manager — dark theme by default with persisted light-mode toggle.
 */

const THEME_KEY = 'logicforge_v2:theme';
export const THEMES = Object.freeze({ DARK: 'dark', LIGHT: 'light' });

export function getSavedTheme(storage = globalThis.localStorage) {
  try {
    const saved = storage?.getItem(THEME_KEY);
    if (saved === THEMES.LIGHT || saved === THEMES.DARK) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return THEMES.DARK;
}

export function applyTheme(theme, root = globalThis.document?.documentElement) {
  const valid = theme === THEMES.LIGHT ? THEMES.LIGHT : THEMES.DARK;
  if (root) {
    root.dataset.theme = valid;
    root.style.colorScheme = valid;
  }
  return valid;
}

export function setTheme(theme, { storage = globalThis.localStorage, root = globalThis.document?.documentElement } = {}) {
  const applied = applyTheme(theme, root);
  try {
    storage?.setItem(THEME_KEY, applied);
  } catch {
    // Non-fatal if storage is blocked
  }
  return applied;
}

export function toggleTheme(options = {}) {
  const current = options.root?.dataset?.theme || getSavedTheme(options.storage);
  const next = current === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK;
  return setTheme(next, options);
}
