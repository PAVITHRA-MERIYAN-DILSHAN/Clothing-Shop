import { useSettings } from '../store/settingsStore';

// const s = useS(makeStyles): styles are rebuilt whenever the theme changes
export function useS<T>(make: () => T): T {
  useSettings((st) => st.rev);
  return make();
}
