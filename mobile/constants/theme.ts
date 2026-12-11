import { Appearance } from 'react-native';

const light = {
  bg: '#F3F4F0', card: '#FFFFFF', ink: '#121A16', muted: '#6B746F', line: '#E1E4DD',
  accent: '#2F4BFF', sale: '#D93D3D', ok: '#1E8E5A', warn: '#C98A00', onInk: '#FFFFFF', placeholder: '#E8EBE5',
};
const dark = {
  bg: '#0E1411', card: '#18201C', ink: '#EEF1EC', muted: '#98A39D', line: '#2B3530',
  accent: '#8C9BFF', sale: '#FF7A7A', ok: '#4CC38A', warn: '#E0B13D', onInk: '#0E1411', placeholder: '#222B26',
};

export type ThemeMode = 'light' | 'dark' | 'system';

// C is one shared object. applyPalette() swaps its values; screens re-render through useS().
export const C = { ...light, mode: 'light' as 'light' | 'dark' };

export function applyPalette(mode: ThemeMode) {
  const m = mode === 'system' ? (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light') : mode;
  Object.assign(C, m === 'dark' ? dark : light, { mode: m });
}
