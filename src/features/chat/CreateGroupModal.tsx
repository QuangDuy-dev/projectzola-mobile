import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Search, Users, X } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { chatService, userService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { PublicUserProfileDto } from '@/types';

export interface CreateGroupModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectConversation: (conversationId: string) => void;
}

export function CreateGroupModal({
  visible,
  onClose,
  onSelectConversation,
}: CreateGroupModalProps) {
  const { colors } = useTheme();
  const [groupName, setGroupName] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserProfileDto[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<PublicUserProfileDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSearch = async (text: string) => {
    setQuery(text);
    const clean = text.trim();
    if (!clean) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await userService.searchUsers(clean);
      setSearchResults(results);
    } catch {
      // Ignore search error
    } finally {
      setIsSearching(false);
    }
  };

  const handleToggleSelectUser = (user: PublicUserProfileDto) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      if (exists) {
        return prev.filter((u) => u.id !== user.id);
      }
      return [...prev, user];
    });
  };

  const handleCreateGroup = async () => {
    setErrorMessage(null);
    const cleanName = groupName.trim();
    if (!cleanName) {
      setErrorMessage('Vui lòng đặt tên cho nhóm.');
      return;
    }
    if (selectedUsers.length === 0) {
      setErrorMessage('Vui lòng chọn ít nhất 1 thành viên cho nhóm.');
      return;
    }

    setIsSubmitting(true);
    try {
      const conv = await chatService.createGroup({
        name: cleanName,
        memberIds: selectedUsers.map((u) => u.id),
      });
      // Reset state and close
      setGroupName('');
      setSelectedUsers([]);
      onClose();
      onSelectConversation(conv.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo nhóm mới';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Users size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>Tạo nhóm mới</Text>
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

          {/* Group Name Input */}
          <TextInput
            value={groupName}
            onChangeText={setGroupName}
            placeholder="Đặt tên nhóm..."
            placeholderTextColor={colors.placeholder}
            style={[
              styles.nameInput,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          {/* Selected users chips */}
          {selectedUsers.length > 0 ? (
            <ScrollView horizontal style={styles.chipsScroll}>
              {selectedUsers.map((u) => (
                <Pressable
                  key={u.id}
                  onPress={() => handleToggleSelectUser(u)}
                  style={[styles.chip, { backgroundColor: colors.primaryLight }]}
                >
                  <Text style={[styles.chipText, { color: colors.primary }]}>{u.displayName}</Text>
                  <X size={14} color={colors.primary} />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {/* Member Search Bar */}
          <View
            style={[
              styles.searchBar,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            <Search size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={handleSearch}
              placeholder="Tìm bạn bè thêm vào nhóm..."
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>

          {isSearching ? (
            <ActivityIndicator style={{ marginVertical: Spacing.xl }} color={colors.primary} />
          ) : (
            <ScrollView style={styles.resultsList}>
              {searchResults.map((user) => {
                const isSelected = selectedUsers.some((u) => u.id === user.id);
                return (
                  <Pressable
                    key={user.id}
                    onPress={() => handleToggleSelectUser(user)}
                    style={({ pressed }) => [
                      styles.userItem,
                      {
                        borderBottomColor: colors.divider,
                        backgroundColor: pressed ? colors.pressed : colors.surface,
                      },
                    ]}
                  >
                    <UserAvatar uri={user.avatarUrl} name={user.displayName} size={42} />
                    <View style={styles.userInfo}>
                      <Text style={[styles.userName, { color: colors.text }]}>{user.displayName}</Text>
                      <Text style={[styles.userUsername, { color: colors.muted }]}>@{user.username}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: isSelected ? colors.primary : colors.border,
                          backgroundColor: isSelected ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      {isSelected ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {/* Submit */}
          <View style={styles.footerRow}>
            <Pressable
              onPress={onClose}
              style={[
                styles.cancelButton,
                { borderColor: colors.border, backgroundColor: colors.surfaceSecondary },
              ]}
            >
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Hủy</Text>
            </Pressable>
            <Pressable
              onPress={handleCreateGroup}
              disabled={isSubmitting}
              style={[
                styles.submitButton,
                { backgroundColor: colors.primary, opacity: isSubmitting ? 0.7 : 1 },
              ]}
            >
              <Text style={styles.submitText}>Tạo nhóm</Text>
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
    marginBottom: Spacing.sm,
  },
  errorText: {
    ...Typography.xs,
  },
  nameInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    ...Typography.sm,
    marginBottom: Spacing.sm,
  },
  chipsScroll: {
    maxHeight: 38,
    marginBottom: Spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
    marginRight: Spacing.xs,
  },
  chipText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 40,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...Typography.sm,
    height: '100%',
  },
  resultsList: {
    maxHeight: 240,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...Typography.sm,
    fontWeight: '600',
  },
  userUsername: {
    ...Typography.xs,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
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
