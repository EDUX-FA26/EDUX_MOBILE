import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { AuthService } from '../../services/api/auth.service';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';
import { useAppTheme } from '../../theme/ThemeProvider';

export default function ForgotPasswordScreen() {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleRequestEmail = async () => {
    if (!email.trim()) {
      Alert.alert('Email', 'Vui lòng nhập email hợp lệ.');
      return;
    }
    setSending(true);
    try {
      const res = await AuthService.forgotPassword(email.trim());
      Alert.alert('EDUTRACK', res.message || 'Đã gửi email hướng dẫn đặt lại mật khẩu.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleReset = async () => {
    if (!token.trim() || newPassword.length < 6) {
      Alert.alert('Reset Password', 'Nhập token và mật khẩu mới tối thiểu 6 ký tự.');
      return;
    }
    setResetting(true);
    try {
      const res = await AuthService.resetPassword(token.trim(), newPassword);
      Alert.alert('EDUTRACK', res.message || 'Đặt lại mật khẩu thành công!', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login' as never) },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.auth.forgotTitle} showBack />
      <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t.auth.forgotSubtitle}</Text>

      <Card>
        <InputField
          label="Email"
          placeholder="user@school.edu.vn"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Button label={t.auth.sendResetEmail} onPress={handleRequestEmail} loading={sending} />
      </Card>

      <Card>
        <InputField
          label={t.auth.resetTokenLabel}
          placeholder="Token..."
          autoCapitalize="none"
          value={token}
          onChangeText={setToken}
        />
        <InputField
          label={t.auth.newPasswordLabel}
          placeholder="******"
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Button
          label={t.auth.resetPasswordButton}
          variant="secondary"
          onPress={handleReset}
          loading={resetting}
        />
      </Card>
    </ScreenContainer>
  );
}
