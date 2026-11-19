import React from 'react';
import { View } from 'react-native';
import { EmptyView } from '@/components/common/StateViews';
import { useTheme } from '@/theme/ThemeContext';

export default function FeedTabPlaceholder() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <EmptyView
        title="Bảng tin"
        description="Nhật ký và bài viết mới từ bạn bè sẽ được hoàn thiện ở bước tiếp theo."
      />
    </View>
  );
}
