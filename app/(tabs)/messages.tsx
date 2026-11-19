import React from 'react';
import { View } from 'react-native';
import { EmptyView } from '@/components/common/StateViews';
import { useTheme } from '@/theme/ThemeContext';

export default function MessagesTabPlaceholder() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <EmptyView
        title="Tin nhắn"
        description="Danh sách cuộc trò chuyện sẽ được hoàn thiện ở bước tiếp theo."
      />
    </View>
  );
}
