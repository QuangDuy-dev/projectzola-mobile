import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingView } from '@/components/common/StateViews';
import { hydrateApiBaseUrl } from '@/config/env';
import { CallProvider } from '@/features/call/CallContext';
import { authService } from '@/services/api/services';
import { chatHubClient } from '@/services/signalr/chatHubClient';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeContext';

function AppBootstrap() {
  const { isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const token = useAuthStore((s) => s.accessToken);

  const [bootReady, setBootReady] = useState(false);

  // 1. Initial Hydration of Env, Theme, and Auth
  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        await Promise.all([
          hydrateApiBaseUrl(),
          useUiStore.getState().hydrateTheme(),
          useAuthStore.getState().hydrateAuth(),
        ]);

        const currentToken = useAuthStore.getState().accessToken;
        if (currentToken) {
          try {
            const me = await authService.getMe();
            useAuthStore.getState().verifySession(currentToken, me);
          } catch {
            // If getMe fails with 401, apiClient handles it
          }
        }
      } catch (err) {
        console.warn('Bootstrap hydration error:', err);
      } finally {
        if (mounted) {
          setBootReady(true);
        }
      }
    }

    void bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  // 2. SignalR Connection Lifecycle
  useEffect(() => {
    if (bootReady && isAuthenticated && token) {
      void chatHubClient.start();
    } else if (bootReady && !isAuthenticated) {
      void chatHubClient.stop();
    }
  }, [bootReady, isAuthenticated, token]);

  // 3. Auth Guard Navigation
  useEffect(() => {
    if (!bootReady || !isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)' || segments[0] === 'login';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)/messages');
    }
  }, [bootReady, isHydrated, isAuthenticated, segments, router]);

  if (!bootReady) {
    return <LoadingView message="Khởi động Zola..." fullScreen />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="chat/group-settings/[id]" />
        <Stack.Screen name="chat/invite/[code]" />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="profile/[id]" />
        <Stack.Screen name="search" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="sessions" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30_000,
          },
        },
      })
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <CallProvider>
            <AppBootstrap />
          </CallProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
