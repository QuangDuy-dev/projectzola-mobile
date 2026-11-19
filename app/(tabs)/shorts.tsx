import React from 'react';
import { View } from 'react-native';
import { EmptyView } from '@/components/common/StateViews';
import { useTheme } from '@/theme/ThemeContext';

export default function ShortsTabPlaceholder() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <EmptyView
        title="Shorts"
        description="Video ngắn toàn màn hình sẽ được hoàn thiện ở bước tiếp theo."
      />
    </View>
  );
}
