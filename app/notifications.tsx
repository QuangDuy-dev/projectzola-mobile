import React from 'react';
import {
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
  Bell,
  CheckCheck,
  Heart,
  MessageCircle,
  UserPlus,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { useNotifications } from '@/hooks/useNotifications';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { NotificationDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    refetch,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const handleNotificationPress = async (item: NotificationDto) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }

    if (item.relatedEntityId) {
      const typeLower = (item.type || '').toLowerCase();
      if (typeLower.includes('post') || typeLower.includes('like') || typeLower.includes('comment')) {
        router.push(`/post/${item.relatedEntityId}`);
      } else if (typeLower.includes('follow') || typeLower.includes('user')) {
        router.push(`/profile/${item.relatedEntityId}`);
      } else if (typeLower.includes('chat') || typeLower.includes('message') || typeLower.includes('group')) {
        router.push(`/chat/${item.relatedEntityId}`);
      }
    }
  };

  const renderIcon = (type: string) => {
    const t = (type || '').toLowerCase();
    if (t.includes('like')) {
      return <Heart size={20} color="#EF4444" fill="#EF4444" />;
    }
    if (t.includes('comment') || t.includes('message')) {
      return <MessageCircle size={20} color={colors.primary} />;
    }
    if (t.includes('follow')) {
      return <UserPlus size={20} color={colors.success} />;
    }
    return <Bell size={20} color={colors.primary} />;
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
        <Text style={styles.headerTitle}>Thông báo</Text>

        {unreadCount > 0 ? (
          <Pressable
            onPress={() => void markAllAsRead()}
            style={styles.markAllBtn}
            hitSlop={8}
          >
            <CheckCheck size={16} color="#FFFFFF" />
            <Text style={styles.markAllText}>Đọc tất cả</Text>
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Content */}
      {isLoading && notifications.length === 0 ? (
        <LoadingView message="Đang tải thông báo..." fullScreen />
      ) : error ? (
        <ErrorView
          title="Không thể tải thông báo"
          message={error.message}
          onRetry={refetch}
          fullScreen
        />
      ) : notifications.length === 0 ? (
        <EmptyView
          title="Chưa có thông báo"
          description="Các thông báo mới về tương tác và tin nhắn sẽ xuất hiện ở đây."
          fullScreen
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleNotificationPress(item)}
              style={({ pressed }) => [
                styles.itemRow,
                {
                  backgroundColor: item.isRead
                    ? pressed
                      ? colors.pressed
                      : colors.surface
                    : isDark
                      ? `${colors.primaryDark}25`
                      : '#EDF5FF',
                  borderBottomColor: colors.divider,
                },
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: item.isRead
                      ? colors.surfaceSecondary
                      : colors.primaryLight,
                  },
                ]}
              >
                {renderIcon(item.type)}
              </View>

              <View style={styles.textCol}>
                <Text
                  style={[
                    styles.itemTitle,
                    { color: colors.text, fontWeight: item.isRead ? '600' : '700' },
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={[styles.itemContent, { color: colors.textSecondary }]}>
                  {item.content}
                </Text>
                <Text style={[styles.itemTime, { color: colors.muted }]}>
                  {formatRelativeTime(item.createdAt)}
                </Text>
              </View>

              {!item.isRead ? <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} /> : null}
            </Pressable>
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
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  markAllText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: Spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  itemTitle: {
    ...Typography.sm,
    marginBottom: 2,
  },
  itemContent: {
    ...Typography.xs,
    lineHeight: 18,
    marginBottom: 4,
  },
  itemTime: {
    fontSize: 10,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
