import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Search } from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { MediaLightboxModal } from '@/features/chat/MediaLightboxModal';
import { CommentSheet } from '@/features/feed/CommentSheet';
import { CreatePostModal } from '@/features/feed/CreatePostModal';
import { PostCard } from '@/features/feed/PostCard';
import { useSocialFeed } from '@/hooks/useFeed';
import { postService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { FeedPostDto } from '@/types';

export default function FeedScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const {
    posts,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    refetch,
    createPost,
    toggleReaction,
  } = useSocialFeed(20);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);

  const handleDeletePost = async (postId: string) => {
    try {
      await postService.delete(postId);
      void refetch();
    } catch (err) {
      console.warn('Failed to delete post:', err);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Text style={styles.headerTitle}>Bảng tin</Text>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => router.push('/search')}
            style={styles.headerActionBtn}
            accessibilityLabel="Tìm kiếm"
          >
            <Search size={22} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={() => setShowCreateModal(true)}
            style={styles.headerActionBtn}
            accessibilityLabel="Tạo bài viết"
          >
            <Plus size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Main Content */}
      {isLoading && posts.length === 0 ? (
        <LoadingView message="Đang tải bảng tin..." fullScreen />
      ) : error ? (
        <ErrorView
          title="Không thể tải bảng tin"
          message={error.message}
          onRetry={refetch}
          fullScreen
        />
      ) : posts.length === 0 ? (
        <EmptyView
          title="Chưa có bài viết nào"
          description="Hãy là người đầu tiên chia sẻ khoảnh khắc thú vị cùng bạn bè!"
          actionLabel="Tạo bài viết ngay"
          onAction={() => setShowCreateModal(true)}
          fullScreen
        />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PostCard
              post={item}
              currentUserId={currentUserId}
              onToggleReaction={(pId, type) => void toggleReaction({ postId: pId, type })}
              onOpenComments={(pId) => setActiveCommentPostId(pId)}
              onImagePress={(uri) => setLightboxUri(uri)}
              onDeletePost={handleDeletePost}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={colors.primary}
            />
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={{ marginVertical: Spacing.md }}
              />
            ) : undefined
          }
        />
      )}

      {/* Create Post Modal */}
      <CreatePostModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (content, files) => {
          await createPost({ content, files });
        }}
      />

      {/* Comments Sheet */}
      <CommentSheet
        postId={activeCommentPostId}
        visible={Boolean(activeCommentPostId)}
        onClose={() => setActiveCommentPostId(null)}
      />

      {/* Media Lightbox */}
      <MediaLightboxModal
        visible={Boolean(lightboxUri)}
        uri={lightboxUri}
        onClose={() => setLightboxUri(null)}
      />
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
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: Spacing.sm + 2,
    paddingHorizontal: Spacing.lg,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerActionBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: Spacing.md,
  },
});
