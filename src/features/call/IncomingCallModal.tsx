import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { Phone, PhoneCall, PhoneOff, Video } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import type { CallPartnerInfo } from '@/hooks/useCallSignaling';
import type { CallType } from '@/types';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface IncomingCallModalProps {
  visible: boolean;
  partnerInfo: CallPartnerInfo;
  callType: CallType;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingCallModal({
  visible,
  partnerInfo,
  callType,
  onAccept,
  onReject,
}: IncomingCallModalProps) {
  const isVideo = callType === 'Video';

  useEffect(() => {
    if (visible) {
      try {
        Vibration.vibrate([500, 1000], true);
      } catch {
        // Fallback for environments without vibration
      }
    } else {
      try {
        Vibration.cancel();
      } catch {
        // Fallback
      }
    }
    return () => {
      try {
        Vibration.cancel();
      } catch {
        // Fallback
      }
    };
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onReject}>
      <View style={styles.overlay}>
        <View style={styles.contentContainer}>
          <View style={styles.topSection}>
            <View style={styles.badgeRow}>
              {isVideo ? (
                <Video size={16} color="#FFFFFF" />
              ) : (
                <Phone size={16} color="#FFFFFF" />
              )}
              <Text style={styles.badgeText}>
                {isVideo ? 'Cuộc gọi video đến' : 'Cuộc gọi thoại đến'}
              </Text>
            </View>

            <View style={styles.avatarContainer}>
              <UserAvatar
                uri={partnerInfo.avatarUrl}
                name={partnerInfo.displayName}
                size={110}
                showOnlineDot={false}
              />
            </View>

            <Text style={styles.callerName} numberOfLines={1}>
              {partnerInfo.displayName || 'Người dùng Zola'}
            </Text>
            <Text style={styles.ringingStatus}>Đang đổ chuông...</Text>
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Reject Button */}
            <View style={styles.buttonWrapper}>
              <Pressable
                onPress={onReject}
                style={({ pressed }) => [
                  styles.circleButton,
                  styles.rejectButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Từ chối cuộc gọi"
              >
                <PhoneOff size={28} color="#FFFFFF" />
              </Pressable>
              <Text style={styles.buttonLabel}>Từ chối</Text>
            </View>

            {/* Accept Button */}
            <View style={styles.buttonWrapper}>
              <Pressable
                onPress={onAccept}
                style={({ pressed }) => [
                  styles.circleButton,
                  styles.acceptButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityLabel="Trả lời cuộc gọi"
              >
                <PhoneCall size={28} color="#FFFFFF" />
              </Pressable>
              <Text style={styles.buttonLabel}>Trả lời</Text>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#0F172AEE',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  contentContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xxxl,
    flex: 1,
  },
  topSection: {
    alignItems: 'center',
    marginTop: Spacing.xxxl,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
    marginBottom: Spacing.xxl,
  },
  badgeText: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '600',
  },
  avatarContainer: {
    marginBottom: Spacing.lg,
    shadowColor: '#0068FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 10,
  },
  callerName: {
    color: '#FFFFFF',
    ...Typography.xxl,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  ringingStatus: {
    color: '#94A3B8',
    ...Typography.sm,
    fontWeight: '500',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: Spacing.xxl,
    marginBottom: Spacing.xl,
  },
  buttonWrapper: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  circleButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  rejectButton: {
    backgroundColor: '#EF4444',
  },
  acceptButton: {
    backgroundColor: '#22C55E',
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  buttonLabel: {
    color: '#FFFFFF',
    ...Typography.sm,
    fontWeight: '600',
  },
});
