import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BarChart2, Check, Lock } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { ChatPollDto } from '@/types';
import {
  calculatePollPercentages,
  togglePollMultipleChoice,
  togglePollSingleChoice,
} from '@/utils/chatReducers';

export interface PollCardProps {
  poll: ChatPollDto;
  currentUserId?: string;
  onVote: (optionIds: string[]) => void;
  onClose?: (pollId: string) => void;
}

export function PollCard({
  poll,
  currentUserId,
  onVote,
  onClose,
}: PollCardProps) {
  const { colors } = useTheme();

  const percentages = calculatePollPercentages(poll.options);
  const percentMap = new Map(percentages.map((p) => [p.id, p.percent]));

  const totalVotes = poll.options.reduce((sum, o) => sum + (o.voteCount || 0), 0);
  const isCreator = currentUserId && poll.createdById?.toLowerCase() === currentUserId.toLowerCase();

  const handleOptionPress = (optionId: string) => {
    if (poll.isClosed) return;

    const currentVotedIds = poll.options
      .filter(
        (o) =>
          Boolean(
            currentUserId &&
              o.voterIds?.some((uid) => uid.toLowerCase() === currentUserId.toLowerCase())
          ) || Boolean(o.votedByCurrentUser)
      )
      .map((o) => o.id);

    let nextSelectedIds: string[];
    if (poll.allowMultipleChoices) {
      nextSelectedIds = togglePollMultipleChoice(currentVotedIds, optionId);
    } else {
      const singleCurrent = currentVotedIds[0] ?? null;
      nextSelectedIds = togglePollSingleChoice(singleCurrent, optionId);
    }

    onVote(nextSelectedIds);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <BarChart2 size={18} color={colors.primary} />
        <Text style={[styles.pollBadge, { color: colors.primary }]}>
          BÌNH CHỌN
        </Text>
        {poll.isClosed ? (
          <View style={styles.closedBadge}>
            <Lock size={12} color={colors.muted} />
            <Text style={[styles.closedText, { color: colors.muted }]}>
              Đã kết thúc
            </Text>
          </View>
        ) : null}
      </View>

      {/* Question */}
      <Text style={[styles.questionText, { color: colors.text }]}>
        {poll.question}
      </Text>

      {/* Multiple choices info */}
      <Text style={[styles.helperText, { color: colors.muted }]}>
        {poll.allowMultipleChoices
          ? '• Được chọn nhiều phương án'
          : '• Chỉ chọn 1 phương án'}
      </Text>

      {/* Options List */}
      <View style={styles.optionsList}>
        {poll.options.map((opt) => {
          const percent = percentMap.get(opt.id) ?? 0;
          const isVoted =
            Boolean(currentUserId && opt.voterIds?.some((uid) => uid.toLowerCase() === currentUserId.toLowerCase())) ||
            Boolean(opt.votedByCurrentUser);

          return (
            <Pressable
              key={opt.id}
              disabled={poll.isClosed}
              onPress={() => handleOptionPress(opt.id)}
              style={({ pressed }) => [
                styles.optionItem,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: isVoted ? colors.primary : colors.border,
                  opacity: poll.isClosed ? 0.9 : pressed ? 0.7 : 1,
                },
              ]}
            >
              {/* Percentage Fill Bar */}
              <View
                style={[
                  styles.percentFill,
                  {
                    width: `${percent}%`,
                    backgroundColor: isVoted ? colors.primaryLight : `${colors.border}60`,
                  },
                ]}
              />

              <View style={styles.optionContent}>
                <View style={styles.checkboxCircle}>
                  {isVoted ? (
                    <Check size={14} color={colors.primary} strokeWidth={3} />
                  ) : null}
                </View>

                <Text
                  numberOfLines={2}
                  style={[
                    styles.optionText,
                    {
                      color: colors.text,
                      fontWeight: isVoted ? '700' : '400',
                    },
                  ]}
                >
                  {opt.text}
                </Text>

                <Text style={[styles.percentText, { color: colors.textSecondary }]}>
                  {percent}% ({opt.voteCount})
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Footer */}
      <View style={styles.footerRow}>
        <Text style={[styles.totalVotesText, { color: colors.muted }]}>
          {totalVotes} lượt bình chọn
        </Text>

        {!poll.isClosed && isCreator && onClose ? (
          <Pressable
            onPress={() => onClose(poll.id)}
            style={styles.closePollButton}
          >
            <Text style={[styles.closePollText, { color: colors.danger }]}>
              Khóa bình chọn
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    minWidth: 260,
    maxWidth: 320,
    marginVertical: Spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  pollBadge: {
    ...Typography.xs,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  closedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 'auto',
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  closedText: {
    fontSize: 10,
    fontWeight: '600',
  },
  questionText: {
    ...Typography.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  helperText: {
    ...Typography.xs,
    marginBottom: Spacing.md,
  },
  optionsList: {
    gap: Spacing.sm,
  },
  optionItem: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 42,
    justifyContent: 'center',
  },
  percentFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    gap: Spacing.sm,
    zIndex: 1,
  },
  checkboxCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    ...Typography.sm,
  },
  percentText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  totalVotesText: {
    ...Typography.xs,
  },
  closePollButton: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  closePollText: {
    ...Typography.xs,
    fontWeight: '600',
  },
});
