import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Camera,
  Check,
  CheckCircle,
  Copy,
  Edit2,
  LogOut,
  MoreVertical,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react-native';
import { EmptyView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { useConversationDetails } from '@/hooks/useChat';
import { chatService, userService } from '@/services/api/services';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { ConversationMemberDto, GroupJoinRequestDto, PublicUserProfileDto } from '@/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function GroupSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const currentUserId = useAuthStore((s) => s.user?.id);

  const { conversation, isLoading, refetch } = useConversationDetails(id);

  const [editNameModal, setEditNameModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [joinRequests, setJoinRequests] = useState<GroupJoinRequestDto[]>([]);
  const [showJoinRequestsModal, setShowJoinRequestsModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<ConversationMemberDto | null>(null);
  const [nicknameInput, setNicknameInput] = useState('');
  const [showNicknameModal, setShowNicknameModal] = useState(false);

  // Add members modal state
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  const [searchUsersList, setSearchUsersList] = useState<PublicUserProfileDto[]>([]);
  const [selectedAddUserIds, setSelectedAddUserIds] = useState<string[]>([]);

  const isOwner =
    conversation?.currentUserRole === 'Owner' ||
    (currentUserId && conversation?.createdById?.toLowerCase() === currentUserId.toLowerCase());
  const isAdmin = isOwner || conversation?.currentUserRole === 'Admin';
  const isMuted = Boolean(
    conversation?.mutedUntil && new Date(conversation.mutedUntil) > new Date()
  );

  useEffect(() => {
    if (conversation?.name) {
      setNewGroupName(conversation.name);
    }
    if (id && isAdmin) {
      chatService
        .getJoinRequests(id)
        .then(setJoinRequests)
        .catch(() => undefined);
    }
  }, [id, conversation?.name, isAdmin]);

  const handleUpdateName = async () => {
    if (!id || !newGroupName.trim()) return;
    try {
      await chatService.updateGroupSettings(id, { name: newGroupName.trim() });
      setEditNameModal(false);
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật tên';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleToggleOnlyAdmins = async (val: boolean) => {
    if (!id) return;
    try {
      await chatService.updateGroupSettings(id, { onlyAdminsCanSend: val });
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật quyền gửi tin';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleToggleRequireApproval = async (val: boolean) => {
    if (!id) return;
    try {
      await chatService.updateGroupSettings(id, { requireJoinApproval: val });
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật duyệt thành viên';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleResetInviteCode = async () => {
    if (!id) return;
    try {
      await chatService.resetInviteLink(id);
      void refetch();
      Alert.alert('Thành công', 'Đã đặt lại mã mời nhóm mới.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi đặt lại mã mời';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleReviewJoinRequest = async (requestId: string, approve: boolean) => {
    if (!id) return;
    try {
      await chatService.reviewJoinRequest(id, requestId, {
        status: approve ? 'Approved' : 'Rejected',
      });
      setJoinRequests((prev) => prev.filter((r) => r.id !== requestId));
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi xử lý yêu cầu';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleToggleMute = async () => {
    if (!id) return;
    try {
      const nextMutedUntil = isMuted
        ? null
        : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      await chatService.muteConversation(id, { mutedUntil: nextMutedUntil });
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tắt/bật thông báo';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleLeaveGroup = () => {
    if (!id) return;
    Alert.alert('Rời nhóm', 'Bạn có chắc chắn muốn rời khỏi nhóm này không?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Rời nhóm',
        style: 'destructive',
        onPress: async () => {
          try {
            await chatService.leaveGroup(id);
            router.replace('/(tabs)/messages');
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Lỗi rời nhóm';
            Alert.alert('Lỗi', msg);
          }
        },
      },
    ]);
  };

  const handleDisbandGroup = () => {
    if (!id) return;
    Alert.alert('Giải tán nhóm', 'Hành động này sẽ xóa toàn bộ nhóm và không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Giải tán',
        style: 'destructive',
        onPress: async () => {
          try {
            await chatService.disbandGroup(id);
            router.replace('/(tabs)/messages');
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Lỗi giải tán nhóm';
            Alert.alert('Lỗi', msg);
          }
        },
      },
    ]);
  };

  const handleUpdateRole = async (member: ConversationMemberDto, newRole: 'Admin' | 'Member') => {
    if (!id) return;
    try {
      await chatService.updateMemberRole(id, member.userId, { role: newRole });
      setSelectedMember(null);
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật vai trò';
      Alert.alert('Lỗi', msg);
    }
  };

  const handleRemoveMember = (member: ConversationMemberDto) => {
    if (!id) return;
    Alert.alert('Xóa thành viên', `Xóa ${member.nickname || member.displayName} khỏi nhóm?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await chatService.removeMember(id, member.userId);
            setSelectedMember(null);
            void refetch();
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Lỗi xóa thành viên';
            Alert.alert('Lỗi', msg);
          }
        },
      },
    ]);
  };

  const handleTransferOwnership = (member: ConversationMemberDto) => {
    if (!id) return;
    Alert.alert('Chuyển quyền trưởng nhóm', `Chuyển quyền trưởng nhóm cho ${member.displayName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xác nhận',
        onPress: async () => {
          try {
            await chatService.transferOwnership(id, { newOwnerUserId: member.userId });
            setSelectedMember(null);
            void refetch();
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Lỗi chuyển quyền trưởng nhóm';
            Alert.alert('Lỗi', msg);
          }
        },
      },
    ]);
  };

  const handleSaveNickname = async () => {
    if (!id || !selectedMember) return;
    try {
      await chatService.updateNickname(id, selectedMember.userId, {
        nickname: nicknameInput.trim(),
      });
      setShowNicknameModal(false);
      setSelectedMember(null);
      void refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi đặt biệt danh';
      Alert.alert('Lỗi', msg);
    }
  };

  if (isLoading || !conversation) {
    return <LoadingView message="Đang tải thông tin nhóm..." fullScreen />;
  }

  const avatarUri = resolveMediaUrl(conversation.avatarUrl);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Header */}
      <View
        style={[
          styles.headerBar,
          { backgroundColor: isDark ? colors.surface : colors.header },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Thông tin nhóm</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Group Profile Card */}
        <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
          <View style={styles.avatarRow}>
            <UserAvatar
              uri={avatarUri}
              name={conversation.name}
              size={76}
              isGroup
              showOnlineDot={false}
            />
            {isAdmin ? (
              <Pressable
                onPress={() => {
                  Alert.alert('Đổi ảnh nhóm', 'Tính năng chọn ảnh nhóm từ thư viện.');
                }}
                style={[styles.cameraBadge, { backgroundColor: colors.primary }]}
              >
                <Camera size={14} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.groupNameRow}>
            <Text style={[styles.groupNameText, { color: colors.text }]}>
              {conversation.name}
            </Text>
            {isAdmin ? (
              <Pressable onPress={() => setEditNameModal(true)} hitSlop={8}>
                <Edit2 size={16} color={colors.primary} />
              </Pressable>
            ) : null}
          </View>

          <Text style={[styles.membersCountText, { color: colors.muted }]}>
            {conversation.members?.length ?? 0} thành viên
          </Text>

          {/* Invite Code Snippet */}
          {conversation.inviteCode ? (
            <View
              style={[
                styles.inviteCodeBox,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.inviteCodeLabel, { color: colors.muted }]}>
                Mã mời: <Text style={{ color: colors.primary, fontWeight: '700' }}>{conversation.inviteCode}</Text>
              </Text>
              {isAdmin ? (
                <Pressable onPress={handleResetInviteCode} hitSlop={8} style={styles.resetCodeBtn}>
                  <RefreshCw size={14} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Admin Permissions & Join Requests */}
        {isAdmin ? (
          <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              QUẢN TRỊ NHÓM
            </Text>

            <View style={styles.settingItemRow}>
              <View style={styles.settingLabelWrapper}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Chỉ Trưởng/Phó nhóm được nhắn tin
                </Text>
                <Text style={[styles.settingDesc, { color: colors.muted }]}>
                  Thành viên thông thường sẽ bị khóa ô nhập tin nhắn
                </Text>
              </View>
              <Switch
                value={Boolean(conversation.onlyAdminsCanSend)}
                onValueChange={handleToggleOnlyAdmins}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.settingItemRow}>
              <View style={styles.settingLabelWrapper}>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  Phê duyệt thành viên mới
                </Text>
                <Text style={[styles.settingDesc, { color: colors.muted }]}>
                  Yêu cầu tham gia phải được Trưởng/Phó nhóm duyệt
                </Text>
              </View>
              <Switch
                value={Boolean(conversation.requireJoinApproval)}
                onValueChange={handleToggleRequireApproval}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            {/* Join Requests Item */}
            {conversation.requireJoinApproval ? (
              <Pressable
                onPress={() => setShowJoinRequestsModal(true)}
                style={styles.settingItemRow}
              >
                <View style={styles.settingLabelWrapper}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>
                    Yêu cầu chờ phê duyệt ({joinRequests.length})
                  </Text>
                  <Text style={[styles.settingDesc, { color: colors.muted }]}>
                    Xem và xét duyệt người muốn tham gia nhóm
                  </Text>
                </View>
                <Shield size={18} color={colors.primary} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Notification Mute Toggle */}
        <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
          <Pressable onPress={handleToggleMute} style={styles.settingItemRow}>
            <View style={styles.settingLabelWrapper}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>
                {isMuted ? 'Bật thông báo nhóm' : 'Tắt thông báo nhóm'}
              </Text>
              <Text style={[styles.settingDesc, { color: colors.muted }]}>
                {isMuted ? 'Đang tắt chuông thông báo' : 'Nhận thông báo bình thường'}
              </Text>
            </View>
            {isMuted ? (
              <BellOff size={20} color={colors.danger} />
            ) : (
              <Bell size={20} color={colors.muted} />
            )}
          </Pressable>
        </View>

        {/* Member Management List */}
        <View style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
          <View style={styles.memberHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              THÀNH VIÊN ({conversation.members?.length ?? 0})
            </Text>
            {isAdmin ? (
              <Pressable
                onPress={() => setShowAddMembersModal(true)}
                style={[styles.addMemberBtn, { backgroundColor: colors.primaryLight }]}
              >
                <Plus size={14} color={colors.primary} />
                <Text style={[styles.addMemberText, { color: colors.primary }]}>Thêm</Text>
              </Pressable>
            ) : null}
          </View>

          {conversation.members?.map((m) => {
            const isMe = currentUserId && m.userId.toLowerCase() === currentUserId.toLowerCase();
            return (
              <View key={m.userId} style={styles.memberItemRow}>
                <UserAvatar uri={m.avatarUrl} name={m.displayName} size={42} />
                <View style={styles.memberTextCol}>
                  <View style={styles.memberNameAndBadge}>
                    <Text style={[styles.memberDisplayName, { color: colors.text }]}>
                      {m.nickname ? `${m.nickname} (${m.displayName})` : m.displayName}
                    </Text>
                    {isMe ? <Text style={[styles.meBadge, { color: colors.primary }]}> (Bạn)</Text> : null}
                  </View>
                  <Text style={[styles.memberRole, { color: colors.muted }]}>
                    {m.role === 'Owner' ? 'Trưởng nhóm' : m.role === 'Admin' ? 'Phó nhóm' : 'Thành viên'}
                  </Text>
                </View>

                {/* Member action button */}
                {isAdmin && !isMe ? (
                  <Pressable
                    onPress={() => setSelectedMember(m)}
                    style={styles.moreMemberBtn}
                    hitSlop={8}
                  >
                    <MoreVertical size={18} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Leave or Disband Group Buttons */}
        <View style={styles.dangerZone}>
          <Pressable
            onPress={handleLeaveGroup}
            style={[styles.dangerButton, { backgroundColor: colors.surface }]}
          >
            <LogOut size={18} color={colors.danger} />
            <Text style={[styles.dangerButtonText, { color: colors.danger }]}>
              Rời khỏi nhóm
            </Text>
          </Pressable>

          {isOwner ? (
            <Pressable
              onPress={handleDisbandGroup}
              style={[styles.dangerButton, { backgroundColor: `${colors.danger}15`, marginTop: Spacing.sm }]}
            >
              <Trash2 size={18} color={colors.danger} />
              <Text style={[styles.dangerButtonText, { color: colors.danger }]}>
                Giải tán nhóm này
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      {/* Edit Group Name Modal */}
      <Modal visible={editNameModal} transparent animationType="fade" onRequestClose={() => setEditNameModal(false)}>
        <View style={styles.dialogOverlay}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.dialogTitle, { color: colors.text }]}>Đổi tên nhóm</Text>
            <TextInput
              value={newGroupName}
              onChangeText={setNewGroupName}
              style={[
                styles.dialogInput,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, color: colors.text },
              ]}
            />
            <View style={styles.dialogActions}>
              <Pressable onPress={() => setEditNameModal(false)} style={styles.dialogCancelBtn}>
                <Text style={{ color: colors.textSecondary }}>Hủy</Text>
              </Pressable>
              <Pressable onPress={handleUpdateName} style={[styles.dialogSaveBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Lưu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Member Management Action Sheet */}
      <Modal visible={Boolean(selectedMember)} transparent animationType="fade" onRequestClose={() => setSelectedMember(null)}>
        <Pressable style={styles.dialogOverlay} onPress={() => setSelectedMember(null)}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.dialogTitle, { color: colors.text, marginBottom: Spacing.md }]}>
              Tùy chọn: {selectedMember?.displayName}
            </Text>

            {/* Set Nickname */}
            <Pressable
              onPress={() => {
                setNicknameInput(selectedMember?.nickname || '');
                setShowNicknameModal(true);
              }}
              style={styles.sheetActionItem}
            >
              <Edit2 size={18} color={colors.primary} />
              <Text style={[styles.sheetActionText, { color: colors.text }]}>Đặt biệt danh</Text>
            </Pressable>

            {/* Promote or Demote Admin */}
            {isOwner && selectedMember?.role !== 'Owner' ? (
              selectedMember?.role === 'Admin' ? (
                <Pressable onPress={() => handleUpdateRole(selectedMember!, 'Member')} style={styles.sheetActionItem}>
                  <Shield size={18} color={colors.warning} />
                  <Text style={[styles.sheetActionText, { color: colors.text }]}>Thu hồi quyền Phó nhóm</Text>
                </Pressable>
              ) : (
                <Pressable onPress={() => handleUpdateRole(selectedMember!, 'Admin')} style={styles.sheetActionItem}>
                  <Shield size={18} color={colors.primary} />
                  <Text style={[styles.sheetActionText, { color: colors.text }]}>Bổ nhiệm làm Phó nhóm</Text>
                </Pressable>
              )
            ) : null}

            {/* Transfer Ownership */}
            {isOwner && selectedMember?.role !== 'Owner' ? (
              <Pressable onPress={() => handleTransferOwnership(selectedMember!)} style={styles.sheetActionItem}>
                <UserCheck size={18} color={colors.primary} />
                <Text style={[styles.sheetActionText, { color: colors.text }]}>Chuyển quyền Trưởng nhóm</Text>
              </Pressable>
            ) : null}

            {/* Remove from Group */}
            {selectedMember?.role !== 'Owner' ? (
              <Pressable onPress={() => handleRemoveMember(selectedMember!)} style={styles.sheetActionItem}>
                <UserMinus size={18} color={colors.danger} />
                <Text style={[styles.sheetActionText, { color: colors.danger }]}>Xóa khỏi nhóm</Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Modal>

      {/* Set Nickname Modal */}
      <Modal visible={showNicknameModal} transparent animationType="fade" onRequestClose={() => setShowNicknameModal(false)}>
        <View style={styles.dialogOverlay}>
          <View style={[styles.dialogCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.dialogTitle, { color: colors.text }]}>Đặt biệt danh</Text>
            <TextInput
              value={nicknameInput}
              onChangeText={setNicknameInput}
              placeholder="Nhập biệt danh mới..."
              placeholderTextColor={colors.placeholder}
              style={[
                styles.dialogInput,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, color: colors.text },
              ]}
            />
            <View style={styles.dialogActions}>
              <Pressable onPress={() => setShowNicknameModal(false)} style={styles.dialogCancelBtn}>
                <Text style={{ color: colors.textSecondary }}>Hủy</Text>
              </Pressable>
              <Pressable onPress={handleSaveNickname} style={[styles.dialogSaveBtn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Lưu</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
    paddingTop: 50,
    paddingBottom: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  headerTitle: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '700',
  },
  scrollContent: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },
  sectionCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarRow: {
    alignSelf: 'center',
    position: 'relative',
    marginVertical: Spacing.sm,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  groupNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  groupNameText: {
    ...Typography.lg,
    fontWeight: '700',
  },
  membersCountText: {
    ...Typography.xs,
    textAlign: 'center',
    marginTop: 2,
  },
  inviteCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    marginTop: Spacing.md,
  },
  inviteCodeLabel: {
    ...Typography.xs,
  },
  resetCodeBtn: {
    padding: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  settingItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  settingLabelWrapper: {
    flex: 1,
    marginRight: Spacing.md,
  },
  settingLabel: {
    ...Typography.sm,
    fontWeight: '600',
  },
  settingDesc: {
    ...Typography.xs,
    marginTop: 2,
  },
  memberHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  addMemberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  addMemberText: {
    ...Typography.xs,
    fontWeight: '700',
  },
  memberItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F3F5',
    gap: Spacing.sm,
  },
  memberTextCol: {
    flex: 1,
  },
  memberNameAndBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberDisplayName: {
    ...Typography.sm,
    fontWeight: '600',
  },
  meBadge: {
    ...Typography.xs,
    fontWeight: '600',
  },
  memberRole: {
    ...Typography.xs,
    marginTop: 2,
  },
  moreMemberBtn: {
    padding: Spacing.xs,
  },
  dangerZone: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xxl,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
  },
  dangerButtonText: {
    ...Typography.sm,
    fontWeight: '700',
  },
  dialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
  },
  dialogTitle: {
    ...Typography.md,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  dialogInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    ...Typography.sm,
    marginBottom: Spacing.md,
  },
  dialogActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
  dialogCancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  dialogSaveBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
  },
  sheetActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  sheetActionText: {
    ...Typography.sm,
    fontWeight: '500',
  },
});
