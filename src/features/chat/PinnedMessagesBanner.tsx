import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronDown, ChevronRight, Pin, PinOff, X } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { MessageDto } from '@/types';

export interface PinnedMessagesBannerProps {
  pinnedMessages: MessageDto[];
  onUnpin?: (messageId: string) => void;
  onJumpToMessage?: (messageId: string) => void;
}

export function PinnedMessagesBanner({
  pinnedMessages,
  onUnpin,
  onJumpToMessage,
}: PinnedMessagesBannerProps) {
  const { colors } = useTheme();
  const [showModal, setShowModal] = useState(false);

  if (!pinnedMessages || pinnedMessages.length === 0) {
    return null;
  }

  const latestPinned = pinnedMessages[0];
  const count = pinnedMessages.length;

  return (
    <>
      <Pressable
        onPress={() => setShowModal(true)}
        style={[
          styles.bannerContainer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pin size={16} color={colors.primary} />
        <View style={styles.bannerTextWrapper}>
          <Text style={[styles.bannerTitle, { color: colors.primary }]}>
            Tin nhắn đã ghim {count > 1 ? `(${count})` : ''}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.bannerPreview, { color: colors.textSecondary }]}
          >
            {latestPinned.senderDisplayName ? `${latestPinned.senderDisplayName}: ` : ''}
            {latestPinned.content || '[Tệp đính kèm / Phương tiện]'}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.muted} />
      </Pressable>

      {/* Expanded Pinned Messages Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitle}>
                <Pin size={18} color={colors.primary} />
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Danh sách ghim ({count})
                </Text>
              </View>
              <Pressable
                onPress={() => setShowModal(false)}
                hitSlop={8}
                style={styles.closeBtn}
              >
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView style={styles.pinnedList}>
              {pinnedMessages.map((msg) => (
                <View
                  key={msg.id}
                  style={[
                    styles.pinnedItem,
                    { borderBottomColor: colors.divider },
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      setShowModal(false);
                      onJumpToMessage?.(msg.id);
                    }}
                    style={styles.pinnedItemContent}
                  >
                    <Text
                      style={[styles.senderName, { color: colors.primary }]}
                    >
                      {msg.senderDisplayName || 'Người dùng'}
                    </Text>
                    <Text
                      numberOfLines={3}
                      style={[styles.msgContent, { color: colors.text }]}
                    >
                      {msg.content || '[Tệp đính kèm]'}
                    </Text>
                  </Pressable>

                  {onUnpin ? (
                    <Pressable
                      onPress={() => onUnpin(msg.id)}
                      style={styles.unpinBtn}
                      hitSlop={8}
                      accessibilityLabel="Bỏ ghim"
                    >
                      <PinOff size={18} color={colors.danger} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    gap: Spacing.sm,
  },
  bannerTextWrapper: {
    flex: 1,
  },
  bannerTitle: {
    ...Typography.xs,
    fontWeight: '700',
  },
  bannerPreview: {
    ...Typography.xs,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  modalTitle: {
    ...Typography.lg,
    fontWeight: '700',
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  pinnedList: {
    maxHeight: 380,
  },
  pinnedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  pinnedItemContent: {
    flex: 1,
  },
  senderName: {
    ...Typography.xs,
    fontWeight: '700',
    marginBottom: 2,
  },
  msgContent: {
    ...Typography.sm,
  },
  unpinBtn: {
    padding: Spacing.sm,
  },
});
