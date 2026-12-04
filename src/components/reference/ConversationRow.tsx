import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { BellOff, Pin } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface ConversationRowProps {
  id: string;
  title: string;
  avatarUri?: string | null;
  lastMessagePreview?: string | null;
  timestamp?: string | null;
  unreadCount?: number;
  isOnline?: boolean;
  showOnlineDot?: boolean;
  isStranger?: boolean;
  isGroup?: boolean;
  isMuted?: boolean;
  isPinned?: boolean;
  isTyping?: boolean;
  showDivider?: boolean;
  onPress?: (id: string) => void;
  onLongPress?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reference Component: Zalo Mobile App chat list row.
 * Used as the visual & code-style reference for [OFFLOAD_TO_DEV2] screens.
 */
export function ConversationRow({
  id,
  title,
  avatarUri,
  lastMessagePreview,
  timestamp,
  unreadCount = 0,
  isOnline = false,
  showOnlineDot,
  isStranger = false,
  isGroup = false,
  isMuted = false,
  isPinned = false,
  isTyping = false,
  showDivider = true,
  onPress,
  onLongPress,
  style,
}: ConversationRowProps) {
  const { colors } = useTheme();
  const hasUnread = unreadCount > 0;
  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <Pressable
      onPress={() => onPress?.(id)}
      onLongPress={() => onLongPress?.(id)}
      android_ripple={{ color: colors.pressed }}
      accessibilityRole="button"
      accessibilityLabel={`Cuộc trò chuyện ${title}${hasUnread ? `, ${unreadCount} tin chưa đọc` : ''}`}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.pressed : colors.surface },
        style,
      ]}
    >
      <View style={styles.avatarWrapper}>
        <UserAvatar
          uri={avatarUri}
          name={title}
          size={52}
          isOnline={showOnlineDot === false ? false : isOnline}
          showOnlineDot={showOnlineDot ?? !isGroup}
          isGroup={isGroup}
          dotBorderColor={colors.surface}
        />
      </View>

      <View style={styles.contentWrapper}>
        <View style={styles.topLine}>
          <View style={styles.titleRow}>
            {isPinned ? (
              <Pin
                size={13}
                color={colors.primary}
                style={styles.pinIcon}
              />
            ) : null}
            <Text
              numberOfLines={1}
              style={[
                styles.title,
                { color: colors.text },
                hasUnread && styles.titleUnread,
              ]}
            >
              {title}
            </Text>
            {isStranger && !isGroup ? (
              <View style={[styles.strangerBadge, { backgroundColor: `${colors.warning}20` }]}>
                <Text style={[styles.strangerBadgeText, { color: colors.warning }]}>
                  Người lạ
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.metaRow}>
            {isMuted ? (
              <BellOff
                size={13}
                color={colors.muted}
                style={styles.muteIcon}
                accessibilityLabel="Đã tắt thông báo"
              />
            ) : null}
            {timestamp ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.timestamp,
                  { color: hasUnread ? colors.primary : colors.muted },
                  hasUnread && styles.timestampUnread,
                ]}
              >
                {timestamp}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.bottomLine}>
          <Text
            numberOfLines={1}
            style={[
              styles.preview,
              {
                color: isTyping
                  ? colors.primary
                  : hasUnread
                    ? colors.textSecondary
                    : colors.muted,
              },
              hasUnread && !isTyping && styles.previewUnread,
            ]}
          >
            {isTyping
              ? 'Đang soạn tin...'
              : lastMessagePreview?.trim() || 'Chưa có tin nhắn'}
          </Text>

          {hasUnread ? (
            <View
              style={[
                styles.unreadBadge,
                {
                  backgroundColor: isMuted ? colors.muted : colors.unreadBadge,
                },
              ]}
            >
              <Text style={[styles.unreadText, { color: colors.unreadText }]}>
                {badgeText}
              </Text>
            </View>
          ) : null}
        </View>

        {showDivider ? (
          <View
            style={[styles.divider, { backgroundColor: colors.divider }]}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.lg,
    minHeight: 74,
  },
  avatarWrapper: {
    marginRight: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  contentWrapper: {
    flex: 1,
    paddingRight: Spacing.lg,
    paddingVertical: Spacing.md,
    justifyContent: 'center',
    position: 'relative',
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  pinIcon: {
    marginRight: 4,
  },
  title: {
    ...Typography.md,
    fontWeight: '500',
    flexShrink: 1,
  },
  titleUnread: {
    fontWeight: '700',
  },
  strangerBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.xs,
  },
  strangerBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  muteIcon: {
    marginRight: 5,
  },
  timestamp: {
    ...Typography.xs,
    fontWeight: '400',
  },
  timestampUnread: {
    fontWeight: '600',
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  preview: {
    ...Typography.sm,
    flex: 1,
    marginRight: Spacing.sm,
  },
  previewUnread: {
    fontWeight: '600',
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  divider: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
