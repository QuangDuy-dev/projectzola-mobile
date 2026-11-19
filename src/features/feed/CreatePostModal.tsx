import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Image as ImageIcon, Video, X } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { UploadableFile } from '@/types';
import { validateMediaFiles } from '@/utils/chatMediaHelper';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export interface CreatePostModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (content: string, files?: UploadableFile[]) => Promise<void>;
}

export function CreatePostModal({
  visible,
  onClose,
  onSubmit,
}: CreatePostModalProps) {
  const { colors } = useTheme();
  const currentUser = useAuthStore((s) => s.user);

  const [content, setContent] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<UploadableFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePickMedia = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const mapped: UploadableFile[] = result.assets.map((a) => ({
          uri: a.uri,
          name: a.fileName || (a.type === 'video' ? 'video.mp4' : 'image.jpg'),
          type: a.mimeType || (a.type === 'video' ? 'video/mp4' : 'image/jpeg'),
          size: a.fileSize,
        }));

        const validation = validateMediaFiles(mapped);
        if (!validation.valid) {
          Alert.alert('Tệp không hợp lệ', validation.error);
          return;
        }

        setSelectedMedia((prev) => [...prev, ...mapped]);
      }
    } catch (err) {
      console.warn('Failed to pick media:', err);
    }
  };

  const handleSubmit = async () => {
    const cleanContent = content.trim();
    if (!cleanContent && selectedMedia.length === 0) {
      Alert.alert('Thông báo', 'Vui lòng nhập nội dung bài viết hoặc chọn ảnh/video.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(cleanContent, selectedMedia.length > 0 ? selectedMedia : undefined);
      setContent('');
      setSelectedMedia([]);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể đăng bài viết';
      Alert.alert('Lỗi', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const avatarUri = resolveMediaUrl(currentUser?.avatarUrl);

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.container, { backgroundColor: colors.surface }]}
      >
        {/* Header */}
        <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
            <X size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Tạo bài viết</Text>
          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            style={[
              styles.postBtn,
              { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.postBtnText}>Đăng</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Author Header */}
          <View style={styles.authorRow}>
            <UserAvatar uri={avatarUri} name={currentUser?.displayName} size={48} />
            <View style={styles.authorCol}>
              <Text style={[styles.authorName, { color: colors.text }]}>
                {currentUser?.displayName || 'Bạn'}
              </Text>
              <Text style={[styles.privacyBadge, { color: colors.muted }]}>Công khai</Text>
            </View>
          </View>

          {/* Text input */}
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="Bạn đang nghĩ gì thế? Chia sẻ cùng bạn bè..."
            placeholderTextColor={colors.placeholder}
            multiline
            style={[styles.contentInput, { color: colors.text }]}
          />

          {/* Media Previews */}
          {selectedMedia.length > 0 ? (
            <View style={styles.mediaPreviewGrid}>
              {selectedMedia.map((f, idx) => {
                const previewUri = 'uri' in f ? f.uri : '';
                return (
                  <View key={idx} style={styles.previewBox}>
                    <Image source={{ uri: previewUri }} style={styles.previewImage} contentFit="cover" />
                    <Pressable
                      onPress={() => setSelectedMedia((prev) => prev.filter((_, i) => i !== idx))}
                      style={styles.deleteMediaBtn}
                    >
                      <X size={14} color="#FFFFFF" />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : null}
        </ScrollView>

        {/* Bottom Attachment Bar */}
        <View style={[styles.bottomBar, { borderTopColor: colors.border }]}>
          <Pressable onPress={handlePickMedia} style={styles.bottomBarItem}>
            <ImageIcon size={22} color={colors.success} />
            <Text style={[styles.bottomBarItemText, { color: colors.textSecondary }]}>
              Ảnh / Video
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 54,
    paddingBottom: Spacing.sm + 4,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: Spacing.xs,
  },
  headerTitle: {
    ...Typography.lg,
    fontWeight: '700',
  },
  postBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  postBtnText: {
    color: '#FFFFFF',
    ...Typography.sm,
    fontWeight: '700',
  },
  scrollContent: {
    padding: Spacing.md,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  authorCol: {
    flex: 1,
  },
  authorName: {
    ...Typography.md,
    fontWeight: '700',
  },
  privacyBadge: {
    ...Typography.xs,
    marginTop: 2,
  },
  contentInput: {
    ...Typography.md,
    lineHeight: 24,
    minHeight: 140,
    textAlignVertical: 'top',
  },
  mediaPreviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  previewBox: {
    width: 100,
    height: 100,
    borderRadius: Radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  deleteMediaBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
  },
  bottomBarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  bottomBarItemText: {
    ...Typography.sm,
    fontWeight: '600',
  },
});
