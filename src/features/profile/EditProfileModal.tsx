import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { userService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function EditProfileModal({ visible, onClose, onSuccess }: EditProfileModalProps) {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSave = async () => {
    setErrorMessage(null);
    const cleanName = displayName.trim();
    if (!cleanName) {
      setErrorMessage('Tên hiển thị không được để trống.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await userService.updateProfile({
        displayName: cleanName,
        bio: bio.trim(),
      });
      updateUser({ displayName: updated.displayName, bio: updated.bio || undefined });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ';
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
            <Text style={[styles.title, { color: colors.text }]}>Chỉnh sửa hồ sơ</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>

          {errorMessage ? (
            <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15` }]}>
              <Text style={[styles.errorText, { color: colors.danger }]}>{errorMessage}</Text>
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.textSecondary }]}>Tên hiển thị</Text>
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Tên hiển thị..."
            placeholderTextColor={colors.placeholder}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, color: colors.text },
            ]}
          />

          <Text style={[styles.label, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
            Tiểu sử (Bio)
          </Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="Viết vài dòng giới thiệu bản thân..."
            placeholderTextColor={colors.placeholder}
            multiline
            style={[
              styles.bioInput,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, color: colors.text },
            ]}
          />

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onClose}
              style={[styles.cancelBtn, { borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Hủy</Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              disabled={isSubmitting}
              style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 }]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Lưu thay đổi</Text>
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
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    ...Typography.sm,
  },
  bioInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    height: 80,
    ...Typography.sm,
    textAlignVertical: 'top',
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
