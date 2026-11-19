import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Send, Trash2, X } from 'lucide-react-native';
import { EmptyView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { commentService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { CommentDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export interface CommentSheetProps {
  postId?: string | null;
  visible: boolean;
  onClose: () => void;
}

export function CommentSheet({ postId, visible, onClose }: CommentSheetProps) {
  const { colors } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const [comments, setComments] = useState<CommentDto[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible && postId) {
      setIsLoading(true);
      commentService
        .getByPost(postId, { page: 1, pageSize: 50 })
        .then((res) => setComments(res.items || []))
        .catch(() => undefined)
        .finally(() => setIsLoading(false));
    } else {
      setComments([]);
      setInputText('');
    }
  }, [visible, postId]);

  const handleSendComment = async () => {
    const clean = inputText.trim();
    if (!postId || !clean || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const newComment = await commentService.create(postId, { content: clean });
      setComments((prev) => [...prev, newComment]);
      setInputText('');
    } catch (err) {
      console.warn('Failed to post comment:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentService.delete(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      console.warn('Failed to delete comment:', err);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.sheetContainer, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Bình luận ({comments.length})
            </Text>
            <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {/* Comments List */}
          {isLoading ? (
            <LoadingView message="Đang tải bình luận..." fullScreen={false} style={{ flex: 1 }} />
          ) : comments.length === 0 ? (
            <EmptyView
              title="Chưa có bình luận nào"
              description="Hãy là người đầu tiên bình luận về bài viết này!"
              fullScreen={false}
              style={{ flex: 1 }}
            />
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.commentsListContent}
              renderItem={({ item }) => {
                const avatarUri = resolveMediaUrl(item.userAvatarUrl);
                const isMyComment =
                  currentUserId && item.userId.toLowerCase() === currentUserId.toLowerCase();
                return (
                  <View style={styles.commentItemRow}>
                    <UserAvatar uri={avatarUri} name={item.displayName} size={36} />
                    <View style={[styles.commentBubble, { backgroundColor: colors.surfaceSecondary }]}>
                      <View style={styles.commentTopLine}>
                        <Text style={[styles.commentAuthorName, { color: colors.text }]}>
                          {item.displayName}
                        </Text>
                        <Text style={[styles.commentTime, { color: colors.muted }]}>
                          {formatRelativeTime(item.createdAt)}
                        </Text>
                      </View>
                      <Text style={[styles.commentBody, { color: colors.text }]}>
                        {item.content}
                      </Text>
                    </View>
                    {isMyComment ? (
                      <Pressable
                        onPress={() => handleDeleteComment(item.id)}
                        hitSlop={8}
                        style={styles.deleteCommentBtn}
                      >
                        <Trash2 size={16} color={colors.muted} />
                      </Pressable>
                    ) : null}
                  </View>
                );
              }}
            />
          )}

          {/* Comment Input Bar */}
          <View style={[styles.inputRow, { borderTopColor: colors.border }]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Viết bình luận..."
              placeholderTextColor={colors.placeholder}
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <Pressable
              onPress={handleSendComment}
              disabled={isSubmitting || !inputText.trim()}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isSubmitting || !inputText.trim() ? 0.6 : 1,
                },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Send size={18} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    height: '75%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    ...Typography.md,
    fontWeight: '700',
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  commentsListContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  commentItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  commentBubble: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 2,
  },
  commentTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentAuthorName: {
    ...Typography.xs,
    fontWeight: '700',
  },
  commentTime: {
    fontSize: 10,
  },
  commentBody: {
    ...Typography.sm,
    lineHeight: 18,
  },
  deleteCommentBtn: {
    padding: Spacing.xs,
    alignSelf: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 40,
    ...Typography.sm,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
