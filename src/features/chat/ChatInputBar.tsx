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
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  BarChart2,
  FileText,
  Image as ImageIcon,
  Mic,
  Send,
  X,
} from 'lucide-react-native';
import { MentionSuggestions } from './MentionSuggestions';
import { VoiceRecorderBar } from './VoiceRecorderBar';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { ConversationDto, MessageDto, UploadableFile } from '@/types';
import { validateMediaFiles } from '@/utils/chatMediaHelper';
import { canUserSendMessage } from '@/utils/chatReducers';
import {
  getMentionQuery,
  getMentionSuggestions,
  insertMention,
  MentionSuggestion,
} from '@/utils/mentionHelper';

export interface ChatInputBarProps {
  conversation?: ConversationDto;
  currentUserId?: string;
  replyToMessage?: MessageDto | null;
  onClearReply?: () => void;
  onSendText: (content: string, mentionedUserIds?: string[], mentionAll?: boolean) => Promise<void>;
  onSendMedia: (
    files: UploadableFile[],
    content?: string,
    mentionedUserIds?: string[],
    mentionAll?: boolean
  ) => Promise<void>;
  onSendVoice: (file: UploadableFile, durationSeconds: number, waveformJson: string) => Promise<void>;
  onOpenCreatePoll?: () => void;
  notifyTyping?: () => void;
  stopTyping?: () => void;
}

export function ChatInputBar({
  conversation,
  currentUserId,
  replyToMessage,
  onClearReply,
  onSendText,
  onSendMedia,
  onSendVoice,
  onOpenCreatePoll,
  notifyTyping,
  stopTyping,
}: ChatInputBarProps) {
  const { colors } = useTheme();

  const [text, setText] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<UploadableFile[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Mention Suggestions state
  const isGroup = conversation?.type === 'Group';
  const mentionQuery = getMentionQuery(text, cursorPos);
  const mentionSuggestions =
    mentionQuery.isMentioning && conversation?.members
      ? getMentionSuggestions(conversation.members, mentionQuery.query, isGroup)
      : [];

  // Check permissions to send messages
  const sendCheck = conversation
    ? canUserSendMessage(conversation, currentUserId)
    : { canSend: true };

  // Handle typing debounce
  const handleTextChange = (newText: string) => {
    setText(newText);
    if (newText.trim().length > 0) {
      notifyTyping?.();
    } else {
      stopTyping?.();
    }
  };

  const handleSelectMention = (suggestion: MentionSuggestion) => {
    const { newText, newCursor } = insertMention(
      text,
      mentionQuery.startIndex,
      mentionQuery.query.length,
      suggestion
    );
    setText(newText);
    setCursorPos(newCursor);
  };

  const handlePickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const mappedFiles: UploadableFile[] = result.assets.map((a) => ({
          uri: a.uri,
          name: a.fileName || (a.type === 'video' ? 'video.mp4' : 'image.jpg'),
          type: a.mimeType || (a.type === 'video' ? 'video/mp4' : 'image/jpeg'),
          size: a.fileSize,
        }));

        const validation = validateMediaFiles(mappedFiles);
        if (!validation.valid) {
          Alert.alert('Tệp không hợp lệ', validation.error);
          return;
        }

        setSelectedMedia(mappedFiles);
      }
    } catch (err) {
      console.warn('Failed to pick media:', err);
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const doc = result.assets[0];
        const file: UploadableFile = {
          uri: doc.uri,
          name: doc.name,
          type: doc.mimeType || 'application/octet-stream',
          size: doc.size,
        };
        setSelectedMedia([file]);
      }
    } catch (err) {
      console.warn('Failed to pick document:', err);
    }
  };

  const extractMentions = (rawText: string) => {
    const mentionedIds: string[] = [];
    let mentionAll = false;

    if (isGroup && conversation?.members) {
      if (rawText.includes('@Tất cả')) {
        mentionAll = true;
      }
      for (const m of conversation.members) {
        const rawName = m.nickname || m.displayName;
        if (!rawName) continue;
        const escapedName = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = new RegExp(`@${escapedName}(?:$|[\\s.,!?:;])`, 'i');
        if (pattern.test(rawText)) {
          if (!mentionedIds.includes(m.userId)) {
            mentionedIds.push(m.userId);
          }
        }
      }
    }

    return {
      mentionedUserIds: mentionedIds.length > 0 ? mentionedIds : undefined,
      mentionAll: mentionAll || undefined,
    };
  };

  const handleSend = async () => {
    if (isSending) return;
    const cleanText = text.trim();

    if (!cleanText && selectedMedia.length === 0) return;

    setIsSending(true);
    stopTyping?.();

    try {
      const { mentionedUserIds, mentionAll } = extractMentions(cleanText);

      if (selectedMedia.length > 0) {
        await onSendMedia(
          selectedMedia,
          cleanText || undefined,
          mentionedUserIds,
          mentionAll
        );
        setSelectedMedia([]);
        setText('');
      } else {
        await onSendText(cleanText, mentionedUserIds, mentionAll);
        setText('');
      }
      onClearReply?.();
    } catch (err) {
      console.warn('Error sending message:', err);
      Alert.alert('Lỗi', 'Không thể gửi tin nhắn. Vui lòng thử lại.');
    } finally {
      setIsSending(false);
    }
  };

  // If conversation is locked / disbanded
  if (!sendCheck.canSend) {
    const lockText =
      sendCheck.reason === 'disbanded'
        ? 'Nhóm này đã giải tán. Bạn không thể gửi tin nhắn.'
        : 'Chỉ trưởng hoặc phó nhóm mới có quyền gửi tin nhắn.';
    return (
      <View style={[styles.lockedBanner, { backgroundColor: colors.surfaceSecondary }]}>
        <Text style={[styles.lockedText, { color: colors.muted }]}>{lockText}</Text>
      </View>
    );
  }

  // Voice recording mode
  if (isRecordingVoice) {
    return (
      <VoiceRecorderBar
        onCancel={() => setIsRecordingVoice(false)}
        onSend={async (file, duration, waveform) => {
          setIsRecordingVoice(false);
          await onSendVoice(file, duration, waveform);
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      {/* Mention Suggestions Popup */}
      {mentionSuggestions.length > 0 ? (
        <MentionSuggestions
          suggestions={mentionSuggestions}
          onSelect={handleSelectMention}
        />
      ) : null}

      {/* Reply Preview Bar */}
      {replyToMessage ? (
        <View style={[styles.replyBar, { backgroundColor: colors.surfaceSecondary }]}>
          <View style={styles.replyBarContent}>
            <Text style={[styles.replyBarSender, { color: colors.primary }]}>
              Đang trả lời: {replyToMessage.senderDisplayName || 'Người dùng'}
            </Text>
            <Text numberOfLines={1} style={[styles.replyBarText, { color: colors.textSecondary }]}>
              {replyToMessage.content || '[Tệp đính kèm]'}
            </Text>
          </View>
          <Pressable onPress={onClearReply} hitSlop={8} style={styles.clearReplyBtn}>
            <X size={18} color={colors.muted} />
          </Pressable>
        </View>
      ) : null}

      {/* Selected Media Preview Grid */}
      {selectedMedia.length > 0 ? (
        <ScrollView horizontal style={styles.mediaPreviewScroll}>
          {selectedMedia.map((f, idx) => {
            const previewUri = 'uri' in f ? f.uri : '';
            return (
              <View key={idx} style={styles.previewThumbWrapper}>
                <Image source={{ uri: previewUri }} style={styles.previewThumb} contentFit="cover" />
                <Pressable
                  onPress={() => setSelectedMedia((prev) => prev.filter((_, i) => i !== idx))}
                  style={styles.removeMediaBtn}
                >
                  <X size={12} color="#FFFFFF" />
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Main Input Row */}
      <View style={styles.inputRow}>
        {/* Attach Media Button */}
        <Pressable onPress={handlePickImages} style={styles.actionBtn} accessibilityLabel="Chọn ảnh/video">
          <ImageIcon size={22} color={colors.primary} />
        </Pressable>

        {/* Attach Document Button */}
        <Pressable onPress={handlePickDocument} style={styles.actionBtn} accessibilityLabel="Chọn tệp">
          <FileText size={22} color={colors.primary} />
        </Pressable>

        {/* Create Poll Button (Group chats only) */}
        {isGroup && onOpenCreatePoll ? (
          <Pressable onPress={onOpenCreatePoll} style={styles.actionBtn} accessibilityLabel="Tạo bình chọn">
            <BarChart2 size={22} color={colors.primary} />
          </Pressable>
        ) : null}

        {/* Text Input */}
        <TextInput
          value={text}
          onChangeText={handleTextChange}
          onSelectionChange={(e) => setCursorPos(e.nativeEvent.selection.start)}
          onBlur={stopTyping}
          placeholder="Nhập tin nhắn..."
          placeholderTextColor={colors.placeholder}
          multiline
          style={[
            styles.textInput,
            {
              backgroundColor: colors.surfaceSecondary,
              color: colors.text,
            },
          ]}
        />

        {/* Voice Record Toggle or Send Button */}
        {text.trim().length === 0 && selectedMedia.length === 0 ? (
          <Pressable
            onPress={() => setIsRecordingVoice(true)}
            style={styles.actionBtn}
            accessibilityLabel="Ghi âm tin nhắn thoại"
          >
            <Mic size={22} color={colors.primary} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSend}
            disabled={isSending}
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
            accessibilityLabel="Gửi tin nhắn"
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Send size={18} color="#FFFFFF" />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingBottom: Spacing.sm,
  },
  lockedBanner: {
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedText: {
    ...Typography.sm,
    fontWeight: '500',
    textAlign: 'center',
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderLeftWidth: 3,
    borderLeftColor: '#0068FF',
  },
  replyBarContent: {
    flex: 1,
  },
  replyBarSender: {
    fontSize: 11,
    fontWeight: '700',
  },
  replyBarText: {
    fontSize: 12,
  },
  clearReplyBtn: {
    padding: Spacing.xs,
  },
  mediaPreviewScroll: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    maxHeight: 70,
  },
  previewThumbWrapper: {
    position: 'relative',
    marginRight: Spacing.sm,
  },
  previewThumb: {
    width: 54,
    height: 54,
    borderRadius: Radius.sm,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.xs,
    gap: 6,
  },
  actionBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    maxHeight: 100,
    ...Typography.sm,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
