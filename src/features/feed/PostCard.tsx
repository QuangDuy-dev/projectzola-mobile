import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { FeedPostDto, PostDto } from '@/types';
import { formatRelativeTime } from '@/utils/formatters';
import { getMediaHeaders, resolveMediaUrl } from '@/utils/mediaUrl';

export interface PostCardProps {
  post: FeedPostDto | PostDto;
  currentUserId?: string;
  onToggleReaction?: (postId: string, type: 'Like' | 'Dislike') => void;
  onOpenComments?: (postId: string) => void;
  onImagePress?: (uri: string) => void;
  onDeletePost?: (postId: string) => void;
}

export function PostCard({
  post,
  currentUserId,
  onToggleReaction,
  onOpenComments,
  onImagePress,
  onDeletePost,
}: PostCardProps) {
  const router = useRouter();
  const { colors } = useTheme();

  // Extract author info safely supporting both FeedPostDto and PostDto
  const authorId = 'author' in post ? post.author.id : post.userId;
  const authorName = 'author' in post ? post.author.displayName : post.displayName;
  const authorUsername = 'author' in post ? post.author.username : post.username;
  const authorAvatar = 'author' in post ? post.author.avatarUrl : post.userAvatarUrl;

  const isMyPost = currentUserId && authorId?.toLowerCase() === currentUserId.toLowerCase();
  const isLiked = post.currentUserReaction === 'Like';

  const avatarUri = resolveMediaUrl(authorAvatar);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Post Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.push(`/profile/${authorId}`)}
          style={styles.authorInfoPress}
        >
          <UserAvatar uri={avatarUri} name={authorName} size={44} />
          <View style={styles.authorTextCol}>
            <Text style={[styles.authorName, { color: colors.text }]}>
              {authorName || 'Người dùng Zola'}
            </Text>
            <Text style={[styles.timeText, { color: colors.muted }]}>
              {formatRelativeTime(post.createdAt)} • @{authorUsername}
            </Text>
          </View>
        </Pressable>

        {isMyPost && onDeletePost ? (
          <Pressable
            onPress={() => onDeletePost(post.id)}
            hitSlop={8}
            style={styles.moreBtn}
            accessibilityLabel="Xóa bài viết"
          >
            <Trash2 size={18} color={colors.danger} />
          </Pressable>
        ) : null}
      </View>

      {/* Post Text Content */}
      {post.content ? (
        <Text style={[styles.contentText, { color: colors.text }]}>
          {post.content}
        </Text>
      ) : null}

      {/* Post Media Grid */}
      {post.media && post.media.length > 0 ? (
        <View style={styles.mediaContainer}>
          {post.media.map((media, idx) => {
            const uri = resolveMediaUrl(media.url);
            if (!uri) return null;
            return (
              <Pressable
                key={media.id || idx}
                onPress={() => onImagePress?.(uri)}
                style={post.media.length === 1 ? styles.singleMediaBox : styles.multiMediaBox}
              >
                <Image
                  source={{
                    uri,
                    headers: getMediaHeaders(uri),
                  }}
                  style={styles.mediaImage}
                  contentFit="cover"
                  transition={150}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Post Actions Bar */}
      <View style={[styles.actionsBar, { borderTopColor: colors.divider }]}>
        {/* Like Button */}
        <Pressable
          onPress={() => onToggleReaction?.(post.id, 'Like')}
          style={styles.actionButton}
          accessibilityLabel="Thích bài viết"
        >
          <Heart
            size={20}
            color={isLiked ? colors.danger : colors.muted}
            fill={isLiked ? colors.danger : 'transparent'}
          />
          <Text
            style={[
              styles.actionLabel,
              { color: isLiked ? colors.danger : colors.muted, fontWeight: isLiked ? '700' : '500' },
            ]}
          >
            {post.likeCount > 0 ? post.likeCount : 'Thích'}
          </Text>
        </Pressable>

        {/* Comment Button */}
        <Pressable
          onPress={() => onOpenComments?.(post.id)}
          style={styles.actionButton}
          accessibilityLabel="Bình luận"
        >
          <MessageCircle size={20} color={colors.muted} />
          <Text style={[styles.actionLabel, { color: colors.muted }]}>
            {post.commentCount > 0 ? post.commentCount : 'Bình luận'}
          </Text>
        </Pressable>

        {/* Share Button Placeholder */}
        <Pressable
          onPress={() => {
            // Share placeholder
          }}
          style={styles.actionButton}
          accessibilityLabel="Chia sẻ"
        >
          <Share2 size={19} color={colors.muted} />
          <Text style={[styles.actionLabel, { color: colors.muted }]}>Chia sẻ</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingTop: Spacing.md,
    marginBottom: Spacing.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  authorInfoPress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  authorTextCol: {
    flex: 1,
  },
  authorName: {
    ...Typography.md,
    fontWeight: '700',
  },
  timeText: {
    ...Typography.xs,
    marginTop: 2,
  },
  moreBtn: {
    padding: Spacing.xs,
  },
  contentText: {
    ...Typography.md,
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm + 2,
  },
  mediaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: Spacing.sm,
  },
  singleMediaBox: {
    width: '100%',
    height: 280,
  },
  multiMediaBox: {
    width: '49%',
    height: 180,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  actionLabel: {
    ...Typography.sm,
  },
});
