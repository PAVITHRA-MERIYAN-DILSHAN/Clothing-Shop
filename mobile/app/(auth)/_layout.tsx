import { Stack } from 'expo-router';
import { C } from '../../constants/theme';
import { useSettings } from '../../store/settingsStore';

export default function AuthLayout() {
  useSettings((s) => s.rev);
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}
