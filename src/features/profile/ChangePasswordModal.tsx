import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff, Lock, X } from 'lucide-react-native';
import { authService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ visible, onClose }: ChangePasswordModalProps) {
  const { colors } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChangePassword = async () => {
    setErrorMessage(null);
    if (!currentPassword) {
      setErrorMessage('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      Alert.alert('Thành công', 'Đổi mật khẩu thành công!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi đổi mật khẩu';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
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
              <Lock size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>Đổi mật khẩu</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15` }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Current Password */}
          <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu hiện tại</Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Nhập mật khẩu hiện tại"
              placeholderTextColor={colors.placeholder}
              secureTextEntry={!showPassword}
              style={[styles.input, { color: colors.text }]}
            />
            <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
              {showPassword ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
            </Pressable>
          </View>

          {/* New Password */}
          <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            Mật khẩu mới
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Tối thiểu 6 ký tự"
              placeholderTextColor={colors.placeholder}
              secureTextEntry={!showPassword}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          {/* Confirm Password */}
          <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            Xác nhận mật khẩu mới
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor={colors.placeholder}
              secureTextEntry={!showPassword}
              style={[styles.input, { color: colors.text }]}
            />
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onClose}
              style={[styles.cancelBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Hủy</Text>
            </Pressable>
            <Pressable
              onPress={handleChangePassword}
              disabled={isSubmitting}
              style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 }]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Lưu mật khẩu</Text>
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
    padding: Spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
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
  label: {
    ...Typography.xs,
    fontWeight: '600',
    marginBottom: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
  },
  input: {
    flex: 1,
    ...Typography.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  cancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  saveBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  saveBtnText: {
    color: '#FFFFFF',
    ...Typography.sm,
    fontWeight: '700',
  },
});
