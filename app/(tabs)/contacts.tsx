import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MessageCircle, Search, UserCheck, Users } from 'lucide-react-native';
import { EmptyView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useConversations } from '@/hooks/useChat';
import { usePresence } from '@/hooks/usePresence';
import { chatService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { ConversationDto, OnlineFriendDto } from '@/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function ContactsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<'friends' | 'groups'>('friends');
  const [searchQuery, setSearchQuery] = useState('');

  const { onlineFriends, isLoading: isLoadingFriends, isOnline, refetch: refetchFriends } =
    usePresence();
  const { conversations, isLoading: isLoadingGroups, refetch: refetchConversations } =
    useConversations();

  const groupConversations = useMemo(
    () => conversations.filter((c) => c.type === 'Group'),
    [conversations]
  );

  const filteredFriends = useMemo(() => {
    if (!searchQuery.trim()) return onlineFriends;
    const q = searchQuery.toLowerCase().trim();
    return onlineFriends.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        f.username.toLowerCase().includes(q)
    );
  }, [onlineFriends, searchQuery]);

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

  const handleRefresh = () => {
    if (activeTab === 'friends') {
      void refetchFriends();
    } else {
      void refetchConversations();
    }
  };

  const isLoading = activeTab === 'friends' ? isLoadingFriends : isLoadingGroups;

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
            placeholder="Tìm bạn bè hoặc nhóm..."
            placeholderTextColor="rgba(255, 255, 255, 0.7)"
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Sub-tabs Bar */}
      <View style={[styles.subTabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => setActiveTab('friends')}
          style={[
            styles.subTabItem,
            activeTab === 'friends' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
        >
          <UserCheck
            size={18}
            color={activeTab === 'friends' ? colors.primary : colors.muted}
          />
          <Text
            style={[
              styles.subTabText,
              { color: activeTab === 'friends' ? colors.primary : colors.muted },
              activeTab === 'friends' && styles.subTabTextActive,
            ]}
          >
            Bạn bè ({onlineFriends.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('groups')}
          style={[
            styles.subTabItem,
            activeTab === 'groups' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
          ]}
        >
          <Users
            size={18}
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

      {/* List Content */}
      {isLoading && (activeTab === 'friends' ? onlineFriends.length === 0 : groupConversations.length === 0) ? (
        <LoadingView message="Đang tải danh bạ..." fullScreen />
      ) : activeTab === 'friends' ? (
        filteredFriends.length === 0 ? (
          <EmptyView
            title="Chưa có bạn bè"
            description="Tìm kiếm và kết nối với bạn bè qua Zola!"
            fullScreen
          />
        ) : (
          <FlatList
            data={filteredFriends}
            keyExtractor={(item) => item.userId}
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
              const userIsOnline = isOnline(item.userId);
              return (
                <View style={[styles.itemCard, { backgroundColor: colors.surface, borderBottomColor: colors.divider }]}>
                  <Pressable
                    onPress={() => router.push(`/profile/${item.userId}`)}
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
                      <Text style={[styles.itemSub, { color: userIsOnline ? colors.online : colors.muted }]}>
                        {userIsOnline ? 'Đang hoạt động' : `@${item.username}`}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => handleOpenDirectChat(item.userId)}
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
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
  },
  subTabText: {
    ...Typography.sm,
    fontWeight: '600',
  },
  subTabTextActive: {
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: Spacing.xs,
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
