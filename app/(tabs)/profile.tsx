import React from 'react';
import { View } from 'react-native';
import { EmptyView } from '@/components/common/StateViews';
import { useTheme } from '@/theme/ThemeContext';

export default function ProfileTabPlaceholder() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <EmptyView
        title="Cá nhân"
        description="Trang cá nhân và cài đặt tài khoản sẽ được hoàn thiện ở bước tiếp theo."
      />
    </View>
  );
}
