import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Send, Trash2 } from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { MediaLightboxModal } from '@/features/chat/MediaLightboxModal';
import { PostCard } from '@/features/feed/PostCard';
import { commentService, postService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { CommentDto, PostDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const [post, setPost] = useState<PostDto | null>(null);
  const [comments, setComments] = useState<CommentDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);

  const fetchPostAndComments = async () => {
    if (!id) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [postData, commentData] = await Promise.all([
        postService.getById(id),
        commentService.getByPost(id, { page: 1, pageSize: 50 }),
      ]);
      setPost(postData);
      setComments(commentData.items || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải bài viết';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchPostAndComments();
  }, [id]);

  const handleSendComment = async () => {
    const clean = commentText.trim();
    if (!id || !clean || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      const newComment = await commentService.create(id, { content: clean });
      setComments((prev) => [...prev, newComment]);
      setCommentText('');
      if (post) {
        setPost({ ...post, commentCount: (post.commentCount || 0) + 1 });
      }
    } catch (err) {
      console.warn('Failed to send comment:', err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentService.delete(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (post) {
        setPost({ ...post, commentCount: Math.max(0, (post.commentCount || 1) - 1) });
      }
    } catch (err) {
      console.warn('Failed to delete comment:', err);
    }
  };

  const handleToggleReaction = async (type: 'Like' | 'Dislike') => {
    if (!id || !post) return;
    try {
      const reaction = await postService.toggleReaction(id, { type });
      setPost({
        ...post,
        currentUserReaction: reaction,
        likeCount:
          reaction === 'Like'
            ? post.likeCount + 1
            : post.currentUserReaction === 'Like'
              ? Math.max(0, post.likeCount - 1)
              : post.likeCount,
      });
    } catch (err) {
      console.warn('Failed to toggle reaction:', err);
    }
  };

  if (isLoading) {
    return <LoadingView message="Đang tải bài viết..." fullScreen />;
  }

  if (errorMessage || !post) {
    return (
      <ErrorView
        title="Không tìm thấy bài viết"
        message={errorMessage || 'Bài viết có thể đã bị xóa.'}
        retryLabel="Quay lại"
        onRetry={() => router.back()}
        fullScreen
      />
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg }]}
    >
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
        <Text style={styles.headerTitle}>Bài viết</Text>
        <View style={{ width: 32 }} />
      </View>

      <FlatList
        data={comments}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.scrollList}
        ListHeaderComponent={
          <View style={{ marginBottom: Spacing.md }}>
            <PostCard
              post={post}
              currentUserId={currentUserId}
              onToggleReaction={(_, type) => void handleToggleReaction(type)}
              onImagePress={(uri) => setLightboxUri(uri)}
            />
            <Text style={[styles.commentSectionHeader, { color: colors.textSecondary }]}>
              Bình luận ({comments.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyView
            title="Chưa có bình luận"
            description="Hãy là người đầu tiên bình luận về bài viết này!"
            fullScreen={false}
          />
        }
        renderItem={({ item }) => {
          const avatarUri = resolveMediaUrl(item.userAvatarUrl);
          const isMyComment =
            currentUserId && item.userId.toLowerCase() === currentUserId.toLowerCase();
          return (
            <View style={styles.commentRow}>
              <UserAvatar uri={avatarUri} name={item.displayName} size={36} />
              <View style={[styles.commentBubble, { backgroundColor: colors.surface }]}>
                <View style={styles.commentTopLine}>
                  <Text style={[styles.commentAuthorName, { color: colors.text }]}>
                    {item.displayName}
                  </Text>
                  <Text style={[styles.commentTime, { color: colors.muted }]}>
                    {formatRelativeTime(item.createdAt)}
                  </Text>
                </View>
                <Text style={[styles.commentContent, { color: colors.text }]}>
                  {item.content}
                </Text>
              </View>
              {isMyComment ? (
                <Pressable
                  onPress={() => handleDeleteComment(item.id)}
                  hitSlop={8}
                  style={styles.deleteBtn}
                >
                  <Trash2 size={16} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />

      {/* Bottom Comment Input Bar */}
      <View style={[styles.commentInputRow, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          value={commentText}
          onChangeText={setCommentText}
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
          disabled={isSubmittingComment || !commentText.trim()}
          style={[
            styles.sendBtn,
            {
              backgroundColor: colors.primary,
              opacity: isSubmittingComment || !commentText.trim() ? 0.6 : 1,
            },
          ]}
        >
          {isSubmittingComment ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Send size={18} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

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
  commentSectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  commentBubble: {
    flex: 1,
    borderRadius: Radius.lg,
    padding: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  commentTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentAuthorName: {
    ...Typography.xs,
    fontWeight: '700',
  },
  commentTime: {
    fontSize: 10,
  },
  commentContent: {
    ...Typography.sm,
    lineHeight: 18,
  },
  deleteBtn: {
    padding: Spacing.xs,
    alignSelf: 'center',
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 42,
    ...Typography.sm,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
