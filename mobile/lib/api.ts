import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.100:4000/api';
export const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

export const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use(async (cfg) => {
  const t = await AsyncStorage.getItem('token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export const imgUrl = (u?: string | null) =>
  !u ? 'https://placehold.co/600x800/png?text=No+image' : u.startsWith('http') ? u : SERVER_URL + u;

export const errMsg = (e: any) =>
  e?.response?.data?.message ?? (e?.message === 'Network Error' ? 'Cannot reach the server. Check your Wi-Fi and API URL.' : e?.message) ?? 'Something went wrong';

export const money = (n: number | string) =>
  `LKR ${Number(n).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function uploadImage(uri: string): Promise<string> {
  const fd = new FormData();
  if (Platform.OS === 'web') {
    // the browser needs a real file (Blob). It sets the multipart boundary itself, so no Content-Type header here.
    const blob = await (await fetch(uri)).blob();
    fd.append('file', blob, 'photo.' + ((blob.type.split('/')[1] || 'jpeg').replace('jpeg', 'jpg')));
    const { data } = await api.post('/upload', fd);
    return data.url;
  }
  fd.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as any);
  const { data } = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  return data.url;
}
