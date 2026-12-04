import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bot, Clock, MessageSquareText, Users, X } from 'lucide-react-native';
import { autoReplyService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { AutoReplyAudience, AutoReplySettings } from '@/types';

export interface AutoReplySettingsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: (settings: AutoReplySettings) => void;
}

const DEFAULT_SETTINGS: AutoReplySettings = {
  enableFirstMessageReply: false,
  firstMessageContent: '',
  enableOfflineReply: false,
  offlineMessageContent: '',
  offlineCooldownMinutes: 30,
  audience: 'All',
};

const AUDIENCE_OPTIONS: { value: AutoReplyAudience; label: string }[] = [
  { value: 'All', label: 'Tất cả' },
  { value: 'FriendsOnly', label: 'Chỉ bạn bè' },
  { value: 'StrangersOnly', label: 'Chỉ người lạ' },
];

export function AutoReplySettingsModal({
  visible,
  onClose,
  onSaved,
}: AutoReplySettingsModalProps) {
  const { colors } = useTheme();

  const [settings, setSettings] = useState<AutoReplySettings>(DEFAULT_SETTINGS);
  const [cooldownInput, setCooldownInput] = useState('30');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    autoReplyService
      .getSettings()
      .then((data) => {
        if (cancelled || !data) return;
        const cooldown =
          typeof data.offlineCooldownMinutes === 'number' && data.offlineCooldownMinutes > 0
            ? data.offlineCooldownMinutes
            : 30;
        setSettings({
          enableFirstMessageReply: Boolean(data.enableFirstMessageReply),
          firstMessageContent: data.firstMessageContent ?? '',
          enableOfflineReply: Boolean(data.enableOfflineReply),
          offlineMessageContent: data.offlineMessageContent ?? '',
          offlineCooldownMinutes: cooldown,
          audience: data.audience ?? 'All',
        });
        setCooldownInput(String(cooldown));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Không thể tải cài đặt tin nhắn tự động.';
        setErrorMessage(msg);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [visible]);

  const handleSave = async () => {
    setErrorMessage(null);

    const trimmedFirst = (settings.firstMessageContent ?? '').trim();
    const trimmedOffline = (settings.offlineMessageContent ?? '').trim();
    const parsedCooldown = Number.parseInt(cooldownInput.trim(), 10);

    if (settings.enableFirstMessageReply && !trimmedFirst) {
      setErrorMessage('Vui lòng nhập nội dung trả lời khi có người nhắn lần đầu.');
      return;
    }

    if (settings.enableOfflineReply && !trimmedOffline) {
      setErrorMessage('Vui lòng nhập nội dung trả lời khi bạn đang Offline.');
      return;
    }

    if (Number.isNaN(parsedCooldown) || parsedCooldown < 1) {
      setErrorMessage('Thời gian chờ Offline phải là số phút lớn hơn hoặc bằng 1.');
      return;
    }

    const payload: AutoReplySettings = {
      enableFirstMessageReply: settings.enableFirstMessageReply,
      firstMessageContent: trimmedFirst,
      enableOfflineReply: settings.enableOfflineReply,
      offlineMessageContent: trimmedOffline,
      offlineCooldownMinutes: parsedCooldown,
      audience: settings.audience,
    };

    setIsSaving(true);
    try {
      const updated = await autoReplyService.updateSettings(payload);
      onSaved?.(updated ?? payload);
      Alert.alert('Thành công', 'Đã lưu cài đặt tin nhắn tự động.');
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Không thể lưu cài đặt tin nhắn tự động.';
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Bot size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>Tin nhắn tự động</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Đóng">
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15` }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
            </View>
          ) : null}

          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.muted }]}>
                Đang tải cài đặt...
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {/* Section 1: First Message Auto-Reply */}
              <View
                style={[
                  styles.sectionBox,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <MessageSquareText size={16} color={colors.primary} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      Khi có người nhắn lần đầu
                    </Text>
                  </View>
                  <Switch
                    value={settings.enableFirstMessageReply}
                    onValueChange={(val) =>
                      setSettings((prev) => ({ ...prev, enableFirstMessageReply: val }))
                    }
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>

                <TextInput
                  value={settings.firstMessageContent ?? ''}
                  onChangeText={(text) =>
                    setSettings((prev) => ({ ...prev, firstMessageContent: text }))
                  }
                  placeholder="Nhập nội dung chào mừng khi có người nhắn lần đầu..."
                  placeholderTextColor={colors.placeholder}
                  multiline
                  style={[
                    styles.messageInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      opacity: settings.enableFirstMessageReply ? 1 : 0.65,
                    },
                  ]}
                />
              </View>

              {/* Section 2: Offline Auto-Reply */}
              <View
                style={[
                  styles.sectionBox,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Clock size={16} color={colors.warning} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                      Khi tôi đang Offline
                    </Text>
                  </View>
                  <Switch
                    value={settings.enableOfflineReply}
                    onValueChange={(val) =>
                      setSettings((prev) => ({ ...prev, enableOfflineReply: val }))
                    }
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>

                <TextInput
                  value={settings.offlineMessageContent ?? ''}
                  onChangeText={(text) =>
                    setSettings((prev) => ({ ...prev, offlineMessageContent: text }))
                  }
                  placeholder="Nhập nội dung phản hồi tự động khi bạn đang Offline..."
                  placeholderTextColor={colors.placeholder}
                  multiline
                  style={[
                    styles.messageInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.text,
                      opacity: settings.enableOfflineReply ? 1 : 0.65,
                    },
                  ]}
                />

                <View style={styles.cooldownRow}>
                  <Text style={[styles.cooldownLabel, { color: colors.textSecondary }]}>
                    Thời gian chờ gửi lại (phút)
                  </Text>
                  <TextInput
                    value={cooldownInput}
                    onChangeText={(val) => setCooldownInput(val.replace(/[^0-9]/g, ''))}
                    keyboardType="numeric"
                    placeholder="30"
                    placeholderTextColor={colors.placeholder}
                    style={[
                      styles.cooldownInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Audience Selector */}
              <View
                style={[
                  styles.sectionBox,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.sectionTitleRow}>
                  <Users size={16} color={colors.primary} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Đối tượng áp dụng
                  </Text>
                </View>

                <View style={styles.audienceRow}>
                  {AUDIENCE_OPTIONS.map((opt) => {
                    const selected = settings.audience === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() =>
                          setSettings((prev) => ({ ...prev, audience: opt.value }))
                        }
                        style={[
                          styles.audienceChip,
                          {
                            backgroundColor: selected ? colors.primary : colors.surface,
                            borderColor: selected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.audienceChipText,
                            { color: selected ? '#FFFFFF' : colors.textSecondary },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>
          )}

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onClose}
              style={[
                styles.cancelBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceSecondary,
                },
              ]}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Đóng</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={isLoading || isSaving}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isLoading || isSaving ? 0.7 : 1,
                },
              ]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Lưu cài đặt</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: {
    ...Typography.lg,
    fontWeight: '700',
  },
  errorBanner: {
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.xs,
  },
  loadingBox: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  loadingText: {
    ...Typography.sm,
  },
  scrollArea: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  sectionBox: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  sectionTitle: {
    ...Typography.sm,
    fontWeight: '700',
  },
  messageInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    minHeight: 72,
    textAlignVertical: 'top',
    ...Typography.sm,
  },
  cooldownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: 2,
  },
  cooldownLabel: {
    ...Typography.xs,
    fontWeight: '600',
    flex: 1,
  },
  cooldownInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 38,
    width: 80,
    textAlign: 'center',
    ...Typography.sm,
    fontWeight: '600',
  },
  audienceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  audienceChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  audienceChipText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    ...Typography.sm,
  },
});
