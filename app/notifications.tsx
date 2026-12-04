import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCheck,
  Heart,
  MessageCircle,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { useNotifications } from '@/hooks/useNotifications';
import { friendsService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { NotificationDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';

export default function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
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

  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [handledRequests, setHandledRequests] = useState<
    Record<string, 'accepted' | 'rejected'>
  >({});

  const isFriendRequestReceived = (type?: string) =>
    (type || '').toLowerCase() === 'friendrequestreceived';

  const isFriendRequestAccepted = (type?: string) =>
    (type || '').toLowerCase() === 'friendrequestaccepted';

  const handleFriendRequestAction = async (
    item: NotificationDto,
    action: 'accept' | 'reject'
  ) => {
    const friendshipId = item.relatedEntityId;
    if (!friendshipId || pendingIds[item.id]) return;

    setPendingIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      if (action === 'accept') {
        await friendsService.acceptRequest(friendshipId);
      } else {
        await friendsService.rejectRequest(friendshipId);
      }
      setHandledRequests((prev) => ({
        ...prev,
        [item.id]: action === 'accept' ? 'accepted' : 'rejected',
      }));
      if (!item.isRead) {
        void markAsRead(item.id);
      }
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Không thể xử lý lời mời kết bạn. Lời mời có thể đã được xử lý trước đó.';
      Alert.alert('Thông báo', msg);
    } finally {
      setPendingIds((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleNotificationPress = async (item: NotificationDto) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }

    if (isFriendRequestReceived(item.type)) {
      return;
    }

    if (item.relatedEntityId) {
      const typeLower = (item.type || '').toLowerCase();
      if (isFriendRequestAccepted(item.type)) {
        router.push(`/profile/${item.relatedEntityId}`);
      } else if (typeLower.includes('post') || typeLower.includes('like') || typeLower.includes('comment')) {
        router.push(`/post/${item.relatedEntityId}`);
      } else if (typeLower.includes('follow') || typeLower.includes('user')) {
        router.push(`/profile/${item.relatedEntityId}`);
      } else if (typeLower.includes('chat') || typeLower.includes('message') || typeLower.includes('group')) {
        router.push(`/chat/${item.relatedEntityId}`);
      }
    }
  };

  const renderIcon = (type: string) => {
    if (isFriendRequestAccepted(type)) {
      return <UserCheck size={20} color={colors.success} />;
    }
    if (isFriendRequestReceived(type)) {
      return <UserPlus size={20} color={colors.primary} />;
    }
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
          renderItem={({ item }) => {
            const isFriendReq =
              isFriendRequestReceived(item.type) && Boolean(item.relatedEntityId);
            const handledState = handledRequests[item.id];
            const isBusy = Boolean(pendingIds[item.id]);

            return (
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

                  {isFriendReq ? (
                    handledState ? (
                      <Text
                        style={[
                          styles.handledText,
                          {
                            color:
                              handledState === 'accepted' ? colors.success : colors.muted,
                          },
                        ]}
                      >
                        {handledState === 'accepted'
                          ? 'Đã chấp nhận lời mời kết bạn'
                          : 'Đã từ chối lời mời kết bạn'}
                      </Text>
                    ) : (
                      <View style={styles.friendActionsRow}>
                        <Pressable
                          onPress={() => void handleFriendRequestAction(item, 'accept')}
                          disabled={isBusy}
                          style={[
                            styles.friendAcceptBtn,
                            { backgroundColor: colors.primary, opacity: isBusy ? 0.7 : 1 },
                          ]}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Check size={14} color="#FFFFFF" />
                              <Text style={styles.friendAcceptText}>Chấp nhận</Text>
                            </>
                          )}
                        </Pressable>

                        <Pressable
                          onPress={() => void handleFriendRequestAction(item, 'reject')}
                          disabled={isBusy}
                          style={[
                            styles.friendRejectBtn,
                            {
                              backgroundColor: colors.surfaceSecondary,
                              borderColor: colors.border,
                              opacity: isBusy ? 0.7 : 1,
                            },
                          ]}
                        >
                          <X size={14} color={colors.textSecondary} />
                          <Text
                            style={[styles.friendRejectText, { color: colors.textSecondary }]}
                          >
                            Từ chối
                          </Text>
                        </Pressable>
                      </View>
                    )
                  ) : null}
                </View>

                {!item.isRead ? (
                  <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                ) : null}
              </Pressable>
            );
          }}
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
  friendActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  friendAcceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    height: 32,
    borderRadius: Radius.full,
  },
  friendAcceptText: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '700',
  },
  friendRejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  friendRejectText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  handledText: {
    ...Typography.xs,
    fontWeight: '600',
    marginTop: Spacing.xs,
  },
});
