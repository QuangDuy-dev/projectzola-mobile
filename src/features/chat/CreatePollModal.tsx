import React, { useState } from 'react';
import {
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
import { Plus, Trash2, X } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { CreatePollRequest } from '@/types';

export interface CreatePollModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePollRequest) => Promise<void>;
}

export function CreatePollModal({
  visible,
  onClose,
  onSubmit,
}: CreatePollModalProps) {
  const { colors } = useTheme();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultipleChoices, setAllowMultipleChoices] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddOption = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleOptionChange = (text: string, index: number) => {
    setOptions((prev) => {
      const next = [...prev];
      next[index] = text;
      return next;
    });
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    const cleanQuestion = question.trim();
    if (!cleanQuestion) {
      setErrorMessage('Vui lòng nhập câu hỏi bình chọn.');
      return;
    }

    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      setErrorMessage('Vui lòng nhập ít nhất 2 phương án bình chọn.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        question: cleanQuestion,
        options: cleanOptions,
        allowMultipleChoices,
        isAnonymous,
      });
      // Reset state and close
      setQuestion('');
      setOptions(['', '']);
      setAllowMultipleChoices(false);
      setIsAnonymous(false);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo bình chọn';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>
              Tạo bình chọn mới
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={22} color={colors.muted} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollArea}>
            {errorMessage ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: `${colors.danger}15` },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            {/* Question */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              Đặt câu hỏi bình chọn
            </Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Nhập nội dung câu hỏi..."
              placeholderTextColor={colors.placeholder}
              style={[
                styles.questionInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              multiline
            />

            {/* Options */}
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.textSecondary, marginTop: Spacing.md },
              ]}
            >
              Các phương án bình chọn
            </Text>
            {options.map((opt, idx) => (
              <View key={idx} style={styles.optionInputRow}>
                <TextInput
                  value={opt}
                  onChangeText={(text) => handleOptionChange(text, idx)}
                  placeholder={`Phương án ${idx + 1}`}
                  placeholderTextColor={colors.placeholder}
                  style={[
                    styles.optionInput,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                {options.length > 2 ? (
                  <Pressable
                    onPress={() => handleRemoveOption(idx)}
                    style={styles.deleteOptionButton}
                  >
                    <Trash2 size={18} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>
            ))}

            {options.length < 10 ? (
              <Pressable
                onPress={handleAddOption}
                style={[
                  styles.addOptionButton,
                  { borderColor: colors.primary, backgroundColor: colors.primaryLight },
                ]}
              >
                <Plus size={16} color={colors.primary} />
                <Text style={[styles.addOptionText, { color: colors.primary }]}>
                  Thêm phương án
                </Text>
              </Pressable>
            ) : null}

            {/* Toggles */}
            <View style={styles.toggleRow}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Cho phép chọn nhiều phương án
              </Text>
              <Switch
                value={allowMultipleChoices}
                onValueChange={setAllowMultipleChoices}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Bình chọn ẩn danh
              </Text>
              <Switch
                value={isAnonymous}
                onValueChange={setIsAnonymous}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </ScrollView>

          {/* Action buttons */}
          <View style={styles.bottomActionsRow}>
            <Pressable
              onPress={onClose}
              style={[
                styles.cancelButton,
                { borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                Hủy
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={[
                styles.submitButton,
                { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 },
              ]}
            >
              <Text style={styles.submitText}>Tạo bình chọn</Text>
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
    justifyContent: 'flex-end',
  },
  card: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.xl,
    maxHeight: '85%',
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
  scrollArea: {
    maxHeight: 420,
  },
  errorBanner: {
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.xs,
    fontWeight: '500',
  },
  sectionLabel: {
    ...Typography.xs,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  questionInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Typography.sm,
    minHeight: 64,
    textAlignVertical: 'top',
  },
  optionInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  optionInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    ...Typography.sm,
  },
  deleteOptionButton: {
    padding: Spacing.xs,
  },
  addOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  addOptionText: {
    ...Typography.sm,
    fontWeight: '600',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  toggleLabel: {
    ...Typography.sm,
    fontWeight: '500',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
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
  submitButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  submitText: {
    color: '#FFFFFF',
    ...Typography.sm,
    fontWeight: '700',
  },
});
