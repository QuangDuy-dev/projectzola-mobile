import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import {
  Check,
  MessageCircle,
  Rss,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { EmptyView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useConversations } from '@/hooks/useChat';
import { usePresence } from '@/hooks/usePresence';
import { chatService, friendsService, userService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { FriendRequestDto } from '@/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

type ContactsTab = 'friends' | 'follows' | 'groups';
type FollowSubTab = 'followers' | 'following';

export default function ContactsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [activeTab, setActiveTab] = useState<ContactsTab>('friends');
  const [followSubTab, setFollowSubTab] = useState<FollowSubTab>('followers');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingRequestIds, setPendingRequestIds] = useState<Record<string, boolean>>({});

  const { isOnline, refetch: refetchPresence } = usePresence();
  const { conversations, isLoading: isLoadingGroups, refetch: refetchConversations } =
    useConversations();

  const friendsQuery = useQuery({
    queryKey: ['friends', 'list'],
    queryFn: () => friendsService.getFriends({ page: 1, pageSize: 50 }),
    enabled: isAuthenticated,
  });

  const incomingRequestsQuery = useQuery({
    queryKey: ['friends', 'incoming'],
    queryFn: () => friendsService.getIncomingRequests({ page: 1, pageSize: 30 }),
    enabled: isAuthenticated,
  });

  const followersQuery = useQuery({
    queryKey: ['users', currentUserId, 'followers'],
    queryFn: () => userService.getFollowers(currentUserId!, { page: 1, pageSize: 50 }),
    enabled: isAuthenticated && Boolean(currentUserId) && activeTab === 'follows',
  });

  const followingQuery = useQuery({
    queryKey: ['users', currentUserId, 'following'],
    queryFn: () => userService.getFollowing(currentUserId!, { page: 1, pageSize: 50 }),
    enabled: isAuthenticated && Boolean(currentUserId) && activeTab === 'follows',
  });

  const friendsList = friendsQuery.data?.items ?? [];
  const incomingRequests = incomingRequestsQuery.data?.items ?? [];
  const followersList = followersQuery.data?.items ?? [];
  const followingList = followingQuery.data?.items ?? [];

  const groupConversations = useMemo(
    () => conversations.filter((c) => c.type === 'Group'),
    [conversations]
  );

  const filteredFriends = useMemo(() => {
    if (!searchQuery.trim()) return friendsList;
    const q = searchQuery.toLowerCase().trim();
    return friendsList.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q)
    );
  }, [friendsList, searchQuery]);

  const filteredFollowUsers = useMemo(() => {
    const source = followSubTab === 'followers' ? followersList : followingList;
    if (!searchQuery.trim()) return source;
    const q = searchQuery.toLowerCase().trim();
    return source.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [followSubTab, followersList, followingList, searchQuery]);

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groupConversations;
    const q = searchQuery.toLowerCase().trim();
    return groupConversations.filter((g) => (g.name || '').toLowerCase().includes(q));
  }, [groupConversations, searchQuery]);

  const handleOpenDirectChat = async (userId: string) => {
    try {
      const conv = await chatService.getOrCreateConversation(userId);
      router.push(`/chat/${conv.id}`);
    } catch (err) {
      console.warn('Failed to open chat:', err);
    }
  };

  const handleRespondRequest = async (req: FriendRequestDto, action: 'accept' | 'reject') => {
    if (pendingRequestIds[req.id]) return;
    setPendingRequestIds((prev) => ({ ...prev, [req.id]: true }));
    try {
      if (action === 'accept') {
        await friendsService.acceptRequest(req.id);
      } else {
        await friendsService.rejectRequest(req.id);
      }
      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể xử lý lời mời kết bạn.';
      Alert.alert('Lỗi', msg);
    } finally {
      setPendingRequestIds((prev) => ({ ...prev, [req.id]: false }));
    }
  };

  const handleRefresh = () => {
    if (activeTab === 'friends') {
      void friendsQuery.refetch();
      void incomingRequestsQuery.refetch();
      void refetchPresence();
    } else if (activeTab === 'follows') {
      if (followSubTab === 'followers') {
        void followersQuery.refetch();
      } else {
        void followingQuery.refetch();
      }
    } else {
      void refetchConversations();
    }
  };

  const isLoading =
    activeTab === 'friends'
      ? friendsQuery.isLoading || incomingRequestsQuery.isLoading
      : activeTab === 'follows'
        ? followSubTab === 'followers'
          ? followersQuery.isLoading
          : followingQuery.isLoading
        : isLoadingGroups;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Text style={styles.headerTitle}>Danh bạ</Text>

        {/* Search Box */}
        <View style={styles.searchBox}>
          <Search size={18} color="rgba(255, 255, 255, 0.8)" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm bạn bè, theo dõi hoặc nhóm..."
            placeholderTextColor="rgba(255, 255, 255, 0.7)"
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Sub-tabs Bar */}
      <View
        style={[
          styles.subTabsRow,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => setActiveTab('friends')}
          style={[
            styles.subTabItem,
            activeTab === 'friends' && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
        >
          <UserCheck
            size={17}
            color={activeTab === 'friends' ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === 'friends' ? colors.primary : colors.muted },
              activeTab === 'friends' && styles.subTabTextActive,
            ]}
          >
            Bạn bè ({friendsList.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('follows')}
          style={[
            styles.subTabItem,
            activeTab === 'follows' && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
        >
          <Rss
            size={17}
            color={activeTab === 'follows' ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === 'follows' ? colors.primary : colors.muted },
              activeTab === 'follows' && styles.subTabTextActive,
            ]}
          >
            Theo dõi
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('groups')}
          style={[
            styles.subTabItem,
            activeTab === 'groups' && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
        >
          <Users
            size={17}
            color={activeTab === 'groups' ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === 'groups' ? colors.primary : colors.muted },
              activeTab === 'groups' && styles.subTabTextActive,
            ]}
          >
            Nhóm ({groupConversations.length})
          </Text>
        </Pressable>
      </View>

      {/* Follow Sub-filter Toggle */}
      {activeTab === 'follows' ? (
        <View
          style={[
            styles.followFilterBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.divider },
          ]}
        >
          <Pressable
            onPress={() => setFollowSubTab('followers')}
            style={[
              styles.followPill,
              {
                backgroundColor:
                  followSubTab === 'followers' ? colors.primary : colors.surfaceSecondary,
              },
            ]}
          >
            <Text
              style={[
                styles.followPillText,
                { color: followSubTab === 'followers' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Người theo dõi ({followersQuery.data?.totalCount ?? followersList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFollowSubTab('following')}
            style={[
              styles.followPill,
              {
                backgroundColor:
                  followSubTab === 'following' ? colors.primary : colors.surfaceSecondary,
              },
            ]}
          >
            <Text
              style={[
                styles.followPillText,
                { color: followSubTab === 'following' ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              Đang theo dõi ({followingQuery.data?.totalCount ?? followingList.length})
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* List Content */}
      {isLoading &&
      (activeTab === 'friends'
        ? friendsList.length === 0 && incomingRequests.length === 0
        : activeTab === 'follows'
          ? filteredFollowUsers.length === 0
          : groupConversations.length === 0) ? (
        <LoadingView message="Đang tải danh bạ..." fullScreen />
      ) : activeTab === 'friends' ? (
        filteredFriends.length === 0 && incomingRequests.length === 0 ? (
          <EmptyView
            title="Chưa có bạn bè"
            description="Tìm kiếm và kết bạn để trò chuyện và xem trạng thái hoạt động!"
            fullScreen
          />
        ) : (
          <FlatList
            data={filteredFriends}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            ListHeaderComponent={
              incomingRequests.length > 0 ? (
                <View
                  style={[
                    styles.requestsSection,
                    { backgroundColor: colors.surface, borderBottomColor: colors.divider },
                  ]}
                >
                  <Text style={[styles.requestsTitle, { color: colors.textSecondary }]}>
                    LỜI MỜI KẾT BẠN ({incomingRequests.length})
                  </Text>
                  {incomingRequests.map((req) => {
                    const reqUser = req.user;
                    const userId = reqUser?.id ?? req.requesterId;
                    const displayName = reqUser?.displayName || reqUser?.username || 'Người dùng';
                    const username = reqUser?.username || '';
                    const avatarUri = resolveMediaUrl(reqUser?.avatarUrl);
                    const isBusy = Boolean(pendingRequestIds[req.id]);
                    return (
                      <View
                        key={req.id}
                        style={[styles.requestRow, { borderTopColor: colors.divider }]}
                      >
                        <Pressable
                          onPress={() => router.push(`/profile/${userId}`)}
                          style={styles.itemInfoPress}
                        >
                          <UserAvatar
                            uri={avatarUri}
                            name={displayName}
                            size={44}
                            showOnlineDot={false}
                          />
                          <View style={styles.itemTextCol}>
                            <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
                              {displayName}
                            </Text>
                            {username ? (
                              <Text style={[styles.itemSub, { color: colors.muted }]} numberOfLines={1}>
                                @{username}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>

                        <View style={styles.reqActionBtns}>
                          <Pressable
                            onPress={() => void handleRespondRequest(req, 'accept')}
                            disabled={isBusy}
                            style={[styles.reqAcceptBtn, { backgroundColor: colors.primary }]}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <Check size={16} color="#FFFFFF" />
                            )}
                          </Pressable>
                          <Pressable
                            onPress={() => void handleRespondRequest(req, 'reject')}
                            disabled={isBusy}
                            style={[
                              styles.reqRejectBtn,
                              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                            ]}
                          >
                            <X size={16} color={colors.textSecondary} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : undefined
            }
            renderItem={({ item }) => {
              const avatarUri = resolveMediaUrl(item.avatarUrl);
              const userIsOnline = isOnline(item.id);
              return (
                <View
                  style={[
                    styles.itemCard,
                    { backgroundColor: colors.surface, borderBottomColor: colors.divider },
                  ]}
                >
                  <Pressable
                    onPress={() => router.push(`/profile/${item.id}`)}
                    style={styles.itemInfoPress}
                  >
                    <UserAvatar
                      uri={avatarUri}
                      name={item.displayName}
                      size={48}
                      isOnline={userIsOnline}
                      showOnlineDot
                    />
                    <View style={styles.itemTextCol}>
                      <Text style={[styles.itemName, { color: colors.text }]}>
                        {item.displayName}
                      </Text>
                      <Text
                        style={[
                          styles.itemSub,
                          { color: userIsOnline ? colors.online : colors.muted },
                        ]}
                      >
                        {userIsOnline ? 'Đang hoạt động' : `@${item.username}`}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => handleOpenDirectChat(item.id)}
                    style={[styles.chatActionBtn, { backgroundColor: colors.primaryLight }]}
                    accessibilityLabel="Nhắn tin"
                  >
                    <MessageCircle size={18} color={colors.primary} />
                  </Pressable>
                </View>
              );
            }}
          />
        )
      ) : activeTab === 'follows' ? (
        filteredFollowUsers.length === 0 ? (
          <EmptyView
            title={
              followSubTab === 'followers'
                ? 'Chưa có người theo dõi'
                : 'Chưa theo dõi ai'
            }
            description={
              followSubTab === 'followers'
                ? 'Khi có người theo dõi bạn, họ sẽ xuất hiện ở đây.'
                : 'Theo dõi mọi người để xem các bài viết và video mới nhất của họ.'
            }
            fullScreen
          />
        ) : (
          <FlatList
            data={filteredFollowUsers}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isLoading}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
              />
            }
            renderItem={({ item }) => {
              const avatarUri = resolveMediaUrl(item.avatarUrl);
              return (
                <View
                  style={[
                    styles.itemCard,
                    { backgroundColor: colors.surface, borderBottomColor: colors.divider },
                  ]}
                >
                  <Pressable
                    onPress={() => router.push(`/profile/${item.id}`)}
                    style={styles.itemInfoPress}
                  >
                    <UserAvatar
                      uri={avatarUri}
                      name={item.displayName}
                      size={48}
                      showOnlineDot={false}
                    />
                    <View style={styles.itemTextCol}>
                      <Text style={[styles.itemName, { color: colors.text }]}>
                        {item.displayName}
                      </Text>
                      <Text style={[styles.itemSub, { color: colors.muted }]}>
                        @{item.username}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => handleOpenDirectChat(item.id)}
                    style={[styles.chatActionBtn, { backgroundColor: colors.primaryLight }]}
                    accessibilityLabel="Nhắn tin"
                  >
                    <MessageCircle size={18} color={colors.primary} />
                  </Pressable>
                </View>
              );
            }}
          />
        )
      ) : filteredGroups.length === 0 ? (
        <EmptyView
          title="Chưa có nhóm nào"
          description="Tạo nhóm mới từ tab Tin nhắn để trò chuyện cùng nhiều bạn bè!"
          fullScreen
        />
      ) : (
        <FlatList
          data={filteredGroups}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => {
            const avatarUri = resolveMediaUrl(item.avatarUrl);
            return (
              <Pressable
                onPress={() => router.push(`/chat/${item.id}`)}
                style={({ pressed }) => [
                  styles.itemCard,
                  {
                    backgroundColor: pressed ? colors.pressed : colors.surface,
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <UserAvatar
                  uri={avatarUri}
                  name={item.name}
                  size={48}
                  isGroup
                  showOnlineDot={false}
                />
                <View style={styles.itemTextCol}>
                  <Text style={[styles.itemName, { color: colors.text }]}>
                    {item.name || 'Nhóm trò chuyện'}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.muted }]}>
                    {item.members?.length ?? 0} thành viên
                  </Text>
                </View>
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
    paddingTop: 50,
    paddingBottom: Spacing.sm + 4,
    paddingHorizontal: Spacing.md,
  },
  headerTitle: {
    color: '#FFFFFF',
    ...Typography.lg,
    fontWeight: '800',
    marginBottom: Spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 38,
    gap: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    ...Typography.sm,
    height: '100%',
  },
  subTabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  subTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: Spacing.md,
  },
  subTabText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  subTabTextActive: {
    fontWeight: '700',
  },
  followFilterBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  followPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
  },
  followPillText: {
    ...Typography.xs,
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: Spacing.xs,
  },
  requestsSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
    marginBottom: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  requestsTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  reqActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  reqAcceptBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqRejectBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemInfoPress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  itemTextCol: {
    flex: 1,
  },
  itemName: {
    ...Typography.md,
    fontWeight: '600',
  },
  itemSub: {
    ...Typography.xs,
    marginTop: 2,
  },
  chatActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
