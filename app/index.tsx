import React from 'react';
import { Redirect } from 'expo-router';
import { LoadingView } from '@/components/common/StateViews';
import { useAuthStore } from '@/stores/authStore';

export default function IndexScreen() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isHydrated) {
    return <LoadingView message="Khởi động Zola..." fullScreen />;
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/messages" />;
  }

  return <Redirect href="/(auth)/login" />;
}
