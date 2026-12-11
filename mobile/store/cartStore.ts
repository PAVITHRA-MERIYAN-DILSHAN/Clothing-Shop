import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CartLine {
  key: string; productId: number; name: string; price: number; image: string | null;
  size: string | null; color: string | null; qty: number; stock: number;
}

interface CartState {
  lines: CartLine[];
  add: (l: Omit<CartLine, 'key'>) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (l) => {
        const key = `${l.productId}-${l.size}-${l.color}`;
        const found = get().lines.find((x) => x.key === key);
        if (found) set({ lines: get().lines.map((x) => (x.key === key ? { ...x, qty: Math.min(x.qty + l.qty, x.stock) } : x)) });
        else set({ lines: [...get().lines, { ...l, key }] });
      },
      setQty: (key, qty) =>
        set({ lines: get().lines.map((x) => (x.key === key ? { ...x, qty: Math.max(1, Math.min(qty, x.stock)) } : x)) }),
      remove: (key) => set({ lines: get().lines.filter((x) => x.key !== key) }),
      clear: () => set({ lines: [] }),
      total: () => get().lines.reduce((s, l) => s + l.price * l.qty, 0),
      count: () => get().lines.reduce((s, l) => s + l.qty, 0),
    }),
    { name: 'cart', storage: createJSONStorage(() => AsyncStorage) }
  )
);
