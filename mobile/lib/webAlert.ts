import { Alert, Platform } from 'react-native';

// react-native-web ships Alert.alert as an empty function, so on the web every message and confirm dialog
// is silent. This swaps it for the browser's own alert/confirm. Phones are not affected.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  (Alert as any).alert = (title: string, message?: string, buttons?: any[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    if (!buttons || buttons.length === 0) { window.alert(text); return; }
    if (buttons.length === 1) { window.alert(text); buttons[0].onPress?.(); return; }
    const cancel = buttons.find((b) => b.style === 'cancel');
    const actions = buttons.filter((b) => b !== cancel);
    // go through the real choices one by one; "Cancel" in the browser box means "not this one"
    for (const b of actions) {
      const q = actions.length === 1 ? text : `${text}\n\n${b.text}?`;
      if (window.confirm(q)) { b.onPress?.(); return; }
    }
    cancel?.onPress?.();
  };
}
