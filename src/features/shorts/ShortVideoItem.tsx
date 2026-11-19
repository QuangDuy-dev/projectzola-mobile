import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useRouter } from 'expo-router';
import { Heart, MessageCircle, Volume2, VolumeX } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { FeedPostDto } from '@/types';
import { getMediaHeaders, resolveMediaUrl } from '@/utils/mediaUrl';

export interface ShortVideoItemProps {
  post: FeedPostDto;
  isActive: boolean;
  isMuted: boolean;
  height: number;
  onToggleMute: () => void;
  onToggleLike: (postId: string) => void;
  onOpenComments: (postId: string) => void;
}

export function ShortVideoItem({
  post,
  isActive,
  isMuted,
  height,
  onToggleMute,
  onToggleLike,
  onOpenComments,
}: ShortVideoItemProps) {
  const router = useRouter();

  const videoMedia = post.media?.find((m) => m.mediaType === 'Video') || post.media?.[0];
  const videoUri = resolveMediaUrl(videoMedia?.url);

  const authorId = post.author?.id || post.userId;
  const authorName = post.author?.displayName || post.authorName || 'Người dùng Zola';
  const authorAvatar = resolveMediaUrl(post.author?.avatarUrl || post.authorAvatarUrl);
  const isLiked = post.currentUserReaction === 'Like';

  const player = useVideoPlayer(
    videoUri
      ? {
          uri: videoUri,
          headers: getMediaHeaders(videoUri),
        }
      : null,
    (p) => {
      p.loop = true;
      p.muted = isMuted;
    }
  );

  useEffect(() => {
    if (!player) return;
    player.muted = isMuted;
  }, [player, isMuted]);

  useEffect(() => {
    if (!player) return;
    if (isActive) {
      player.play();
    } else {
      player.pause();
      player.currentTime = 0;
    }
  }, [player, isActive]);

  return (
    <View style={[styles.container, { height }]}>
      {/* Background Video Player */}
      {player ? (
        <VideoView
          player={player}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          nativeControls={false}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholderDark]} />
      )}

      {/* Screen Tap Overlay for Mute Toggle */}
      <Pressable onPress={onToggleMute} style={StyleSheet.absoluteFill} />

      {/* Mute indicator top right */}
      <Pressable onPress={onToggleMute} style={styles.muteButton}>
        {isMuted ? (
          <VolumeX size={20} color="#FFFFFF" />
        ) : (
          <Volume2 size={20} color="#FFFFFF" />
        )}
      </Pressable>

      {/* Right Side Interaction Column */}
      <View style={styles.rightActionColumn}>
        {/* Author Avatar */}
        <Pressable
          onPress={() => authorId && router.push(`/profile/${authorId}`)}
          style={styles.avatarButton}
        >
          <UserAvatar uri={authorAvatar} name={authorName} size={48} showOnlineDot={false} />
        </Pressable>

        {/* Like Button */}
        <Pressable
          onPress={() => onToggleLike(post.id)}
          style={styles.actionBtn}
          accessibilityLabel="Thích video"
        >
          <Heart
            size={30}
            color={isLiked ? '#EF4444' : '#FFFFFF'}
            fill={isLiked ? '#EF4444' : 'transparent'}
          />
          <Text style={styles.actionCount}>{post.likeCount || 0}</Text>
        </Pressable>

        {/* Comment Button */}
        <Pressable
          onPress={() => onOpenComments(post.id)}
          style={styles.actionBtn}
          accessibilityLabel="Bình luận video"
        >
          <MessageCircle size={30} color="#FFFFFF" />
          <Text style={styles.actionCount}>{post.commentCount || 0}</Text>
        </Pressable>
      </View>

      {/* Bottom Post Info */}
      <View style={styles.bottomOverlay}>
        <Pressable onPress={() => authorId && router.push(`/profile/${authorId}`)}>
          <Text style={styles.authorTitle}>@{authorName}</Text>
        </Pressable>
        {post.content ? (
          <Text numberOfLines={2} style={styles.contentSnippet}>
            {post.content}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000000',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  placeholderDark: {
    backgroundColor: '#1E293B',
  },
  muteButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  rightActionColumn: {
    position: 'absolute',
    right: 16,
    bottom: 90,
    alignItems: 'center',
    gap: Spacing.lg,
    zIndex: 10,
  },
  avatarButton: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 24,
    marginBottom: Spacing.xs,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  actionCount: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '700',
  },
  bottomOverlay: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 24,
    maxWidth: '80%',
    zIndex: 10,
  },
  authorTitle: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '800',
    marginBottom: 4,
  },
  contentSnippet: {
    color: '#F1F5F9',
    ...Typography.sm,
    lineHeight: 18,
  },
});
