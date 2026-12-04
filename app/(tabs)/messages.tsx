import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  Bot,
  MessageSquarePlus,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { ConversationRow } from '@/components/reference/ConversationRow';
import { CreateGroupModal } from '@/features/chat/CreateGroupModal';
import { NewChatModal } from '@/features/chat/NewChatModal';
import { AutoReplySettingsModal } from '@/features/profile/AutoReplySettingsModal';
import { useConversations } from '@/hooks/useChat';
import { useNotifications } from '@/hooks/useNotifications';
import { usePresence } from '@/hooks/usePresence';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { ConversationDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function MessagesScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { conversations, isLoading, error, refetch } = useConversations();
  const { isOnline } = usePresence();
  const { unreadCount } = useNotifications();

  const [searchQuery, setSearchQuery] = useState('');
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showInviteCodeModal, setShowInviteCodeModal] = useState(false);
  const [showAutoReplyModal, setShowAutoReplyModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');

  const currentUserId = useAuthStore((s) => s.user?.id);

  // Filter conversations locally by name/preview
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase().trim();
    return conversations.filter((c) => {
      const otherMember =
        c.members?.find((m) => m.userId.toLowerCase() !== currentUserId?.toLowerCase()) ||
        c.members?.[0];
      const name = (c.name || otherMember?.nickname || otherMember?.displayName || '').toLowerCase();
      const lastMsg = (c.lastMessage?.content || '').toLowerCase();
      return name.includes(q) || lastMsg.includes(q);
    });
  }, [conversations, searchQuery, currentUserId]);

  const handleOpenInvite = () => {
    const code = inviteCodeInput.trim();
    if (!code) {
      Alert.alert('Lỗi', 'Vui lòng nhập mã mời nhóm.');
      return;
    }
    setShowInviteCodeModal(false);
    setInviteCodeInput('');
    router.push(`/chat/invite/${encodeURIComponent(code)}`);
  };

  const renderItem = ({ item }: { item: ConversationDto }) => {
    const otherMember =
      item.members?.find((m) => m.userId.toLowerCase() !== currentUserId?.toLowerCase()) ||
      item.members?.[0];
    const title = item.name || otherMember?.nickname || otherMember?.displayName || 'Cuộc trò chuyện';
    const avatarUri = resolveMediaUrl(item.avatarUrl || otherMember?.avatarUrl);
    const timestamp = item.lastMessage?.createdAt
      ? formatRelativeTime(item.lastMessage.createdAt)
      : null;
    const isGroup = item.type === 'Group';
    const isFriendDirect = !isGroup && Boolean(item.isFriend);
    const isStranger = !isGroup && !isFriendDirect;
    const isConvOnline =
      isFriendDirect && otherMember ? isOnline(otherMember.userId) : false;
    const isMuted = Boolean(item.mutedUntil && new Date(item.mutedUntil) > new Date());

    return (
      <ConversationRow
        id={item.id}
        title={title}
        avatarUri={avatarUri}
        lastMessagePreview={item.lastMessage?.content || null}
        timestamp={timestamp}
        unreadCount={item.unreadCount ?? 0}
        isOnline={isConvOnline}
        showOnlineDot={isFriendDirect}
        isStranger={isStranger}
        isGroup={isGroup}
        isMuted={isMuted}
        isPinned={Boolean(item.pinnedCount && item.pinnedCount > 0)}
        onPress={(id) => router.push(`/chat/${id}`)}
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Zalo Blue Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        {/* Search Bar in Header */}
        <Pressable
          onPress={() => router.push('/search')}
          style={styles.headerSearchBox}
        >
          <Search size={18} color="rgba(255, 255, 255, 0.8)" />
          <Text style={styles.headerSearchPlaceholder}>Tìm kiếm</Text>
        </Pressable>

        {/* Header Right Actions */}
        <View style={styles.headerActionsRow}>
          {/* Notifications Button */}
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.headerIconButton}
            accessibilityLabel="Thông báo"
          >
            <Bell size={22} color="#FFFFFF" />
            {unreadCount > 0 ? (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>

          {/* Plus Menu Button */}
          <Pressable
            onPress={() => setShowPlusMenu(true)}
            style={styles.headerIconButton}
            accessibilityLabel="Tạo mới"
          >
            <Plus size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Main Content */}
      {isLoading && conversations.length === 0 ? (
        <LoadingView message="Đang tải danh sách tin nhắn..." fullScreen />
      ) : error ? (
        <ErrorView
          title="Không thể tải tin nhắn"
          message={error.message}
          onRetry={refetch}
          fullScreen
        />
      ) : filteredConversations.length === 0 ? (
        <EmptyView
          title="Chưa có cuộc trò chuyện nào"
          description="Bắt đầu nhắn tin với bạn bè hoặc tạo nhóm mới để cùng trò chuyện!"
          actionLabel="Trò chuyện mới"
          onAction={() => setShowNewChatModal(true)}
          fullScreen
        />
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={colors.primary}
            />
          }
        />
      )}

      {/* Header Plus Action Sheet Modal */}
      <Modal
        visible={showPlusMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPlusMenu(false)}
      >
        <Pressable
          style={styles.actionSheetBackdrop}
          onPress={() => setShowPlusMenu(false)}
        >
          <View
            style={[
              styles.actionSheetCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => {
                setShowPlusMenu(false);
                setShowNewChatModal(true);
              }}
              style={styles.actionSheetItem}
            >
              <UserPlus size={20} color={colors.primary} />
              <Text style={[styles.actionSheetText, { color: colors.text }]}>
                Tạo cuộc trò chuyện 1-1
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowPlusMenu(false);
                setShowCreateGroupModal(true);
              }}
              style={styles.actionSheetItem}
            >
              <Users size={20} color={colors.primary} />
              <Text style={[styles.actionSheetText, { color: colors.text }]}>
                Tạo nhóm mới
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowPlusMenu(false);
                setShowInviteCodeModal(true);
              }}
              style={styles.actionSheetItem}
            >
              <MessageSquarePlus size={20} color={colors.primary} />
              <Text style={[styles.actionSheetText, { color: colors.text }]}>
                Tham gia nhóm bằng mã mời
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowPlusMenu(false);
                setShowAutoReplyModal(true);
              }}
              style={styles.actionSheetItem}
            >
              <Bot size={20} color={colors.primary} />
              <Text style={[styles.actionSheetText, { color: colors.text }]}>
                Tin nhắn tự động
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* New 1-1 Chat Modal */}
      <NewChatModal
        visible={showNewChatModal}
        onClose={() => setShowNewChatModal(false)}
        onSelectConversation={(convId) => router.push(`/chat/${convId}`)}
      />

      {/* Create Group Modal */}
      <CreateGroupModal
        visible={showCreateGroupModal}
        onClose={() => setShowCreateGroupModal(false)}
        onSelectConversation={(convId) => router.push(`/chat/${convId}`)}
      />

      {/* Auto Reply Settings Modal */}
      <AutoReplySettingsModal
        visible={showAutoReplyModal}
        onClose={() => setShowAutoReplyModal(false)}
      />

      {/* Join By Invite Code Modal */}
      <Modal
        visible={showInviteCodeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInviteCodeModal(false)}
      >
        <View style={styles.inviteOverlay}>
          <View style={[styles.inviteCard, { backgroundColor: colors.surface }]}>
            <View style={styles.inviteHeader}>
              <Text style={[styles.inviteTitle, { color: colors.text }]}>
                Nhập mã mời nhóm
              </Text>
              <Pressable onPress={() => setShowInviteCodeModal(false)}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>

            <TextInput
              value={inviteCodeInput}
              onChangeText={setInviteCodeInput}
              placeholder="Ví dụ: zola-abc123xyz"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              style={[
                styles.inviteInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <View style={styles.inviteButtonsRow}>
              <Pressable
                onPress={() => setShowInviteCodeModal(false)}
                style={[
                  styles.cancelBtn,
                  { borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
                ]}
              >
                <Text style={{ color: colors.textSecondary }}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleOpenInvite}
                style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.submitBtnText}>Tiếp tục</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  headerSearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 38,
    gap: Spacing.xs,
  },
  headerSearchPlaceholder: {
    color: 'rgba(255, 255, 255, 0.8)',
    ...Typography.sm,
  },
  headerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  actionSheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 90,
    paddingRight: 16,
  },
  actionSheetCard: {
    width: 240,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  actionSheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  actionSheetText: {
    ...Typography.sm,
    fontWeight: '500',
  },
  inviteOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  inviteCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
  },
  inviteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  inviteTitle: {
    ...Typography.md,
    fontWeight: '700',
  },
  inviteInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    ...Typography.sm,
    marginBottom: Spacing.lg,
  },
  inviteButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  cancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  submitBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
