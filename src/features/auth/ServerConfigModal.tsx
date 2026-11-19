import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Globe, RefreshCcw, Server, X } from 'lucide-react-native';
import {
  APP_CONFIG,
  getApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
  useLocalApiPreset,
} from '@/config/env';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface ServerConfigModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ServerConfigModal({ visible, onClose }: ServerConfigModalProps) {
  const { colors } = useTheme();
  const currentUrl = getApiBaseUrl();
  const [customUrl, setCustomUrl] = useState(currentUrl);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleApplyPreset = async (type: 'default' | 'local' | 'custom') => {
    try {
      if (type === 'default') {
        const url = await resetApiBaseUrl();
        setCustomUrl(url);
        setStatusMessage('Đã chuyển về URL mặc định');
      } else if (type === 'local') {
        const url = await useLocalApiPreset();
        setCustomUrl(url);
        setStatusMessage('Đã chuyển về Emulator Local (10.0.2.2:5114)');
      } else if (type === 'custom') {
        if (!customUrl.trim()) {
          setStatusMessage('Vui lòng nhập URL hợp lệ');
          return;
        }
        const url = await setApiBaseUrl(customUrl);
        setCustomUrl(url);
        setStatusMessage('Đã lưu cấu hình máy chủ mới');
      }
      setTimeout(() => {
        setStatusMessage(null);
        onClose();
      }, 700);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cài đặt máy chủ';
      setStatusMessage(msg);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerTitleRow}>
              <Server size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>
                Cài đặt Máy chủ API
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={styles.closeButton}
            >
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Chọn hoặc nhập địa chỉ máy chủ API backend của bạn.
          </Text>

          {statusMessage ? (
            <View
              style={[
                styles.statusBanner,
                { backgroundColor: `${colors.primary}15` },
              ]}
            >
              <Text style={[styles.statusText, { color: colors.primary }]}>
                {statusMessage}
              </Text>
            </View>
          ) : null}

          <View style={styles.presetList}>
            <Pressable
              onPress={() => handleApplyPreset('default')}
              style={({ pressed }) => [
                styles.presetItem,
                {
                  backgroundColor:
                    currentUrl === APP_CONFIG.defaultApiBaseUrl
                      ? colors.primaryLight
                      : colors.surfaceSecondary,
                  borderColor:
                    currentUrl === APP_CONFIG.defaultApiBaseUrl
                      ? colors.primary
                      : colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Globe
                size={18}
                color={
                  currentUrl === APP_CONFIG.defaultApiBaseUrl
                    ? colors.primary
                    : colors.muted
                }
              />
              <View style={styles.presetTextWrapper}>
                <Text
                  style={[
                    styles.presetName,
                    {
                      color:
                        currentUrl === APP_CONFIG.defaultApiBaseUrl
                          ? colors.primary
                          : colors.text,
                    },
                  ]}
                >
                  Mặc định (Ngrok Cloud)
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.presetUrl, { color: colors.muted }]}
                >
                  {APP_CONFIG.defaultApiBaseUrl}
                </Text>
              </View>
              {currentUrl === APP_CONFIG.defaultApiBaseUrl ? (
                <Check size={18} color={colors.primary} />
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => handleApplyPreset('local')}
              style={({ pressed }) => [
                styles.presetItem,
                {
                  backgroundColor:
                    currentUrl === APP_CONFIG.localApiBaseUrl
                      ? colors.primaryLight
                      : colors.surfaceSecondary,
                  borderColor:
                    currentUrl === APP_CONFIG.localApiBaseUrl
                      ? colors.primary
                      : colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <RefreshCcw
                size={18}
                color={
                  currentUrl === APP_CONFIG.localApiBaseUrl
                    ? colors.primary
                    : colors.muted
                }
              />
              <View style={styles.presetTextWrapper}>
                <Text
                  style={[
                    styles.presetName,
                    {
                      color:
                        currentUrl === APP_CONFIG.localApiBaseUrl
                          ? colors.primary
                          : colors.text,
                    },
                  ]}
                >
                  Android Emulator Local
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.presetUrl, { color: colors.muted }]}
                >
                  {APP_CONFIG.localApiBaseUrl}
                </Text>
              </View>
              {currentUrl === APP_CONFIG.localApiBaseUrl ? (
                <Check size={18} color={colors.primary} />
              ) : null}
            </Pressable>
          </View>

          <Text style={[styles.customLabel, { color: colors.textSecondary }]}>
            Hoặc nhập URL tùy chỉnh:
          </Text>
          <TextInput
            value={customUrl}
            onChangeText={setCustomUrl}
            placeholder="http://192.168.1.x:5114"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelButton,
                {
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.pressed : colors.surface,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                Đóng
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleApplyPreset('custom')}
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: pressed
                    ? colors.primaryDark
                    : colors.primary,
                },
              ]}
            >
              <Text style={styles.saveText}>Lưu & Áp dụng</Text>
            </Pressable>
          </View>
        </View>
      </View>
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
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    ...Typography.lg,
    fontWeight: '700',
  },
  closeButton: {
    padding: Spacing.xs,
  },
  subtitle: {
    ...Typography.xs,
    marginBottom: Spacing.md,
  },
  statusBanner: {
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  statusText: {
    ...Typography.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
  presetList: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  presetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  presetTextWrapper: {
    flex: 1,
  },
  presetName: {
    ...Typography.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  presetUrl: {
    ...Typography.xs,
  },
  customLabel: {
    ...Typography.xs,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    ...Typography.sm,
    marginBottom: Spacing.lg,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  cancelButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  cancelText: {
    ...Typography.sm,
    fontWeight: '600',
  },
  saveButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  saveText: {
    color: '#FFFFFF',
    ...Typography.sm,
    fontWeight: '700',
  },
});
