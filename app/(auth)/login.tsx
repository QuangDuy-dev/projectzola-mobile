import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, Server, User } from 'lucide-react-native';
import { ServerConfigModal } from '@/features/auth/ServerConfigModal';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { login, isLoggingIn } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showServerModal, setShowServerModal] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorMessage('Vui lòng nhập tên đăng nhập hoặc email.');
      return;
    }
    if (!password) {
      setErrorMessage('Vui lòng nhập mật khẩu.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    try {
      await login({ username: cleanUser, identifier: cleanUser, password });
      // useAuth automatically navigates to /(tabs)/messages on success
    } catch (err: unknown) {
      const errObj = err as Error & { errors?: string[] };
      const displayErr =
        errObj.errors?.[0] ||
        errObj.message ||
        'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.';
      setErrorMessage(displayErr);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Header Banner */}
        <View
          style={[
            styles.headerBanner,
            { backgroundColor: isDark ? colors.surface : colors.header },
          ]}
        >
          <View style={styles.headerTopRow}>
            <Text style={styles.brandTitle}>Zola</Text>
            <Pressable
              onPress={() => setShowServerModal(true)}
              style={styles.serverButton}
              accessibilityLabel="Cài đặt máy chủ API"
            >
              <Server size={18} color="#FFFFFF" />
              <Text style={styles.serverButtonText}>Máy chủ</Text>
            </Pressable>
          </View>
          <Text style={styles.headerSubtitle}>
            Đăng nhập để kết nối và trò chuyện cùng bạn bè
          </Text>
        </View>

        {/* Card Form */}
        <View style={[styles.formCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Đăng nhập
          </Text>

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

          {/* Username Input */}
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Tên đăng nhập hoặc Email
          </Text>
          <View
            style={[
              styles.inputRow,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          >
            <User size={20} color={colors.muted} />
            <TextInput
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Nhập tên đăng nhập hoặc email"
              placeholderTextColor={colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.textInput, { color: colors.text }]}
            />
          </View>

          {/* Password Input */}
          <Text
            style={[
              styles.inputLabel,
              { color: colors.textSecondary, marginTop: Spacing.md },
            ]}
          >
            Mật khẩu
          </Text>
          <View
            style={[
              styles.inputRow,
              {
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              },
            ]}
          >
            <Lock size={20} color={colors.muted} />
            <TextInput
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Nhập mật khẩu"
              placeholderTextColor={colors.placeholder}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              style={[styles.textInput, { color: colors.text }]}
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={8}
            >
              {showPassword ? (
                <EyeOff size={20} color={colors.muted} />
              ) : (
                <Eye size={20} color={colors.muted} />
              )}
            </Pressable>
          </View>

          {/* Forgot Password Link */}
          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.forgotPasswordPress}
          >
            <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
              Quên mật khẩu?
            </Text>
          </Pressable>

          {/* Submit Button */}
          <Pressable
            onPress={handleLogin}
            disabled={isLoggingIn}
            style={({ pressed }) => [
              styles.submitButton,
              {
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                opacity: isLoggingIn ? 0.7 : 1,
              },
            ]}
          >
            {isLoggingIn ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Đăng nhập</Text>
            )}
          </Pressable>

          {/* Register Link */}
          <View style={styles.registerPromptRow}>
            <Text style={[styles.promptText, { color: colors.muted }]}>
              Chưa có tài khoản Zola?
            </Text>
            <Pressable onPress={() => router.push('/(auth)/register')}>
              <Text style={[styles.registerLink, { color: colors.primary }]}>
                Đăng ký ngay
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Server Config Modal */}
      <ServerConfigModal
        visible={showServerModal}
        onClose={() => setShowServerModal(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerBanner: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: Spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  serverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  serverButtonText: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: '#E0EDFF',
    ...Typography.sm,
    fontWeight: '500',
  },
  formCard: {
    marginHorizontal: Spacing.lg,
    marginTop: -20,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: Spacing.xxl,
  },
  cardTitle: {
    ...Typography.xl,
    fontWeight: '700',
    marginBottom: Spacing.lg,
  },
  errorBanner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.sm,
    fontWeight: '500',
  },
  inputLabel: {
    ...Typography.xs,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    height: 48,
    gap: Spacing.sm,
  },
  textInput: {
    flex: 1,
    ...Typography.md,
    height: '100%',
  },
  forgotPasswordPress: {
    alignSelf: 'flex-end',
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  forgotPasswordText: {
    ...Typography.xs,
    fontWeight: '600',
  },
  submitButton: {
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
  submitButtonText: {
    color: '#FFFFFF',
    ...Typography.md,
    fontWeight: '700',
  },
  registerPromptRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.xl,
  },
  promptText: {
    ...Typography.sm,
  },
  registerLink: {
    ...Typography.sm,
    fontWeight: '700',
  },
});
