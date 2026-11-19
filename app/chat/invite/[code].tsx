import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle, Clock, Users } from 'lucide-react-native';
import { EmptyView, ErrorView, LoadingView } from '@/components/common/StateViews';
import { UserAvatar } from '@/components/common/UserAvatar';
import { chatService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { GroupInvitePreviewDto } from '@/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';

export default function JoinByInviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const [preview, setPreview] = useState<GroupInvitePreviewDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  useEffect(() => {
    if (!code) return;
    setIsLoading(true);
    setErrorMessage(null);
    chatService
      .getInvitePreview(code)
      .then((data) => {
        setPreview(data);
        if (data.hasPendingRequest) {
          setIsPendingApproval(true);
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Không thể tải lời mời';
        setErrorMessage(msg);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [code]);

  const handleJoin = async () => {
    if (!code || isJoining) return;
    setIsJoining(true);
    try {
      const res = await chatService.joinByInvite(code);
      if (res.eventType === 'JoinRequestCreated' || preview?.requireJoinApproval) {
        setIsPendingApproval(true);
      } else if (preview?.conversationId) {
        router.replace(`/chat/${preview.conversationId}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tham gia nhóm';
      setErrorMessage(msg);
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return <LoadingView message="Đang kiểm tra lời mời..." fullScreen />;
  }

  if (errorMessage || !preview) {
    return (
      <ErrorView
        title="Liên kết không hợp lệ"
        message={errorMessage || 'Không tìm thấy nhóm tương ứng với mã mời này.'}
        retryLabel="Quay lại"
        onRetry={() => router.replace('/(tabs)/messages')}
        fullScreen
      />
    );
  }

  const avatarUri = resolveMediaUrl(preview.avatarUrl);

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
        <Text style={styles.headerTitle}>Lời mời vào nhóm</Text>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <UserAvatar
            uri={avatarUri}
            name={preview.name}
            size={90}
            isGroup
            showOnlineDot={false}
          />

          <Text style={[styles.groupName, { color: colors.text }]}>
            {preview.name}
          </Text>

          <View style={styles.memberCountRow}>
            <Users size={16} color={colors.muted} />
            <Text style={[styles.memberCountText, { color: colors.muted }]}>
              {preview.memberCount} thành viên
            </Text>
          </View>

          {isPendingApproval ? (
            <View style={[styles.statusBox, { backgroundColor: `${colors.warning}15` }]}>
              <Clock size={20} color={colors.warning} />
              <Text style={[styles.statusText, { color: colors.warning }]}>
                Yêu cầu tham gia của bạn đang chờ Trưởng/Phó nhóm xét duyệt.
              </Text>
            </View>
          ) : preview.isAlreadyMember ? (
            <View style={[styles.statusBox, { backgroundColor: `${colors.success}15` }]}>
              <CheckCircle size={20} color={colors.success} />
              <Text style={[styles.statusText, { color: colors.success }]}>
                Bạn đã là thành viên của nhóm này.
              </Text>
            </View>
          ) : preview.requireJoinApproval ? (
            <Text style={[styles.approvalNotice, { color: colors.muted }]}>
              • Nhóm này yêu cầu trưởng nhóm phê duyệt trước khi tham gia.
            </Text>
          ) : null}

          {/* Action button */}
          {preview.isAlreadyMember ? (
            <Pressable
              onPress={() => router.replace(`/chat/${preview.conversationId}`)}
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.actionBtnText}>Vào trò chuyện</Text>
            </Pressable>
          ) : !isPendingApproval ? (
            <Pressable
              onPress={handleJoin}
              disabled={isJoining}
              style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: isJoining ? 0.7 : 1 }]}
            >
              {isJoining ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>
                  {preview.requireJoinApproval ? 'Gửi yêu cầu tham gia' : 'Tham gia nhóm'}
                </Text>
              )}
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.replace('/(tabs)/messages')}
              style={[styles.actionBtn, { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border }]}
            >
              <Text style={[styles.actionBtnText, { color: colors.textSecondary }]}>
                Quay lại danh sách tin nhắn
              </Text>
            </Pressable>
          )}
        </View>
      </View>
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
  content: {
    flex: 1,
    padding: Spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  groupName: {
    ...Typography.xl,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  memberCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.lg,
  },
  memberCountText: {
    ...Typography.sm,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.xl,
    width: '100%',
  },
  statusText: {
    flex: 1,
    ...Typography.sm,
    fontWeight: '600',
  },
  approvalNotice: {
    ...Typography.xs,
    marginBottom: Spacing.lg,
    textAlign: 'center',
  },
  actionBtn: {
    width: '100%',
    height: 48,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0068FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  actionBtnText: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '700',
  },
});
