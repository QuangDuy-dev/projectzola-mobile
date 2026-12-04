import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import {
  Bot,
  Check,
  CheckCheck,
  Copy,
  CornerUpLeft,
  FileText,
  Pin,
  PinOff,
  Play,
  Trash2,
} from 'lucide-react-native';
import { CallLogCard } from './CallLogCard';
import { PollCard } from './PollCard';
import { VoiceMessageBubble } from './VoiceMessageBubble';
import { UserAvatar } from '@/components/common/UserAvatar';
import { parseCallLogPayload } from '@/hooks/useCallSignaling';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { CallType, MessageDto } from '@/types';
import { formatDateTime } from '@/utils/formatters';
import { getMediaHeaders, resolveMediaUrl } from '@/utils/mediaUrl';

export interface MessageBubbleProps {
  message: MessageDto;
  isSentByMe: boolean;
  isGroup?: boolean;
  currentUserId?: string;
  onReply?: (message: MessageDto) => void;
  onDelete?: (messageId: string) => void;
  onPin?: (messageId: string) => void;
  onUnpin?: (messageId: string) => void;
  onToggleReaction?: (messageId: string, reactionType: string) => void;
  onVotePoll?: (pollId: string, optionIds: string[]) => void;
  onClosePoll?: (pollId: string) => void;
  onCallBack?: (partnerId: string, partnerName: string, type: CallType) => void;
  onImagePress?: (uri: string) => void;
}

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡'];

export function MessageBubble({
  message,
  isSentByMe,
  isGroup = false,
  currentUserId,
  onReply,
  onDelete,
  onPin,
  onUnpin,
  onToggleReaction,
  onVotePoll,
  onClosePoll,
  onCallBack,
  onImagePress,
}: MessageBubbleProps) {
  const { colors } = useTheme();
  const [showActionModal, setShowActionModal] = useState(false);

  const isCallLog = Boolean(message.type === 'Call' || parseCallLogPayload(message.content));
  const isPoll = Boolean(message.type === 'Poll' || message.poll);
  const audioAttachment = message.attachments?.find((m) => m.attachmentType === 'Audio');
  const isVoice = Boolean(message.type === 'Voice' || audioAttachment);
  const audioUri = resolveMediaUrl(audioAttachment?.storageUrl);

  const imageAttachments = message.attachments?.filter((m) => m.attachmentType === 'Image') ?? [];
  const videoAttachments = message.attachments?.filter((m) => m.attachmentType === 'Video') ?? [];
  const fileAttachments =
    message.attachments?.filter(
      (m) =>
        m.attachmentType !== 'Image' &&
        m.attachmentType !== 'Audio' &&
        m.attachmentType !== 'Video'
    ) ?? [];

  const formatFileSize = (bytes?: number): string => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Group text into mentions and regular words
  const renderFormattedText = (text: string) => {
    const parts = text.split(/(@[^\s@]+|@Tất cả)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        return (
          <Text
            key={index}
            style={[styles.mentionText, { color: isSentByMe ? '#003B99' : colors.primary }]}
          >
            {part}
          </Text>
        );
      }
      return <Text key={index}>{part}</Text>;
    });
  };

  const handleSelectReaction = (emoji: string) => {
    setShowActionModal(false);
    onToggleReaction?.(message.id, emoji);
  };

  return (
    <View
      style={[
        styles.rowContainer,
        isSentByMe ? styles.rowSent : styles.rowReceived,
      ]}
    >
      {/* Sender Avatar for received messages in group */}
      {!isSentByMe && isGroup ? (
        <UserAvatar
          name={message.senderDisplayName}
          size={32}
          showOnlineDot={false}
          style={styles.avatarMargin}
        />
      ) : null}

      <View
        style={[
          styles.bubbleWrapper,
          isSentByMe ? styles.bubbleWrapperSent : styles.bubbleWrapperReceived,
        ]}
      >
        {/* Sender Name in Group */}
        {!isSentByMe && isGroup && message.senderDisplayName ? (
          <Text style={[styles.senderName, { color: colors.muted }]}>
            {message.senderDisplayName}
          </Text>
        ) : null}

        {/* Reply Quote Preview */}
        {message.replyToMessageId ? (
          <View
            style={[
              styles.replyQuoteBox,
              {
                backgroundColor: isSentByMe
                  ? `${colors.primaryDark}15`
                  : colors.surfaceSecondary,
                borderLeftColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.replySender, { color: colors.primary }]}>
              {message.replyTo?.senderDisplayName || 'Tin nhắn'}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.replyContent, { color: colors.textSecondary }]}
            >
              {message.replyTo?.content || '[Tệp đính kèm]'}
            </Text>
          </View>
        ) : null}

        {/* Message Content Body */}
        <Pressable
          onLongPress={() => setShowActionModal(true)}
          delayLongPress={250}
          style={({ pressed }) => [
            styles.bubbleBody,
            {
              backgroundColor: isSentByMe
                ? colors.sentBubble
                : colors.receivedBubble,
              borderColor: isSentByMe
                ? colors.sentBubbleBorder
                : colors.receivedBubbleBorder,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          {/* Auto-Reply Badge */}
          {!message.isDeleted && message.isAutoReply ? (
            <View
              style={[
                styles.autoReplyBadge,
                {
                  backgroundColor: isSentByMe
                    ? `${colors.primaryDark}14`
                    : colors.surfaceSecondary,
                },
              ]}
            >
              <Bot size={11} color={colors.primary} />
              <Text style={[styles.autoReplyBadgeText, { color: colors.primary }]}>
                Tin nhắn tự động
              </Text>
            </View>
          ) : null}

          {/* Deleted State */}
          {message.isDeleted ? (
            <Text style={[styles.deletedText, { color: colors.muted }]}>
              {message.content || 'Tin nhắn đã bị thu hồi'}
            </Text>
          ) : isCallLog ? (
            /* Call Log Card */
            <CallLogCard
              message={message}
              currentUserId={currentUserId}
              onCallBack={onCallBack}
            />
          ) : isPoll && message.poll ? (
            /* Poll Card */
            <PollCard
              poll={message.poll}
              currentUserId={currentUserId}
              onVote={(optIds) => onVotePoll?.(message.poll!.id, optIds)}
              onClose={(pId) => onClosePoll?.(pId)}
            />
          ) : isVoice && audioUri ? (
            /* Voice Message */
            <VoiceMessageBubble
              uri={audioUri}
              durationSeconds={audioAttachment?.durationSeconds || 0}
              waveformJson={audioAttachment?.waveformJson}
              isSentByMe={isSentByMe}
            />
          ) : (
            <>
              {/* Media Images Grid */}
              {imageAttachments.length > 0 ? (
                <View style={styles.mediaGrid}>
                  {imageAttachments.map((media, idx) => {
                    const resolvedUri = resolveMediaUrl(media.storageUrl);
                    if (!resolvedUri) return null;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => onImagePress?.(resolvedUri)}
                        style={styles.mediaThumbContainer}
                      >
                        <Image
                          source={{
                            uri: resolvedUri,
                            headers: getMediaHeaders(resolvedUri),
                          }}
                          style={styles.mediaThumb}
                          contentFit="cover"
                          transition={150}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Media Videos Grid */}
              {videoAttachments.length > 0 ? (
                <View style={styles.mediaGrid}>
                  {videoAttachments.map((media, idx) => {
                    const resolvedUri = resolveMediaUrl(media.storageUrl);
                    const thumbnailUri = resolveMediaUrl(media.thumbnailUrl) || resolvedUri;
                    if (!resolvedUri) return null;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => onImagePress?.(resolvedUri)}
                        style={styles.mediaThumbContainer}
                      >
                        {thumbnailUri ? (
                          <Image
                            source={{
                              uri: thumbnailUri,
                              headers: getMediaHeaders(thumbnailUri),
                            }}
                            style={styles.mediaThumb}
                            contentFit="cover"
                            transition={150}
                          />
                        ) : (
                          <View
                            style={[
                              styles.mediaThumb,
                              {
                                backgroundColor: '#1E293B',
                                alignItems: 'center',
                                justifyContent: 'center',
                              },
                            ]}
                          />
                        )}
                        <View style={styles.videoPlayOverlay}>
                          <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* File Attachments */}
              {fileAttachments.length > 0 ? (
                <View style={styles.fileListContainer}>
                  {fileAttachments.map((file, idx) => {
                    const fileUri = resolveMediaUrl(file.storageUrl);
                    const fileName =
                      file.originalFileName ||
                      file.storageUrl.split('/').pop() ||
                      'Tệp đính kèm';
                    const sizeStr = formatFileSize(file.fileSizeBytes);
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => {
                          if (fileUri) void Linking.openURL(fileUri);
                        }}
                        style={[
                          styles.fileCard,
                          {
                            backgroundColor: isSentByMe
                              ? `${colors.primaryDark}15`
                              : colors.surfaceSecondary,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.fileIconBox,
                            { backgroundColor: colors.primaryLight },
                          ]}
                        >
                          <FileText size={20} color={colors.primary} />
                        </View>
                        <View style={styles.fileInfo}>
                          <Text
                            numberOfLines={1}
                            style={[styles.fileNameText, { color: colors.text }]}
                          >
                            {fileName}
                          </Text>
                          {sizeStr ? (
                            <Text
                              style={[styles.fileSizeText, { color: colors.muted }]}
                            >
                              {sizeStr}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Text Message */}
              {message.content ? (
                <Text
                  style={[
                    styles.messageText,
                    { color: isSentByMe ? colors.text : colors.text },
                  ]}
                >
                  {renderFormattedText(message.content)}
                </Text>
              ) : null}
            </>
          )}

          {/* Timestamp & Status */}
          <View style={styles.metaRow}>
            <Text style={[styles.timestampText, { color: colors.muted }]}>
              {formatDateTime(message.createdAt)}
            </Text>
            {isSentByMe ? (
              <CheckCheck size={14} color={colors.primary} />
            ) : null}
          </View>
        </Pressable>

        {/* Reactions Pill Display */}
        {message.reactions && message.reactions.length > 0 ? (
          <View
            style={[
              styles.reactionsContainer,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {message.reactions.map((r, idx) => (
              <Text key={idx} style={styles.reactionPillItem}>
                {r.emoji} {r.count > 1 ? r.count : ''}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      {/* Long Press Action Modal */}
      <Modal
        visible={showActionModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowActionModal(false)}
        >
          <View
            style={[
              styles.actionMenuCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {/* Reaction Picker Bar */}
            <View style={styles.reactionPickerRow}>
              {REACTION_EMOJIS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => handleSelectReaction(emoji)}
                  style={styles.reactionBtn}
                >
                  <Text style={styles.reactionEmoji}>{emoji}</Text>
                </Pressable>
              ))}
            </View>

            <View style={[styles.menuDivider, { backgroundColor: colors.divider }]} />

            {/* Reply Option */}
            {onReply ? (
              <Pressable
                onPress={() => {
                  setShowActionModal(false);
                  onReply(message);
                }}
                style={styles.menuItem}
              >
                <CornerUpLeft size={18} color={colors.text} />
                <Text style={[styles.menuItemText, { color: colors.text }]}>
                  Trả lời
                </Text>
              </Pressable>
            ) : null}

            {/* Pin / Unpin Option */}
            {message.isPinned && onUnpin ? (
              <Pressable
                onPress={() => {
                  setShowActionModal(false);
                  onUnpin(message.id);
                }}
                style={styles.menuItem}
              >
                <PinOff size={18} color={colors.text} />
                <Text style={[styles.menuItemText, { color: colors.text }]}>
                  Bỏ ghim tin nhắn
                </Text>
              </Pressable>
            ) : onPin ? (
              <Pressable
                onPress={() => {
                  setShowActionModal(false);
                  onPin(message.id);
                }}
                style={styles.menuItem}
              >
                <Pin size={18} color={colors.text} />
                <Text style={[styles.menuItemText, { color: colors.text }]}>
                  Ghim tin nhắn
                </Text>
              </Pressable>
            ) : null}

            {/* Delete / Revoke Option */}
            {isSentByMe && !message.isDeleted && onDelete ? (
              <Pressable
                onPress={() => {
                  setShowActionModal(false);
                  onDelete(message.id);
                }}
                style={styles.menuItem}
              >
                <Trash2 size={18} color={colors.danger} />
                <Text style={[styles.menuItemText, { color: colors.danger }]}>
                  Thu hồi tin nhắn
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  rowContainer: {
    flexDirection: 'row',
    marginVertical: 4,
    paddingHorizontal: Spacing.md,
  },
  rowSent: {
    justifyContent: 'flex-end',
  },
  rowReceived: {
    justifyContent: 'flex-start',
  },
  avatarMargin: {
    marginRight: Spacing.xs,
    alignSelf: 'flex-end',
  },
  bubbleWrapper: {
    maxWidth: '82%',
    position: 'relative',
  },
  bubbleWrapperSent: {
    alignItems: 'flex-end',
  },
  bubbleWrapperReceived: {
    alignItems: 'flex-start',
  },
  senderName: {
    ...Typography.xs,
    fontWeight: '600',
    marginBottom: 2,
    marginLeft: 4,
  },
  replyQuoteBox: {
    borderLeftWidth: 3,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.xs,
    marginBottom: 4,
    width: '100%',
  },
  replySender: {
    fontSize: 11,
    fontWeight: '700',
  },
  replyContent: {
    fontSize: 12,
  },
  bubbleBody: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  deletedText: {
    ...Typography.sm,
    fontStyle: 'italic',
  },
  autoReplyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    marginBottom: 4,
  },
  autoReplyBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: Spacing.xs,
  },
  mediaThumbContainer: {
    borderRadius: Radius.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  videoPlayOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileListContainer: {
    gap: Spacing.xs,
    marginVertical: 4,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
    maxWidth: 240,
  },
  fileIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileInfo: {
    flex: 1,
  },
  fileNameText: {
    ...Typography.sm,
    fontWeight: '600',
  },
  fileSizeText: {
    ...Typography.xs,
    marginTop: 2,
  },
  mediaThumb: {
    width: 140,
    height: 140,
  },
  messageText: {
    ...Typography.md,
    lineHeight: 22,
  },
  mentionText: {
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  timestampText: {
    fontSize: 10,
  },
  reactionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: -8,
    marginRight: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  reactionPillItem: {
    fontSize: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  actionMenuCard: {
    width: 280,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  reactionPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.xs,
  },
  reactionBtn: {
    padding: 6,
  },
  reactionEmoji: {
    fontSize: 24,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.sm,
  },
  menuItemText: {
    ...Typography.sm,
    fontWeight: '500',
  },
});
