import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  Bot,
  Camera,
  ChevronRight,
  Edit,
  KeyRound,
  LogOut,
  Moon,
  Server,
  Shield,
  Smartphone,
  Sun,
  UserCheck,
} from 'lucide-react-native';
import { UserAvatar } from '@/components/common/UserAvatar';
import { ServerConfigModal } from '@/features/auth/ServerConfigModal';
import { AutoReplySettingsModal } from '@/features/profile/AutoReplySettingsModal';
import { ChangePasswordModal } from '@/features/profile/ChangePasswordModal';
import { EditProfileModal } from '@/features/profile/EditProfileModal';
import { useAuth } from '@/hooks/useAuth';
import { friendsService, userService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { UploadableFile } from '@/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const updateUser = useAuthStore((s) => s.updateUser);

  const [friendCount, setFriendCount] = useState(0);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showAutoReplyModal, setShowAutoReplyModal] = useState(false);

  useEffect(() => {
    if (user?.id) {
      friendsService
        .getFriends({ userId: user.id, page: 1, pageSize: 1 })
        .then((res) => setFriendCount(res.totalCount || 0))
        .catch(() => undefined);
      userService
        .getFollowers(user.id)
        .then((res) => setFollowerCount(res.totalCount || 0))
        .catch(() => undefined);
      userService
        .getFollowing(user.id)
        .then((res) => setFollowingCount(res.totalCount || 0))
        .catch(() => undefined);
    }
  }, [user?.id]);

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const file: UploadableFile = {
          uri: asset.uri,
          name: asset.fileName || 'avatar.jpg',
          type: asset.mimeType || 'image/jpeg',
        };

        const updatedUser = await userService.updateAvatar(file);
        updateUser({ avatarUrl: updatedUser.avatarUrl || undefined });
        Alert.alert('Thành công', 'Đổi ảnh đại diện thành công!');
      }
    } catch (err) {
      console.warn('Failed to update avatar:', err);
      Alert.alert('Lỗi', 'Không thể cập nhật ảnh đại diện.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  const avatarUri = resolveMediaUrl(user?.avatarUrl);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header Banner */}
      <View
        style={[
          styles.headerBanner,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Text style={styles.headerTitle}>Trang cá nhân</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* User Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
          <View style={styles.avatarRow}>
            <UserAvatar uri={avatarUri} name={user?.displayName} size={80} showOnlineDot={false} />
            <Pressable
              onPress={handlePickAvatar}
              style={[styles.cameraBadge, { backgroundColor: colors.primary }]}
              accessibilityLabel="Đổi ảnh đại diện"
            >
              <Camera size={16} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={[styles.displayNameText, { color: colors.text }]}>
            {user?.displayName || 'Người dùng Zola'}
          </Text>
          <Text style={[styles.usernameText, { color: colors.muted }]}>
            @{user?.username}
          </Text>

          {user?.bio ? (
            <Text style={[styles.bioText, { color: colors.textSecondary }]}>
              {user.bio}
            </Text>
          ) : null}

          {/* Friends, Followers & Following Stats */}
          <View style={styles.statsRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/contacts')}
              style={styles.statBox}
            >
              <Text style={[styles.statNum, { color: colors.text }]}>{friendCount}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Bạn bè</Text>
            </Pressable>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statNum, { color: colors.text }]}>{followerCount}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Người theo dõi</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.divider }]} />
            <View style={styles.statBox}>
              <Text style={[styles.statNum, { color: colors.text }]}>{followingCount}</Text>
              <Text style={[styles.statLabel, { color: colors.muted }]}>Đang theo dõi</Text>
            </View>
          </View>

          {/* Edit Profile Button */}
          <Pressable
            onPress={() => setShowEditProfileModal(true)}
            style={[styles.editProfileBtn, { backgroundColor: colors.primaryLight }]}
          >
            <Edit size={16} color={colors.primary} />
            <Text style={[styles.editProfileText, { color: colors.primary }]}>
              Chỉnh sửa hồ sơ
            </Text>
          </Pressable>
        </View>

        {/* Settings Group */}
        <View style={[styles.settingsCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.settingsGroupTitle, { color: colors.textSecondary }]}>
            CÀI ĐẶT ỨNG DỤNG
          </Text>

          {/* Theme Dark / Light */}
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              {isDark ? <Moon size={20} color={colors.primary} /> : <Sun size={20} color={colors.warning} />}
              <Text style={[styles.settingLabel, { color: colors.text }]}>Giao diện tối (Dark mode)</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          {/* Server API Config */}
          <Pressable onPress={() => setShowServerModal(true)} style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Server size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Cài đặt Server API</Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          {/* Change Password */}
          <Pressable onPress={() => setShowChangePasswordModal(true)} style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <KeyRound size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Đổi mật khẩu</Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          {/* Auto Reply Settings */}
          <Pressable onPress={() => setShowAutoReplyModal(true)} style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Bot size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Tin nhắn tự động</Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>

          {/* Active Sessions */}
          <Pressable onPress={() => router.push('/sessions')} style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Smartphone size={20} color={colors.primary} />
              <Text style={[styles.settingLabel, { color: colors.text }]}>Quản lý phiên đăng nhập</Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={handleLogout}
          style={[styles.logoutBtn, { backgroundColor: colors.surface }]}
        >
          <LogOut size={20} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>Đăng xuất tài khoản</Text>
        </Pressable>
      </ScrollView>

      {/* Edit Profile Modal */}
      <EditProfileModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        visible={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />

      {/* Server Config Modal */}
      <ServerConfigModal
        visible={showServerModal}
        onClose={() => setShowServerModal(false)}
      />

      {/* Auto Reply Settings Modal */}
      <AutoReplySettingsModal
        visible={showAutoReplyModal}
        onClose={() => setShowAutoReplyModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBanner: {
    paddingTop: 50,
    paddingBottom: 28,
    paddingHorizontal: Spacing.lg,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  profileCard: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarRow: {
    position: 'relative',
    marginBottom: Spacing.sm,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  displayNameText: {
    ...Typography.lg,
    fontWeight: '700',
  },
  usernameText: {
    ...Typography.xs,
    marginTop: 2,
  },
  bioText: {
    ...Typography.sm,
    textAlign: 'center',
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.lg,
    width: '100%',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    ...Typography.md,
    fontWeight: '700',
  },
  statLabel: {
    ...Typography.xs,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  editProfileText: {
    ...Typography.sm,
    fontWeight: '700',
  },
  settingsCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  settingsGroupTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F3F5',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  settingLabel: {
    ...Typography.sm,
    fontWeight: '500',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.xxl,
  },
  logoutText: {
    ...Typography.sm,
    fontWeight: '700',
  },
});
