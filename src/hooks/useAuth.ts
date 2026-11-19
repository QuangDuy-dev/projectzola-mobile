import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { authService } from '../services/api/services';
import { chatHubClient } from '../services/signalr/chatHubClient';
import { useAuthStore } from '../stores/authStore';

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { user, accessToken, isAuthenticated, isHydrated, setAuth, clearAuth, updateUser } =
    useAuthStore();

  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user, data.refreshToken);
      queryClient.clear();
      router.replace('/(tabs)/messages');
    },
  });

  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user, data.refreshToken);
      queryClient.clear();
      router.replace('/(tabs)/messages');
    },
  });

  const meQuery = useQuery({
    queryKey: ['auth', 'me', user?.id],
    queryFn: authService.getMe,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const logout = () => {
    void authService.logout().catch(() => undefined);
    clearAuth();
    void chatHubClient.stop();
    queryClient.clear();
    router.replace('/login' as never);
  };

  return {
    user,
    accessToken,
    token: accessToken,
    isAuthenticated,
    isHydrated,
    role: user?.role,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error as Error | null,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error as Error | null,
    logout,
    updateUser,
    updateUserInfo: updateUser,
    refetchMe: meQuery.refetch,
  };
}
