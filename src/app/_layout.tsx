import { Archivo_400Regular, Archivo_500Medium, Archivo_600SemiBold, Archivo_700Bold } from '@expo-google-fonts/archivo';
import { useFonts } from 'expo-font';
import { router, Stack, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C, T, ToastProvider } from '@/components/ui';
import { frame, SessionProvider } from '@/lib/store';

export default function Layout() {
  const [loaded, failed] = useFonts({ Archivo_400Regular, Archivo_500Medium, Archivo_600SemiBold, Archivo_700Bold });
  // The "all together" page moves its phones from screen to screen.
  useEffect(() => {
    if (!frame) return;
    const go = (e: MessageEvent) => { if (e.origin === window.location.origin && typeof e.data?.go === 'string') router.replace(e.data.go as Href); };
    window.addEventListener('message', go); return () => window.removeEventListener('message', go);
  }, []);
  if (!loaded && !failed) return null;
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ToastProvider>
          <View style={{ flex: 1, backgroundColor: C.bg }}>
            {Platform.OS === 'web' && !frame ? <View style={{ backgroundColor: C.ink, paddingVertical: 5, paddingHorizontal: 12 }}><T size={12} w={500} c={C.white} style={{ textAlign: 'center' }}>Design concept with sample data. Not an official Mygate app.</T></View> : null}
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
          </View>
        </ToastProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
