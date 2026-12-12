import React, { useEffect, useState } from 'react';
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
import {
  ArrowLeft,
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Send,
} from 'lucide-react-native';
import { authService } from '@/services/api/services';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (otpCountdown > 0) {
      timer = setInterval(() => {
        setOtpCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [otpCountdown]);

  const handleSendOtp = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setIsSendingOtp(true);
    try {
      const res = await authService.sendOtp({ email: cleanEmail, purpose: 'ForgotPassword' });
      setOtpCountdown(60);
      if (res?.devOtpHint) {
        setSuccessMessage(
          `Chế độ thử nghiệm (chưa cấu hình SMTP): Mã OTP của bạn là ${res.devOtpHint}`
        );
      } else {
        setSuccessMessage(
          `Mã xác thực OTP 6 chữ số đã được gửi tới ${cleanEmail}. Vui lòng kiểm tra hộp thư (hoặc thư mục Spam).`
        );
      }
    } catch (err: unknown) {
      const errObj = err as Error & { errors?: string[] };
      setErrorMessage(
        errObj.errors?.[0] ||
        errObj.message ||
        'Không thể gửi mã OTP. Vui lòng thử lại.'
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    const cleanOtp = otpCode.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!cleanOtp) {
      setErrorMessage('Vui lòng nhập mã OTP.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsResetting(true);
    try {
      await authService.forgotPasswordReset({
        email: cleanEmail,
        otpCode: cleanOtp,
        newPassword,
      });
      setSuccessMessage('Đặt lại mật khẩu thành công! Đang chuyển sang màn đăng nhập...');
      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 1500);
    } catch (err: unknown) {
      const errObj = err as Error & { errors?: string[] };
      setErrorMessage(
        errObj.errors?.[0] ||
        errObj.message ||
        'Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại mã OTP.'
      );
    } finally {
      setIsResetting(false);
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
        {/* Header */}
        <View
          style={[
            styles.headerBanner,
            { backgroundColor: isDark ? colors.surface : colors.header },
          ]}
        >
          <View style={styles.headerTopRow}>
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              hitSlop={8}
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.brandTitle}>Quên mật khẩu</Text>
            <View style={{ width: 32 }} />
          </View>
          <Text style={styles.headerSubtitle}>
            Nhập email tài khoản để nhận mã OTP khôi phục mật khẩu
          </Text>
        </View>

        {/* Form Card */}
        <View style={[styles.formCard, { backgroundColor: colors.surface }]}>
          {errorMessage ? (
            <View
              style={[
                styles.messageBanner,
                { backgroundColor: `${colors.danger}15` },
              ]}
            >
              <Text style={[styles.messageText, { color: colors.danger }]}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {successMessage ? (
            <View
              style={[
                styles.messageBanner,
                { backgroundColor: `${colors.success}15` },
              ]}
            >
              <CheckCircle size={16} color={colors.success} />
              <Text style={[styles.messageText, { color: colors.success }]}>
                {successMessage}
              </Text>
            </View>
          ) : null}

          {/* Email */}
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Email đã đăng ký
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
            <Mail size={20} color={colors.muted} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="email@example.com"
              placeholderTextColor={colors.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.textInput, { color: colors.text }]}
            />
            <Pressable
              onPress={handleSendOtp}
              disabled={isSendingOtp || otpCountdown > 0}
              style={[
                styles.sendOtpButton,
                {
                  backgroundColor:
                    otpCountdown > 0 ? colors.border : colors.primary,
                },
              ]}
            >
              {isSendingOtp ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Send size={14} color="#FFFFFF" />
                  <Text style={styles.sendOtpText}>
                    {otpCountdown > 0 ? `${otpCountdown}s` : 'Gửi mã'}
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          {/* OTP Code */}
          <Text
            style={[
              styles.inputLabel,
              { color: colors.textSecondary, marginTop: Spacing.md },
            ]}
          >
            Mã OTP (6 chữ số)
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
            <KeyRound size={20} color={colors.muted} />
            <TextInput
              value={otpCode}
              onChangeText={setOtpCode}
              placeholder="Nhập mã 6 chữ số từ email"
              placeholderTextColor={colors.placeholder}
              keyboardType="number-pad"
              maxLength={6}
              style={[styles.textInput, { color: colors.text }]}
            />
          </View>

          {/* New Password */}
          <Text
            style={[
              styles.inputLabel,
              { color: colors.textSecondary, marginTop: Spacing.md },
            ]}
          >
            Mật khẩu mới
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
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Tối thiểu 6 ký tự"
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

          {/* Confirm Password */}
          <Text
            style={[
              styles.inputLabel,
              { color: colors.textSecondary, marginTop: Spacing.md },
            ]}
          >
            Xác nhận mật khẩu mới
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
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor={colors.placeholder}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              style={[styles.textInput, { color: colors.text }]}
            />
          </View>

          {/* Reset Button */}
          <Pressable
            onPress={handleResetPassword}
            disabled={isResetting}
            style={({ pressed }) => [
              styles.submitButton,
              {
                backgroundColor: pressed ? colors.primaryDark : colors.primary,
                opacity: isResetting ? 0.7 : 1,
              },
            ]}
          >
            {isResetting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Đặt lại mật khẩu</Text>
            )}
          </Pressable>

          {/* Back to Login */}
          <Pressable
            onPress={() => router.replace('/(auth)/login')}
            style={styles.backToLoginPress}
          >
            <Text style={[styles.backToLoginText, { color: colors.primary }]}>
              Quay lại đăng nhập
            </Text>
          </Pressable>
        </View>
      </ScrollView>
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
    paddingTop: 54,
    paddingBottom: 36,
    paddingHorizontal: Spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  backButton: {
    padding: Spacing.xs,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    color: '#E0EDFF',
    ...Typography.xs,
    textAlign: 'center',
    marginTop: 4,
  },
  formCard: {
    marginHorizontal: Spacing.lg,
    marginTop: -16,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    marginBottom: Spacing.xxl,
  },
  messageBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  messageText: {
    ...Typography.sm,
    fontWeight: '500',
    flex: 1,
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
  sendOtpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  sendOtpText: {
    color: '#FFFFFF',
    ...Typography.xs,
    fontWeight: '600',
  },
  submitButton: {
    height: 48,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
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
  backToLoginPress: {
    alignSelf: 'center',
    marginTop: Spacing.lg,
    padding: Spacing.xs,
  },
  backToLoginText: {
    ...Typography.sm,
    fontWeight: '600',
  },
});
