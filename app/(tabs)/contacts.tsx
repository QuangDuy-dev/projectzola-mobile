import React from 'react';
import { View } from 'react-native';
import { EmptyView } from '@/components/common/StateViews';
import { useTheme } from '@/theme/ThemeContext';

export default function ContactsTabPlaceholder() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <EmptyView
        title="Danh bạ"
        description="Danh sách bạn bè và lời mời kết bạn sẽ được hoàn thiện ở bước tiếp theo."
      />
    </View>
  );
}
