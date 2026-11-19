import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AtSign, Users } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { MentionSuggestion } from '@/utils/mentionHelper';

export interface MentionSuggestionsProps {
  suggestions: MentionSuggestion[];
  onSelect: (suggestion: MentionSuggestion) => void;
}

export function MentionSuggestions({
  suggestions,
  onSelect,
}: MentionSuggestionsProps) {
  const { colors } = useTheme();

  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="always"
        style={styles.scrollList}
      >
        {suggestions.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onSelect(item)}
            style={({ pressed }) => [
              styles.itemRow,
              {
                backgroundColor: pressed ? colors.pressed : colors.surface,
                borderBottomColor: colors.divider,
              },
            ]}
          >
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: item.isAll
                    ? `${colors.primary}20`
                    : colors.primaryLight,
                },
              ]}
            >
              {item.isAll ? (
                <Users size={16} color={colors.primary} />
              ) : (
                <AtSign size={16} color={colors.primary} />
              )}
            </View>

            <View style={styles.textWrapper}>
              <Text
                style={[
                  styles.nameText,
                  {
                    color: item.isAll ? colors.primary : colors.text,
                    fontWeight: item.isAll ? '700' : '500',
                  },
                ]}
              >
                {item.displayName}
              </Text>
              {!item.isAll ? (
                <Text style={[styles.usernameText, { color: colors.muted }]}>
                  @{item.username}
                </Text>
              ) : (
                <Text style={[styles.usernameText, { color: colors.primary }]}>
                  Nhắc đến tất cả thành viên trong nhóm
                </Text>
              )}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: 200,
    borderTopWidth: 1,
    borderWidth: 1,
    borderTopLeftRadius: Radius.md,
    borderTopRightRadius: Radius.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  scrollList: {
    maxHeight: 200,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    flex: 1,
  },
  nameText: {
    ...Typography.sm,
  },
  usernameText: {
    ...Typography.xs,
  },
});
