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
import { Search, UserPlus, X } from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { chatService, userService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { PublicUserProfileDto } from '@/types';

export interface NewChatModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectConversation: (conversationId: string) => void;
}

export function NewChatModal({
  visible,
  onClose,
  onSelectConversation,
}: NewChatModalProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicUserProfileDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSearch = async (text: string) => {
    setQuery(text);
    const clean = text.trim();
    if (!clean) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setErrorMessage(null);
    try {
      const results = await userService.searchUsers(clean);
      setSearchResults(results);
    } catch {
      // Ignore search error
    } finally {
      setIsSearching(false);
    }
  };

  const handleStartChat = async (user: PublicUserProfileDto) => {
    try {
      const conv = await chatService.getOrCreateConversation(user.id || user.username);
      onClose();
      onSelectConversation(conv.id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tạo cuộc trò chuyện';
      setErrorMessage(msg);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <UserPlus size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>Trò chuyện mới</Text>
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

          {/* Search bar */}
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
              placeholder="Nhập tên đăng nhập hoặc tên người dùng..."
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>

          {isSearching ? (
            <ActivityIndicator style={{ marginVertical: Spacing.xl }} color={colors.primary} />
          ) : (
            <ScrollView style={styles.resultsList}>
              {searchResults.map((user) => (
                <Pressable
                  key={user.id}
                  onPress={() => handleStartChat(user)}
                  style={({ pressed }) => [
                    styles.userItem,
                    {
                      borderBottomColor: colors.divider,
                      backgroundColor: pressed ? colors.pressed : colors.surface,
                    },
                  ]}
                >
                  <UserAvatar uri={user.avatarUrl} name={user.displayName} size={44} />
                  <View style={styles.userInfo}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {user.displayName}
                    </Text>
                    <Text style={[styles.userUsername, { color: colors.muted }]}>
                      @{user.username}
                    </Text>
                  </View>
                </Pressable>
              ))}
              {query.trim().length > 0 && searchResults.length === 0 && !isSearching ? (
                <Text style={[styles.emptySearchText, { color: colors.muted }]}>
                  Không tìm thấy người dùng phù hợp.
                </Text>
              ) : null}
            </ScrollView>
          )}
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
    maxHeight: '80%',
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    height: 44,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    ...Typography.sm,
    height: '100%',
  },
  resultsList: {
    maxHeight: 320,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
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
    marginTop: 2,
  },
  emptySearchText: {
    ...Typography.sm,
    textAlign: 'center',
    marginVertical: Spacing.xl,
  },
});
