import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface LoadingViewProps {
  message?: string;
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LoadingView({
  message = 'Đang tải...',
  fullScreen = true,
  style,
}: LoadingViewProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.centerContainer,
        fullScreen && styles.fullScreen,
        { backgroundColor: fullScreen ? colors.bg : 'transparent' },
        style,
      ]}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? (
        <Text style={[styles.loadingText, { color: colors.muted }]}>{message}</Text>
      ) : null}
    </View>
  );
}

export interface EmptyViewProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function EmptyView({
  title = 'Chưa có dữ liệu',
  description,
  icon,
  actionLabel,
  onAction,
  fullScreen = true,
  style,
}: EmptyViewProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.centerContainer,
        fullScreen && styles.fullScreen,
        { backgroundColor: fullScreen ? colors.bg : 'transparent' },
        style,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.primaryLight },
        ]}
      >
        {icon ?? <Inbox size={32} color={colors.primary} strokeWidth={1.8} />}
      </View>

      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

      {description ? (
        <Text style={[styles.description, { color: colors.muted }]}>
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: pressed ? colors.primaryDark : colors.primary },
          ]}
        >
          <Text style={styles.primaryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export interface ErrorViewProps {
  title?: string;
  message?: string;
  retryLabel?: string;
  onRetry?: () => void;
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ErrorView({
  title = 'Đã xảy ra lỗi',
  message = 'Không thể tải dữ liệu. Vui lòng kiểm tra kết nối và thử lại.',
  retryLabel = 'Thử lại',
  onRetry,
  fullScreen = true,
  style,
}: ErrorViewProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.centerContainer,
        fullScreen && styles.fullScreen,
        { backgroundColor: fullScreen ? colors.bg : 'transparent' },
        style,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: `${colors.danger}1A` },
        ]}
      >
        <AlertCircle size={32} color={colors.danger} strokeWidth={1.8} />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

      {message ? (
        <Text style={[styles.description, { color: colors.muted }]}>
          {message}
        </Text>
      ) : null}

      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: pressed ? colors.primaryDark : colors.primary },
          ]}
        >
          <RefreshCw size={16} color="#FFFFFF" strokeWidth={2} />
          <Text style={styles.primaryButtonText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxxl,
  },
  loadingText: {
    marginTop: Spacing.md,
    ...Typography.sm,
    fontWeight: '500',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.lg,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  description: {
    ...Typography.sm,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: Spacing.lg,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.full,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '600',
  },
});
