import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'econexa_theme';

export const THEME_OPTIONS = [
  {
    id: 'pulse',
    name: 'Pulse Mode',
    subtitle: 'Midnight Aura · Cyan Glass',
    description: 'Deep ocean-black canvas with futuristic electric cyan accents and subtle glass glow.',
    swatches: {
      bg: '#05090D',
      sidebar: '#080E14',
      card: '#0B1720',
      secondary: '#101E28',
      accent: '#00E5FF',
      accent2: '#00B8D4',
      border: '#1B2933',
      text: '#F4F7FA',
      muted: '#82929E',
      success: '#20D6A0',
      warning: '#FFB547',
      danger: '#FF5C6C',
    },
  },
  {
    id: 'noir',
    name: 'Noir Mode',
    subtitle: 'Executive Obsidian · Gold',
    description: 'Matte obsidian surfaces paired with metallic gold and champagne highlights.',
    swatches: {
      bg: '#080A0A',
      sidebar: '#0B0D0C',
      card: '#111414',
      secondary: '#171A19',
      accent: '#D4AF37',
      accent2: '#F2DFA8',
      border: 'rgba(212, 175, 55, 0.24)',
      text: '#F8F6F0',
      muted: '#9E9B90',
      success: '#20D6A0',
      warning: '#FFB547',
      danger: '#FF5C6C',
    },
  },
];

function normalizeTheme(raw) {
  if (raw === 'pulse' || raw === 'noir') return raw;
  if (raw === 'dark') return 'pulse';
  if (raw === 'light') return 'noir';
  return 'pulse';
}

function readStoredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return normalizeTheme(saved);
  } catch {
    return 'pulse';
  }
}

function applyDocumentTheme(themeId) {
  const root = document.documentElement;
  root.dataset.theme = themeId;
  root.classList.add('dark');
  root.style.colorScheme = 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme);

  useEffect(() => {
    applyDocumentTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next) => {
    const valid = normalizeTheme(next);
    setThemeState(valid);
    applyDocumentTheme(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch {
      // Ignore storage errors
    }
    return valid;
  }, []);

  const toggleTheme = useCallback(() => {
    return setTheme(theme === 'pulse' ? 'noir' : 'pulse');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preference: theme,
        isDark: true,
        isPulse: theme === 'pulse',
        isNoir: theme === 'noir',
        options: THEME_OPTIONS,
        setTheme,
        applyTheme: setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
