import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Clock,
  Compass,
  Search,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { EmptyView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useDebounce } from '@/hooks/useDebounce';
import { searchService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { UnifiedSearchResponse, UserSearchDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';
import { getFriendButtonLabel, performFriendAction } from '@/utils/friendHelpers';
import { resolveMediaUrl } from '@/utils/mediaUrl';

type SearchTab = 'all' | 'users' | 'posts' | 'conversations';

export default function SearchScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [results, setResults] = useState<UnifiedSearchResponse | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [pendingFriendIds, setPendingFriendIds] = useState<Record<string, boolean>>({});

  // Suggestions fetch on typing
  useEffect(() => {
    const clean = debouncedQuery.trim();
    if (!clean) {
      setSuggestions([]);
      setResults(null);
      return;
    }

    setIsSearching(true);
    searchService
      .getSuggestions(clean)
      .then((sug) => {
        const list: string[] = [];
        sug.users?.forEach((u) => list.push(u.displayName || u.username));
        sug.posts?.forEach((p) => {
          if (p.content) list.push(p.content.slice(0, 30));
        });
        setSuggestions(Array.from(new Set(list)).slice(0, 5));
      })
      .catch(() => undefined);

    // Unified Search fetch
    searchService
      .unifiedSearch({ q: clean, pageSize: 20 })
      .then(setResults)
      .catch(() => undefined)
      .finally(() => setIsSearching(false));
  }, [debouncedQuery]);

  const usersList = results?.users?.items || [];
  const postsList = results?.posts?.items || [];
  const convsList = results?.conversations?.items || [];

  const hasAnyResults = usersList.length > 0 || postsList.length > 0 || convsList.length > 0;

  const handleUserFriendAction = async (user: UserSearchDto) => {
    const status = user.friendshipStatus ?? 'None';
    if (status === 'Accepted') {
      router.push(`/profile/${user.id}`);
      return;
    }
    if (pendingFriendIds[user.id]) return;

    setPendingFriendIds((prev) => ({ ...prev, [user.id]: true }));
    try {
      const next = await performFriendAction({
        targetUserId: user.id,
        currentStatus: status,
        friendRequestId: user.friendRequestId,
      });

      setResults((prev) => {
        if (!prev?.users?.items) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            items: prev.users.items.map((u) =>
              u.id === user.id
                ? {
                    ...u,
                    friendshipStatus: next.friendshipStatus,
                    friendRequestId: next.friendRequestId,
                    friendCount:
                      next.friendshipStatus === 'Accepted'
                        ? (u.friendCount ?? 0) + 1
                        : u.friendCount,
                  }
                : u
            ),
          },
        };
      });

      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật lời mời kết bạn.';
      Alert.alert('Lỗi', msg);
    } finally {
      setPendingFriendIds((prev) => ({ ...prev, [user.id]: false }));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header Search Input */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressable>

        <View style={styles.inputWrapper}>
          <Search size={18} color="rgba(255, 255, 255, 0.8)" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm kiếm bạn bè, bài viết, nhóm..."
            placeholderTextColor="rgba(255, 255, 255, 0.7)"
            autoFocus
            style={styles.textInput}
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color="rgba(255, 255, 255, 0.8)" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Tabs Row */}
      {query.trim().length > 0 ? (
        <View style={[styles.tabsBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <Pressable
            onPress={() => setActiveTab('all')}
            style={[styles.tabItem, activeTab === 'all' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'all' ? colors.primary : colors.muted }]}>
              Tất cả
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('users')}
            style={[styles.tabItem, activeTab === 'users' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'users' ? colors.primary : colors.muted }]}>
              Mọi người ({usersList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('posts')}
            style={[styles.tabItem, activeTab === 'posts' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'posts' ? colors.primary : colors.muted }]}>
              Bài viết ({postsList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('conversations')}
            style={[styles.tabItem, activeTab === 'conversations' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'conversations' ? colors.primary : colors.muted }]}>
              Nhóm/Chat ({convsList.length})
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Main Content Area */}
      {isSearching ? (
        <LoadingView message="Đang tìm kiếm..." fullScreen />
      ) : !query.trim() ? (
        <EmptyView
          title="Tìm kiếm trên Zola"
          description="Nhập từ khóa để tìm bạn bè, bài viết và các nhóm trò chuyện."
          fullScreen
        />
      ) : !hasAnyResults ? (
        <EmptyView
          title="Không tìm thấy kết quả"
          description={`Không có kết quả phù hợp với từ khóa "${query}".`}
          fullScreen
        />
      ) : (
        <ScrollView contentContainerStyle={styles.resultsScroll}>
          {/* People Section */}
          {(activeTab === 'all' || activeTab === 'users') && usersList.length > 0 ? (
            <View style={[styles.sectionBox, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeaderRow}>
                <User size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  MỌI NGƯỜI ({usersList.length})
                </Text>
              </View>

              {usersList.map((user) => {
                const avatarUri = resolveMediaUrl(user.avatarUrl);
                const isMe = Boolean(
                  currentUserId && user.id.toLowerCase() === currentUserId.toLowerCase()
                );
                const fStatus = user.friendshipStatus ?? 'None';
                const isAccepted = fStatus === 'Accepted';
                const isPendingSent = fStatus === 'PendingSent';
                const isPendingReceived = fStatus === 'PendingReceived';
                const isBusy = Boolean(pendingFriendIds[user.id]);
                const btnBg =
                  isAccepted || isPendingSent
                    ? colors.surfaceSecondary
                    : isPendingReceived
                      ? colors.success
                      : colors.primary;
                const btnTextColor =
                  isAccepted || isPendingSent ? colors.textSecondary : '#FFFFFF';

                return (
                  <View
                    key={user.id}
                    style={[
                      styles.userRow,
                      {
                        borderBottomColor: colors.divider,
                        backgroundColor: colors.surface,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => router.push(`/profile/${user.id}`)}
                      style={styles.userInfoPress}
                    >
                      <UserAvatar uri={avatarUri} name={user.displayName} size={44} showOnlineDot={false} />
                      <View style={styles.userCol}>
                        <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                          {user.displayName}
                        </Text>
                        <Text style={[styles.userHandle, { color: colors.muted }]} numberOfLines={1}>
                          @{user.username}
                        </Text>
                      </View>
                    </Pressable>

                    {!isMe ? (
                      <Pressable
                        onPress={() => void handleUserFriendAction(user)}
                        disabled={isBusy}
                        style={[
                          styles.friendActionBtn,
                          {
                            backgroundColor: btnBg,
                            borderColor: colors.border,
                            borderWidth: isAccepted || isPendingSent ? 1 : 0,
                          },
                        ]}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={btnTextColor} />
                        ) : (
                          <>
                            {isAccepted ? (
                              <UserCheck size={14} color={colors.success} />
                            ) : isPendingSent ? (
                              <Clock size={14} color={colors.muted} />
                            ) : (
                              <UserPlus size={14} color="#FFFFFF" />
                            )}
                            <Text style={[styles.friendActionText, { color: btnTextColor }]}>
                              {getFriendButtonLabel(fStatus)}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Posts Section */}
          {(activeTab === 'all' || activeTab === 'posts') && postsList.length > 0 ? (
            <View style={[styles.sectionBox, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeaderRow}>
                <Compass size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  BÀI VIẾT ({postsList.length})
                </Text>
              </View>

              {postsList.map((post) => (
                <Pressable
                  key={post.id}
                  onPress={() => router.push(`/post/${post.id}`)}
                  style={({ pressed }) => [
                    styles.postRow,
                    {
                      borderBottomColor: colors.divider,
                      backgroundColor: pressed ? colors.pressed : colors.surface,
                    },
                  ]}
                >
                  <Text style={[styles.postAuthor, { color: colors.primary }]}>
                    {post.displayName} • {formatRelativeTime(post.createdAt)}
                  </Text>
                  <Text numberOfLines={2} style={[styles.postContent, { color: colors.text }]}>
                    {post.content}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {/* Groups Section */}
          {(activeTab === 'all' || activeTab === 'conversations') && convsList.length > 0 ? (
            <View style={[styles.sectionBox, { backgroundColor: colors.surface }]}>
              <View style={styles.sectionHeaderRow}>
                <Users size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  NHÓM & TRÒ CHUYỆN ({convsList.length})
                </Text>
              </View>

              {convsList.map((conv) => {
                const avatarUri = resolveMediaUrl(conv.avatarUrl);
                return (
                  <Pressable
                    key={conv.id}
                    onPress={() => router.push(`/chat/${conv.id}`)}
                    style={({ pressed }) => [
                      styles.userRow,
                      {
                        borderBottomColor: colors.divider,
                        backgroundColor: pressed ? colors.pressed : colors.surface,
                      },
                    ]}
                  >
                    <UserAvatar uri={avatarUri} name={conv.name} size={44} isGroup={conv.type === 'Group'} />
                    <View style={styles.userCol}>
                      <Text style={[styles.userName, { color: colors.text }]}>
                        {conv.name || 'Cuộc trò chuyện'}
                      </Text>
                      <Text style={[styles.userHandle, { color: colors.muted }]}>
                        {conv.members?.length ?? 0} thành viên
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </ScrollView>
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
    paddingTop: 50,
    paddingBottom: Spacing.sm + 4,
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 40,
    gap: Spacing.xs,
  },
  textInput: {
    flex: 1,
    color: '#FFFFFF',
    ...Typography.sm,
    height: '100%',
  },
  tabsBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm + 2,
  },
  tabText: {
    ...Typography.xs,
    fontWeight: '700',
  },
  resultsScroll: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  sectionBox: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  userInfoPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  friendActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    height: 34,
    borderRadius: Radius.full,
    minWidth: 96,
  },
  friendActionText: {
    ...Typography.xs,
    fontWeight: '700',
  },
  userCol: {
    flex: 1,
  },
  userName: {
    ...Typography.sm,
    fontWeight: '600',
  },
  userHandle: {
    ...Typography.xs,
    marginTop: 2,
  },
  postRow: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  postAuthor: {
    fontSize: 11,
    fontWeight: '700',
  },
  postContent: {
    ...Typography.sm,
    lineHeight: 18,
  },
});
