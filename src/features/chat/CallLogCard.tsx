import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Phone, PhoneCall, PhoneMissed, Video } from 'lucide-react-native';
import { isMissedOrRejectedCall, parseCallLogPayload } from '@/hooks/useCallSignaling';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { CallType, MessageDto } from '@/types';

export interface CallLogCardProps {
  message: MessageDto;
  currentUserId?: string;
  onCallBack?: (partnerId: string, partnerName: string, type: CallType) => void;
}

export function CallLogCard({
  message,
  currentUserId,
  onCallBack,
}: CallLogCardProps) {
  const { colors } = useTheme();
  const payload = parseCallLogPayload(message.content);

  if (!payload) {
    return <Text style={{ color: colors.text }}>{message.content}</Text>;
  }

  const isMissed = isMissedOrRejectedCall(payload.status, payload.text);
  const isVideo = payload.callType === 'Video' || (payload.callType as unknown as number) === 1;
  const isOutgoing = currentUserId && message.senderId.toLowerCase() === currentUserId.toLowerCase();

  const otherUserId = isOutgoing ? payload.calleeId : payload.callerId;
  const otherUserName = message.senderDisplayName || 'Bạn bè';

  let title = '';
  if (isMissed) {
    title = isVideo ? 'Cuộc gọi video nhỡ' : 'Cuộc gọi thoại nhỡ';
  } else {
    title = isVideo ? 'Cuộc gọi video' : 'Cuộc gọi thoại';
  }

  const durationStr = payload.durationFormatted || (payload.durationSeconds ? `${payload.durationSeconds}s` : '');

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: isMissed ? `${colors.danger}15` : `${colors.success}15`,
          },
        ]}
      >
        {isMissed ? (
          <PhoneMissed size={20} color={colors.danger} />
        ) : isVideo ? (
          <Video size={20} color={colors.success} />
        ) : (
          <Phone size={20} color={colors.success} />
        )}
      </View>

      <View style={styles.infoWrapper}>
        <Text
          style={[
            styles.titleText,
            { color: isMissed ? colors.danger : colors.text },
          ]}
        >
          {title}
        </Text>
        <Text style={[styles.descText, { color: colors.muted }]}>
          {isMissed
            ? isOutgoing
              ? 'Người nhận không bắt máy'
              : 'Cuộc gọi đến bị nhỡ'
            : durationStr
              ? `Thời lượng: ${durationStr}`
              : 'Đã kết thúc'}
        </Text>
      </View>

      {onCallBack && otherUserId ? (
        <Pressable
          onPress={() => onCallBack(otherUserId, otherUserName, isVideo ? 'Video' : 'Voice')}
          style={[styles.callBackButton, { backgroundColor: colors.primaryLight }]}
          accessibilityLabel="Gọi lại"
        >
          <PhoneCall size={16} color={colors.primary} />
          <Text style={[styles.callBackText, { color: colors.primary }]}>
            Gọi lại
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minWidth: 240,
    maxWidth: 290,
    gap: Spacing.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoWrapper: {
    flex: 1,
  },
  titleText: {
    ...Typography.sm,
    fontWeight: '700',
  },
  descText: {
    ...Typography.xs,
    marginTop: 2,
  },
  callBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  callBackText: {
    ...Typography.xs,
    fontWeight: '700',
  },
});
