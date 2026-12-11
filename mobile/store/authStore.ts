import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';
import { User } from '../lib/types';

interface AuthState {
  user: User | null;
  token: string | null;
  ready: boolean;
  init: () => Promise<void>;
  setSession: (token: string, user: User) => Promise<void>;
  setUser: (user: User) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const saveUser = (u: User) => AsyncStorage.setItem('user', JSON.stringify(u));

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  ready: false,

  // keeps the last known user (so the right screens open offline), then asks the server for the fresh role
  init: async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) return set({ ready: true });
    let cached: User | null = null;
    try { cached = JSON.parse((await AsyncStorage.getItem('user')) ?? 'null'); } catch {}
    set({ token, user: cached });
    try {
      const { data } = await api.get('/auth/me');
      await saveUser(data);
      set({ user: data, ready: true });
    } catch (e: any) {
      if (e?.response?.status === 401) {
        await AsyncStorage.multiRemove(['token', 'user']);
        set({ token: null, user: null, ready: true });
      } else set({ ready: true });
    }
  },

  setSession: async (token, user) => {
    await AsyncStorage.multiSet([['token', token], ['user', JSON.stringify(user)]]);
    set({ token, user });
  },

  setUser: (user) => { saveUser(user); set({ user }); },

  // called when the app comes back to the foreground, so a role changed in the database shows up at once
  refresh: async () => {
    if (!get().token) return;
    try {
      const { data } = await api.get('/auth/me');
      await saveUser(data);
      set({ user: data });
    } catch (e: any) {
      if (e?.response?.status === 401) await get().logout();
    }
  },

  logout: async () => {
    await AsyncStorage.multiRemove(['token', 'user']);
    set({ token: null, user: null });
  },
}));
