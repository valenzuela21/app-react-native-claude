import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { validateEnvConfig } from '@/core/config/env';
import { createQueryClient } from '@/core/query/query-client';
import { useAuthStore } from '@/core/store/slices/auth.slice';
import { registerLocationUploader } from '@/core/synchronization/sync.service';
import { startSyncScheduler } from '@/core/synchronization/sync.scheduler';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { locationUploader } from '@/features/tracking/data/datasources/location.remote.datasource';

/**
 * Root layout and composition root.
 *
 * Wiring that crosses layers happens here, once: the synchronization core is
 * given its transport, and the session drives which routes exist.
 */

SplashScreen.preventAutoHideAsync();

// Injected at module load so a pass triggered during startup already has a
// transport available.
registerLocationUploader(locationUploader);

if (__DEV__) {
  for (const issue of validateEnvConfig()) {
    // Startup configuration validation (`security.md` §11). Only configuration
    // shape is logged here — never tokens, headers or payloads.
    const log = issue.level === 'error' ? console.error : console.warn;
    log(`[config] ${issue.message}`);
  }
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  // Per-mount client so server rendering never shares a cache between requests.
  const [queryClient] = useState(createQueryClient);

  const status = useAuthStore((state) => state.status);
  const restore = useAuthStore((state) => state.restore);
  const isAuthenticated = status === 'authenticated';

  useEffect(() => {
    void restore();
  }, [restore]);

  useEffect(() => {
    if (status === 'restoring') {
      return;
    }

    // The splash stays up until the session is resolved, so the login screen
    // never flashes before a restored session appears.
    void SplashScreen.hideAsync().catch(() => undefined);
  }, [status]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // Started only while signed in: the scheduler must never run without a
    // session to attribute records to.
    const scheduler = startSyncScheduler(
      () => useAuthStore.getState().user?.identityKey ?? null
    );

    return () => scheduler.stop();
  }, [isAuthenticated]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          {/* Signed-out users are sent to the login screen. */}
          <Stack.Protected guard={isAuthenticated} redirectTo="login">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="vehicle/[vehicleId]"
              options={{ headerShown: true, title: 'Vehículo' }}
            />
            {/* Pushed rather than presented modally: the vehicle form replaces
                itself with the new vehicle's detail on success, which only
                behaves predictably inside the same stack. */}
            <Stack.Screen
              name="vehicle/new"
              options={{ headerShown: true, title: 'Nuevo vehículo' }}
            />
            <Stack.Screen
              name="company/index"
              options={{ headerShown: true, title: 'Empresas' }}
            />
            {/* The list offers the same creation form in a modal; this route
                stays because it is a real URL that survives a deep link and a
                web reload. */}
            <Stack.Screen
              name="company/new"
              options={{ headerShown: true, title: 'Nueva empresa' }}
            />
          </Stack.Protected>

          {/* Signed-in users have no reason to see the login screen again. */}
          <Stack.Protected guard={!isAuthenticated} redirectTo="(tabs)">
            <Stack.Screen name="login" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
