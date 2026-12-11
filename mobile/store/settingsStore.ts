import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyPalette, ThemeMode } from '../constants/theme';

export type Lang = 'en' | 'si' | 'ta';

interface SettingsState {
  lang: Lang;
  theme: ThemeMode;
  rev: number;        // bumps on every theme change so screens re-render
  hydrated: boolean;
  setLang: (l: Lang) => void;
  setTheme: (m: ThemeMode) => void;
  refresh: () => void;
  markHydrated: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      theme: 'system',
      rev: 0,
      hydrated: false,
      setLang: (lang) => set({ lang }),
      setTheme: (theme) => { applyPalette(theme); set((s) => ({ theme, rev: s.rev + 1 })); },
      refresh: () => { applyPalette(get().theme); set((s) => ({ rev: s.rev + 1 })); },
      markHydrated: () => { applyPalette(get().theme); set((s) => ({ hydrated: true, rev: s.rev + 1 })); },
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ lang: s.lang, theme: s.theme }),
      onRehydrateStorage: () => (state) => { state?.markHydrated(); },
    }
  )
);
