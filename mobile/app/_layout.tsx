import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';
import { registerForPushNotificationsAsync, savePushTokenToServer } from '../src/services/push';
import { syncOfflineData } from '../src/db/sync';
import { startLocationTracking } from '../src/services/location.service';

export default function RootLayout() {
  const { isAuthenticated, isHydrated, hydrate } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  // Hydrate auth state from SecureStore on app start
  useEffect(() => {
    hydrate();
  }, []);

  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to login if not authenticated
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to dashboard if already authenticated
      router.replace('/(tabs)');
      
      // Register for Push & Trigger initial sync
      registerForPushNotificationsAsync().then((token) => {
        if (token) savePushTokenToServer(token);
      });
      syncOfflineData().catch(err => console.error('[Sync] Initial sync failed', err));
      startLocationTracking().catch(err => console.error('[Location] Tracking failed', err));
    }
  }, [isAuthenticated, isHydrated, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="settings/profile" options={{ headerShown: false }} />
      <Stack.Screen name="settings/trade-config" options={{ headerShown: false }} />
      <Stack.Screen name="schedule/index" options={{ headerShown: false }} />
      <Stack.Screen name="schedule/time" options={{ headerShown: false }} />
    </Stack>
  );
}
