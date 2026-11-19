import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useIsFocused } from 'expo-router';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { CommentSheet } from '@/features/feed/CommentSheet';
import { ShortVideoItem } from '@/features/shorts/ShortVideoItem';
import { useShortsFeed } from '@/hooks/useShorts';
import { useTheme } from '@/theme/ThemeContext';
import type { FeedPostDto } from '@/types';

export default function ShortsScreen() {
  const { height } = useWindowDimensions();
  const { colors } = useTheme();
  const isFocused = useIsFocused();

  const {
    videos,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    refetch,
    toggleReaction,
  } = useShortsFeed(10);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);

  const onViewableItemsChanged = useRef(
    (info: { viewableItems: Array<{ index?: number | null }> }) => {
      if (info.viewableItems.length > 0 && info.viewableItems[0].index != null) {
        const nextIndex = info.viewableItems[0].index;
        setActiveIndex(nextIndex);

        // Prefetch next batch when near the end
        if (nextIndex >= videos.length - 2 && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 70,
  }).current;

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleToggleLike = useCallback(
    (postId: string) => {
      void toggleReaction({ postId, type: 'Like' });
    },
    [toggleReaction]
  );

  if (isLoading && videos.length === 0) {
    return <LoadingView message="Đang tải video ngắn..." fullScreen />;
  }

  if (error && videos.length === 0) {
    return (
      <ErrorView
        title="Không thể tải video"
        message={error.message}
        onRetry={refetch}
        fullScreen
      />
    );
  }

  if (videos.length === 0) {
    return (
      <EmptyView
        title="Chưa có video ngắn"
        description="Các video ngắn thú vị từ cộng đồng sẽ xuất hiện tại đây!"
        fullScreen
      />
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={videos}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <ShortVideoItem
            post={item}
            isActive={isFocused && index === activeIndex}
            isMuted={isMuted}
            height={height}
            onToggleMute={handleToggleMute}
            onToggleLike={handleToggleLike}
            onOpenComments={(pId) => setCommentPostId(pId)}
          />
        )}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        snapToAlignment="start"
        decelerationRate="fast"
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: height,
          offset: height * index,
          index,
        })}
      />

      {/* Comments Sheet */}
      <CommentSheet
        postId={commentPostId}
        visible={Boolean(commentPostId)}
        onClose={() => setCommentPostId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
