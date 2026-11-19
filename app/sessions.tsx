import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle,
  Globe,
  Laptop,
  LogOut,
  Smartphone,
  Trash2,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { UserSessionDto } from '@/types';
import { formatDateTime } from '@/utils/formatters';

export default function SessionsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { logout } = useAuth();

  const [sessions, setSessions] = useState<UserSessionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchSessions = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await authService.getSessions();
      setSessions(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách phiên';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchSessions();
  }, []);

  const handleRevokeSession = (sessionId: string, deviceInfo: string) => {
    Alert.alert('Thu hồi phiên đăng nhập', `Đăng xuất khỏi thiết bị "${deviceInfo}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Thu hồi',
        style: 'destructive',
        onPress: async () => {
          try {
            await authService.revokeSession(sessionId);
            setSessions((prev) => prev.filter((s) => s.id !== sessionId));
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Lỗi thu hồi phiên';
            Alert.alert('Lỗi', msg);
          }
        },
      },
    ]);
  };

  const handleLogoutAllOther = () => {
    Alert.alert(
      'Đăng xuất thiết bị khác',
      'Bạn có chắc chắn muốn đăng xuất khỏi tất cả các thiết bị khác?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logoutAll(true);
              void fetchSessions();
              Alert.alert('Thành công', 'Đã đăng xuất khỏi tất cả các thiết bị khác.');
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'Lỗi đăng xuất';
              Alert.alert('Lỗi', msg);
            }
          },
        },
      ]
    );
  };

  const handleLogoutAllEverywhere = () => {
    Alert.alert(
      'Đăng xuất tất cả thiết bị',
      'Bạn có chắc chắn muốn đăng xuất khỏi tất cả thiết bị (bao gồm thiết bị này)?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đăng xuất tất cả',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logoutAll(false);
              logout();
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'Lỗi đăng xuất';
              Alert.alert('Lỗi', msg);
            }
          },
        },
      ]
    );
  };

  const getDeviceIcon = (deviceInfo: string) => {
    const d = deviceInfo.toLowerCase();
    if (d.includes('phone') || d.includes('android') || d.includes('ios') || d.includes('mobile')) {
      return <Smartphone size={22} color={colors.primary} />;
    }
    if (d.includes('pc') || d.includes('mac') || d.includes('windows') || d.includes('desktop')) {
      return <Laptop size={22} color={colors.primary} />;
    }
    return <Globe size={22} color={colors.primary} />;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Phiên đăng nhập</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Main Content */}
      {isLoading && sessions.length === 0 ? (
        <LoadingView message="Đang tải danh sách thiết bị..." fullScreen />
      ) : errorMessage ? (
        <ErrorView
          title="Lỗi tải danh sách phiên"
          message={errorMessage}
          onRetry={fetchSessions}
          fullScreen
        />
      ) : sessions.length === 0 ? (
        <EmptyView
          title="Không có phiên đăng nhập"
          description="Hiện tại chỉ có thiết bị này đang đăng nhập."
          fullScreen
        />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => {
                void fetchSessions();
              }}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            sessions.length > 1 ? (
              <View style={styles.headerButtonsCol}>
                <Pressable
                  onPress={handleLogoutAllOther}
                  style={[styles.logoutAllBtn, { backgroundColor: `${colors.danger}15` }]}
                >
                  <LogOut size={16} color={colors.danger} />
                  <Text style={[styles.logoutAllText, { color: colors.danger }]}>
                    Đăng xuất tất cả thiết bị khác
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleLogoutAllEverywhere}
                  style={[styles.logoutAllBtn, { backgroundColor: `${colors.danger}20` }]}
                >
                  <Trash2 size={16} color={colors.danger} />
                  <Text style={[styles.logoutAllText, { color: colors.danger }]}>
                    Đăng xuất tất cả thiết bị (kể cả hiện tại)
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View style={[styles.sessionCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                {getDeviceIcon(item.deviceInfo)}
              </View>

              <View style={styles.sessionInfoCol}>
                <View style={styles.deviceRow}>
                  <Text style={[styles.deviceName, { color: colors.text }]}>
                    {item.deviceInfo || 'Thiết bị không rõ'}
                  </Text>
                  {item.isCurrent ? (
                    <View style={[styles.currentBadge, { backgroundColor: `${colors.success}20` }]}>
                      <CheckCircle size={12} color={colors.success} />
                      <Text style={[styles.currentBadgeText, { color: colors.success }]}>
                        Hiện tại
                      </Text>
                    </View>
                  ) : undefined}
                </View>

                {item.ipAddress ? (
                  <Text style={[styles.metaText, { color: colors.muted }]}>
                    IP: {item.ipAddress}
                  </Text>
                ) : undefined}

                <Text style={[styles.metaText, { color: colors.muted }]}>
                  Đăng nhập: {formatDateTime(item.createdAt)}
                </Text>

                <Text style={[styles.metaText, { color: colors.muted }]}>
                  Hoạt động cuối: {formatDateTime(item.lastUsedAt)}
                </Text>
              </View>

              {!item.isCurrent ? (
                <Pressable
                  onPress={() => handleRevokeSession(item.id, item.deviceInfo)}
                  hitSlop={8}
                  style={styles.revokeBtn}
                  accessibilityLabel="Thu hồi phiên"
                >
                  <Trash2 size={18} color={colors.danger} />
                </Pressable>
              ) : undefined}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  headerTitle: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  headerButtonsCol: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  logoutAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
  },
  logoutAllText: {
    ...Typography.sm,
    fontWeight: '700',
  },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionInfoCol: {
    flex: 1,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  deviceName: {
    ...Typography.sm,
    fontWeight: '700',
  },
  currentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  currentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 11,
    marginTop: 2,
  },
  revokeBtn: {
    padding: Spacing.sm,
  },
});
