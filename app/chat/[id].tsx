import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  Clock,
  Info,
  Phone,
  ShieldAlert,
  UserPlus,
  Video,
} from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useCall } from '@/features/call/CallContext';
import { ChatInputBar } from '@/features/chat/ChatInputBar';
import { CreatePollModal } from '@/features/chat/CreatePollModal';
import { MediaLightboxModal } from '@/features/chat/MediaLightboxModal';
import { MessageBubble } from '@/features/chat/MessageBubble';
import { PinnedMessagesBanner } from '@/features/chat/PinnedMessagesBanner';
import {
  useConversationDetails,
  useConversationMessages,
  usePinnedMessages,
} from '@/hooks/useChat';
import { usePresence } from '@/hooks/usePresence';
import { chatService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type {
  CallType,
  ConversationDto,
  CreatePollRequest,
  MessageDto,
  PagedResult,
  UploadableFile,
} from '@/types';
import { getFriendButtonLabel, performFriendAction } from '@/utils/friendHelpers';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const { isOnline } = usePresence();
  const { startCall } = useCall();

  const { conversation, isLoading: isLoadingConv, error: convError } = useConversationDetails(id);
  const {
    messages,
    isLoading: isLoadingMessages,
    error: messagesError,
    sendMessage,
    deleteMessage,
    markRead,
    loadOlderMessages,
    hasOlderMessages,
    isLoadingOlder,
    typingUsers,
    notifyTyping,
    stopTyping,
  } = useConversationMessages(id);

  const {
    pinnedMessages,
    pinMessage,
    unpinMessage,
  } = usePinnedMessages(id);

  const [replyToMessage, setReplyToMessage] = useState<MessageDto | null>(null);
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const [showScrollBottomPill, setShowScrollBottomPill] = useState(false);
  const [isFriendActionPending, setIsFriendActionPending] = useState(false);

  const flatListRef = useRef<FlatList<MessageDto>>(null);
  const isNearBottomRef = useRef(true);

  const isGroup = conversation?.type === 'Group';
  const isDirect = Boolean(conversation && !isGroup);
  const isFriend = Boolean(conversation?.isFriend);
  const isStranger = isDirect && !isFriend;
  const otherMember =
    conversation?.members?.find((m) => m.userId.toLowerCase() !== currentUserId?.toLowerCase()) ||
    conversation?.members?.[0];
  const isOtherOnline = isDirect && isFriend && otherMember ? isOnline(otherMember.userId) : false;

  const convTitle =
    conversation?.name ||
    otherMember?.nickname ||
    otherMember?.displayName ||
    'Cuộc trò chuyện';
  const convAvatar = resolveMediaUrl(
    conversation?.avatarUrl || otherMember?.avatarUrl
  );

  // Auto mark read for incoming messages
  useEffect(() => {
    if (messages.length > 0 && currentUserId && isNearBottomRef.current) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.senderId.toLowerCase() !== currentUserId.toLowerCase()) {
        void markRead(lastMsg.id);
      }
    }
  }, [messages, currentUserId, markRead]);

  // Handle scroll events to detect if user is near bottom
  const handleScroll = (event: { nativeEvent: { contentOffset: { y: number }; layoutMeasurement: { height: number }; contentSize: { height: number } } }) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    const paddingToBottom = 60;
    const isBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;
    isNearBottomRef.current = isBottom;
    setShowScrollBottomPill(!isBottom);
  };

  const scrollToBottom = () => {
    flatListRef.current?.scrollToEnd({ animated: true });
    setShowScrollBottomPill(false);
    isNearBottomRef.current = true;
    if (messages.length > 0 && currentUserId) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.senderId.toLowerCase() !== currentUserId.toLowerCase()) {
        void markRead(lastMsg.id);
      }
    }
  };

  // Start Call Handler
  const handleStartCall = (type: CallType = 'Voice') => {
    if (!id || !otherMember) return;
    void startCall(
      id,
      otherMember.userId,
      otherMember.displayName,
      otherMember.avatarUrl,
      type
    );
  };

  // Send Text Message
  const handleSendText = async (
    content: string,
    mentionedUserIds?: string[],
    mentionAll?: boolean
  ) => {
    if (!id) return;
    await sendMessage({
      content,
      replyToMessageId: replyToMessage?.id,
      mentionedUserIds,
      mentionAll,
      clientMessageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    });
    setReplyToMessage(null);
    setTimeout(scrollToBottom, 100);
  };

  // Send Media Message
  const handleSendMedia = async (
    files: UploadableFile[],
    content?: string,
    mentionedUserIds?: string[],
    mentionAll?: boolean
  ) => {
    if (!id) return;
    await chatService.sendMediaMessage(id, files, {
      content,
      replyToMessageId: replyToMessage?.id,
      clientMessageId: `media_${Date.now()}`,
      mentionedUserIds,
      mentionAll,
    });
    setReplyToMessage(null);
    setTimeout(scrollToBottom, 100);
  };

  // Send Voice Message
  const handleSendVoice = async (
    file: UploadableFile,
    durationSeconds: number,
    waveformJson: string
  ) => {
    if (!id) return;
    await chatService.sendVoiceMessage(id, file, {
      durationSeconds,
      waveformJson,
      replyToMessageId: replyToMessage?.id,
      clientMessageId: `voice_${Date.now()}`,
    });
    setReplyToMessage(null);
    setTimeout(scrollToBottom, 100);
  };

  // Create Poll Submit
  const handleCreatePoll = async (data: CreatePollRequest) => {
    if (!id) return;
    await chatService.createPoll(id, data);
  };

  // Vote Poll Handler
  const handleVotePoll = async (pollId: string, optionIds: string[]) => {
    if (!id) return;
    await chatService.votePoll(id, pollId, { optionIds });
  };

  // Close Poll Handler
  const handleClosePoll = async (pollId: string) => {
    if (!id) return;
    await chatService.closePoll(id, pollId);
  };

  // Reactions Handler
  const handleToggleReaction = async (messageId: string, reactionType: string) => {
    if (!id) return;
    await chatService.toggleReaction(id, messageId, { emoji: reactionType });
  };

  const handleStrangerFriendAction = async () => {
    if (!id || !conversation || !otherMember || isFriendActionPending) return;
    setIsFriendActionPending(true);
    try {
      const next = await performFriendAction({
        targetUserId: otherMember.userId,
        currentStatus: conversation.friendshipStatus ?? 'None',
        friendRequestId: conversation.friendRequestId,
      });

      queryClient.setQueryData<ConversationDto | undefined>(['conversation', id], (old) =>
        old
          ? {
              ...old,
              isFriend: next.isFriend,
              friendshipStatus: next.friendshipStatus,
              friendRequestId: next.friendRequestId,
            }
          : old
      );

      queryClient.setQueryData<PagedResult<ConversationDto> | undefined>(
        ['conversations'],
        (old) => {
          if (!old?.items) return old;
          return {
            ...old,
            items: old.items.map((c) =>
              c.id.toLowerCase() === id.toLowerCase()
                ? {
                    ...c,
                    isFriend: next.isFriend,
                    friendshipStatus: next.friendshipStatus,
                    friendRequestId: next.friendRequestId,
                  }
                : c
            ),
          };
        }
      );

      queryClient.invalidateQueries({ queryKey: ['friends'] });
      queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['conversation', id] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái kết bạn.';
      Alert.alert('Lỗi', msg);
    } finally {
      setIsFriendActionPending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg }]}
    >
      {/* Top Zalo Blue Chat Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          hitSlop={8}
          accessibilityLabel="Quay lại"
        >
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() => {
            if (isGroup) {
              router.push(`/chat/group-settings/${id}`);
            } else if (otherMember?.userId) {
              router.push(`/profile/${otherMember.userId}`);
            }
          }}
          style={styles.headerInfoWrapper}
        >
          <UserAvatar
            uri={convAvatar}
            name={convTitle}
            size={40}
            isOnline={isOtherOnline}
            showOnlineDot={!isGroup && isFriend}
            isGroup={isGroup}
          />

          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {convTitle}
            </Text>
            {isGroup ? (
              <Text style={styles.headerSubtitle}>
                {`${conversation?.members?.length ?? 0} thành viên`}
              </Text>
            ) : isFriend ? (
              <Text style={styles.headerSubtitle}>
                {isOtherOnline ? 'Đang hoạt động' : 'Không hoạt động'}
              </Text>
            ) : isStranger ? (
              <Text style={styles.headerSubtitle}>Người lạ</Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.headerActions}>
          {/* 1-1 Call Buttons */}
          {!isGroup ? (
            <>
              <Pressable
                onPress={() => handleStartCall('Voice')}
                style={styles.headerActionBtn}
                accessibilityLabel="Gọi thoại"
              >
                <Phone size={20} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={() => handleStartCall('Video')}
                style={styles.headerActionBtn}
                accessibilityLabel="Gọi video"
              >
                <Video size={21} color="#FFFFFF" />
              </Pressable>
            </>
          ) : null}

          {/* Group Settings / Info */}
          <Pressable
            onPress={() => router.push(`/chat/group-settings/${id}`)}
            style={styles.headerActionBtn}
            accessibilityLabel="Cài đặt cuộc trò chuyện"
          >
            <Info size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Stranger Warning Banner (1-1 non-friend chat) */}
      {isStranger && otherMember ? (
        <View
          style={[
            styles.strangerBanner,
            {
              backgroundColor: isDark ? `${colors.warning}20` : '#FFFBEB',
              borderBottomColor: `${colors.warning}45`,
            },
          ]}
        >
          <View style={styles.strangerBannerLeft}>
            <ShieldAlert size={18} color={colors.warning} />
            <Text style={[styles.strangerBannerText, { color: colors.text }]}>
              Người lạ — Hai bạn chưa kết bạn. Hãy cẩn trọng khi chia sẻ thông tin cá nhân.
            </Text>
          </View>

          {(() => {
            const fStatus = conversation?.friendshipStatus ?? 'None';
            const isPendingSent = fStatus === 'PendingSent';
            const isPendingReceived = fStatus === 'PendingReceived';
            const btnBg = isPendingSent
              ? colors.surface
              : isPendingReceived
                ? colors.success
                : colors.primary;
            const btnTextColor = isPendingSent ? colors.textSecondary : '#FFFFFF';
            return (
              <Pressable
                onPress={() => void handleStrangerFriendAction()}
                disabled={isFriendActionPending}
                style={[
                  styles.strangerFriendBtn,
                  {
                    backgroundColor: btnBg,
                    borderColor: colors.border,
                    borderWidth: isPendingSent ? 1 : 0,
                  },
                ]}
              >
                {isFriendActionPending ? (
                  <ActivityIndicator size="small" color={btnTextColor} />
                ) : (
                  <>
                    {isPendingSent ? (
                      <Clock size={13} color={colors.muted} />
                    ) : (
                      <UserPlus size={13} color="#FFFFFF" />
                    )}
                    <Text style={[styles.strangerFriendBtnText, { color: btnTextColor }]}>
                      {getFriendButtonLabel(fStatus)}
                    </Text>
                  </>
                )}
              </Pressable>
            );
          })()}
        </View>
      ) : null}

      {/* Pinned Messages Banner */}
      <PinnedMessagesBanner
        pinnedMessages={pinnedMessages}
        onUnpin={unpinMessage}
        onJumpToMessage={(msgId) => {
          const index = messages.findIndex((m) => m.id === msgId);
          if (index !== -1) {
            flatListRef.current?.scrollToIndex({ index, animated: true });
          }
        }}
      />

      {/* Messages List Area */}
      {isLoadingMessages && messages.length === 0 ? (
        <LoadingView message="Đang tải tin nhắn..." fullScreen />
      ) : messagesError ? (
        <ErrorView
          title="Không thể tải tin nhắn"
          message={messagesError.message}
          fullScreen
        />
      ) : (
        <View style={styles.messageListContainer}>
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onContentSizeChange={() => {
              if (isNearBottomRef.current) {
                flatListRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListHeaderComponent={
              hasOlderMessages ? (
                <Pressable
                  onPress={loadOlderMessages}
                  disabled={isLoadingOlder}
                  style={styles.loadOlderBtn}
                >
                  {isLoadingOlder ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={[styles.loadOlderText, { color: colors.primary }]}>
                      Tải tin nhắn cũ hơn
                    </Text>
                  )}
                </Pressable>
              ) : undefined
            }
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                isSentByMe={Boolean(
                  currentUserId &&
                    item.senderId.toLowerCase() === currentUserId.toLowerCase()
                )}
                isGroup={isGroup}
                currentUserId={currentUserId}
                onReply={(msg) => setReplyToMessage(msg)}
                onDelete={(msgId) => void deleteMessage(msgId)}
                onPin={(msgId) => void pinMessage(msgId)}
                onUnpin={(msgId) => void unpinMessage(msgId)}
                onToggleReaction={handleToggleReaction}
                onVotePoll={handleVotePoll}
                onClosePoll={handleClosePoll}
                onCallBack={(pId, pName, type) => {
                  if (id) void startCall(id, pId, pName, null, type);
                }}
                onImagePress={(uri) => setLightboxUri(uri)}
              />
            )}
            contentContainerStyle={styles.messagesListContent}
          />

          {/* Typing indicator */}
          {typingUsers.length > 0 ? (
            <View style={[styles.typingBanner, { backgroundColor: colors.surface }]}>
              <Text style={[styles.typingText, { color: colors.primary }]}>
                {typingUsers.map((u) => u.username).join(', ')}{' '}
                đang soạn tin...
              </Text>
            </View>
          ) : null}

          {/* New Messages / Scroll to bottom pill */}
          {showScrollBottomPill ? (
            <Pressable
              onPress={scrollToBottom}
              style={[styles.scrollBottomPill, { backgroundColor: colors.primary }]}
              accessibilityLabel="Cuộn xuống dưới cùng"
            >
              <ArrowDown size={14} color="#FFFFFF" />
              <Text style={styles.scrollBottomText}>Tin nhắn mới</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {/* Chat Input Bar */}
      <ChatInputBar
        conversation={conversation}
        currentUserId={currentUserId}
        replyToMessage={replyToMessage}
        onClearReply={() => setReplyToMessage(null)}
        onSendText={handleSendText}
        onSendMedia={handleSendMedia}
        onSendVoice={handleSendVoice}
        onOpenCreatePoll={() => setShowCreatePoll(true)}
        notifyTyping={notifyTyping}
        stopTyping={stopTyping}
      />

      {/* Create Poll Modal */}
      <CreatePollModal
        visible={showCreatePoll}
        onClose={() => setShowCreatePoll(false)}
        onSubmit={handleCreatePoll}
      />

      {/* Media Lightbox Modal */}
      <MediaLightboxModal
        visible={Boolean(lightboxUri)}
        uri={lightboxUri}
        onClose={() => setLightboxUri(null)}
      />
    </KeyboardAvoidingView>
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
    gap: Spacing.xs,
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerInfoWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginLeft: 2,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#E0EDFF',
    ...Typography.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  headerActionBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageListContainer: {
    flex: 1,
    position: 'relative',
  },
  messagesListContent: {
    paddingVertical: Spacing.sm,
  },
  loadOlderBtn: {
    alignSelf: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    marginVertical: Spacing.xs,
  },
  loadOlderText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  typingBanner: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  typingText: {
    ...Typography.xs,
    fontStyle: 'italic',
  },
  scrollBottomPill: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  scrollBottomText: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '700',
  },
  strangerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  strangerBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  strangerBannerText: {
    flex: 1,
    ...Typography.xs,
    fontWeight: '500',
    lineHeight: 16,
  },
  strangerFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    height: 32,
    borderRadius: Radius.full,
  },
  strangerFriendBtnText: {
    ...Typography.xs,
    fontWeight: '700',
  },
});
