import React, { useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  MessageCircle,
  Rss,
  UserCheck,
  UserPlus,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { PostCard } from '@/features/feed/PostCard';
import { chatService, userService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { PostDto, PublicUserProfileDto } from '@/types';
import { getFriendButtonLabel, performFriendAction } from '@/utils/friendHelpers';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function PublicProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const [profile, setProfile] = useState<PublicUserProfileDto | null>(null);
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowingPending, setIsFollowingPending] = useState(false);
  const [isFriendPending, setIsFriendPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isMe = currentUserId && id?.toLowerCase() === currentUserId.toLowerCase();

  const fetchProfileAndPosts = async () => {
    if (!id) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [profileData, postsData] = await Promise.all([
        userService.getPublicProfile(id),
        userService.getUserPosts(id, { page: 1, pageSize: 30 }),
      ]);
      setProfile(profileData);
      setPosts(postsData.items || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải hồ sơ';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchProfileAndPosts();
  }, [id]);

  const handleToggleFollow = async () => {
    if (!id || !profile || isFollowingPending) return;
    setIsFollowingPending(true);
    try {
      if (profile.isFollowing) {
        await userService.unfollow(id);
        setProfile({
          ...profile,
          isFollowing: false,
          followerCount: Math.max(0, profile.followerCount - 1),
        });
      } else {
        await userService.follow(id);
        setProfile({
          ...profile,
          isFollowing: true,
          followerCount: profile.followerCount + 1,
        });
      }
    } catch (err) {
      console.warn('Failed to toggle follow:', err);
    } finally {
      setIsFollowingPending(false);
    }
  };

  const executeFriendAction = async () => {
    if (!id || !profile || isFriendPending) return;
    const prevStatus = profile.friendshipStatus ?? 'None';
    setIsFriendPending(true);
    try {
      const next = await performFriendAction({
        targetUserId: id,
        currentStatus: prevStatus,
        friendRequestId: profile.friendRequestId,
      });

      const currentCount = profile.friendCount ?? 0;
      let nextFriendCount = currentCount;
      if (prevStatus !== 'Accepted' && next.friendshipStatus === 'Accepted') {
        nextFriendCount = currentCount + 1;
      } else if (prevStatus === 'Accepted' && next.friendshipStatus !== 'Accepted') {
        nextFriendCount = Math.max(0, currentCount - 1);
      }

      setProfile({
        ...profile,
        friendshipStatus: next.friendshipStatus,
        friendRequestId: next.friendRequestId,
        friendCount: nextFriendCount,
      });

      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái kết bạn.';
      Alert.alert('Lỗi', msg);
    } finally {
      setIsFriendPending(false);
    }
  };

  const handleFriendPress = () => {
    if (!profile || isFriendPending) return;
    if (profile.friendshipStatus === 'Accepted') {
      Alert.alert(
        'Hủy kết bạn',
        `Bạn có chắc chắn muốn hủy kết bạn với ${profile.displayName}?`,
        [
          { text: 'Không', style: 'cancel' },
          {
            text: 'Hủy kết bạn',
            style: 'destructive',
            onPress: () => void executeFriendAction(),
          },
        ]
      );
      return;
    }
    void executeFriendAction();
  };

  const handleStartChat = async () => {
    if (!id) return;
    try {
      const conv = await chatService.getOrCreateConversation(id);
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      console.warn('Failed to start chat:', err);
    }
  };

  if (isLoading) {
    return <LoadingView message="Đang tải hồ sơ..." fullScreen />;
  }

  if (errorMessage || !profile) {
    return (
      <ErrorView
        title="Không tìm thấy người dùng"
        message={errorMessage || 'Người dùng này không tồn tại.'}
        retryLabel="Quay lại"
        onRetry={() => router.back()}
        fullScreen
      />
    );
  }

  const avatarUri = resolveMediaUrl(profile.avatarUrl);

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
        <Text style={styles.headerTitle}>{profile.displayName}</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.scrollList}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => {
              void fetchProfileAndPosts();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
            <UserAvatar uri={avatarUri} name={profile.displayName} size={84} />
            <Text style={[styles.displayName, { color: colors.text }]}>
              {profile.displayName}
            </Text>
            <Text style={[styles.username, { color: colors.muted }]}>
              @{profile.username}
            </Text>

            {profile.bio ? (
              <Text style={[styles.bioText, { color: colors.textSecondary }]}>
                {profile.bio}
              </Text>
            ) : null}

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {profile.friendCount ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Bạn bè</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {profile.followerCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Người theo dõi</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {profile.followingCount}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Đang theo dõi</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: colors.text }]}>
                  {profile.postCount || posts.length}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>Bài viết</Text>
              </View>
            </View>

            {/* Actions for other user: 2 independent Friend + Follow buttons, plus Message */}
            {!isMe ? (
              <View style={styles.actionsWrapper}>
                <View style={styles.actionButtonsRow}>
                  {/* Friend Button */}
                  {(() => {
                    const fStatus = profile.friendshipStatus ?? 'None';
                    const isAccepted = fStatus === 'Accepted';
                    const isPendingSent = fStatus === 'PendingSent';
                    const isPendingReceived = fStatus === 'PendingReceived';
                    const btnBg = isAccepted || isPendingSent
                      ? colors.surfaceSecondary
                      : isPendingReceived
                        ? colors.success
                        : colors.primary;
                    const textColor = isAccepted || isPendingSent ? colors.text : '#FFFFFF';
                    return (
                      <Pressable
                        onPress={handleFriendPress}
                        disabled={isFriendPending}
                        style={[
                          styles.primaryActionBtn,
                          {
                            backgroundColor: btnBg,
                            borderWidth: isAccepted || isPendingSent ? 1 : 0,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {isFriendPending ? (
                          <ActivityIndicator size="small" color={textColor} />
                        ) : (
                          <>
                            {isAccepted ? (
                              <UserCheck size={17} color={colors.success} />
                            ) : isPendingSent ? (
                              <Clock size={17} color={colors.muted} />
                            ) : (
                              <UserPlus size={17} color="#FFFFFF" />
                            )}
                            <Text style={[styles.actionBtnText, { color: textColor }]}>
                              {getFriendButtonLabel(fStatus)}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    );
                  })()}

                  {/* Follow Button (independent from Friend) */}
                  <Pressable
                    onPress={handleToggleFollow}
                    disabled={isFollowingPending}
                    style={[
                      styles.primaryActionBtn,
                      {
                        backgroundColor: profile.isFollowing
                          ? colors.surfaceSecondary
                          : colors.primaryLight,
                        borderWidth: 1,
                        borderColor: profile.isFollowing ? colors.border : colors.primary,
                      },
                    ]}
                  >
                    {isFollowingPending ? (
                      <ActivityIndicator
                        size="small"
                        color={profile.isFollowing ? colors.text : colors.primary}
                      />
                    ) : (
                      <>
                        <Rss
                          size={17}
                          color={profile.isFollowing ? colors.text : colors.primary}
                        />
                        <Text
                          style={[
                            styles.actionBtnText,
                            { color: profile.isFollowing ? colors.text : colors.primary },
                          ]}
                        >
                          {profile.isFollowing ? 'Đang theo dõi' : 'Theo dõi'}
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>

                {/* Message Button */}
                <Pressable
                  onPress={handleStartChat}
                  style={[styles.messageActionBtn, { backgroundColor: colors.primaryLight }]}
                >
                  <MessageCircle size={18} color={colors.primary} />
                  <Text style={[styles.actionBtnText, { color: colors.primary }]}>Nhắn tin</Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={[styles.postsSectionTitle, { color: colors.textSecondary }]}>
              BÀI VIẾT ({posts.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyView
            title="Chưa có bài viết nào"
            description="Người dùng này chưa đăng bài viết nào."
            fullScreen={false}
          />
        }
        renderItem={({ item }) => (
          <PostCard post={item} currentUserId={currentUserId} />
        )}
      />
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
  scrollList: {
    padding: Spacing.md,
  },
  profileCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  displayName: {
    ...Typography.lg,
    fontWeight: '700',
    marginTop: Spacing.sm,
  },
  username: {
    ...Typography.xs,
    marginTop: 2,
  },
  bioText: {
    ...Typography.sm,
    textAlign: 'center',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
    width: '100%',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    ...Typography.md,
    fontWeight: '700',
  },
  statLabel: {
    ...Typography.xs,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
  },
  actionsWrapper: {
    width: '100%',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    width: '100%',
  },
  primaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: Radius.full,
  },
  messageActionBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: Radius.full,
  },
  actionBtnText: {
    ...Typography.sm,
    fontWeight: '700',
  },
  postsSectionTitle: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: Spacing.sm,
  },
});
