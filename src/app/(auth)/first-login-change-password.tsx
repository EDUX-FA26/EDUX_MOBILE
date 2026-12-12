import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { AuthService } from '../../services/api/auth.service';
import { useAuthStore } from '../../store/authStore';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';
import { useAppTheme } from '../../theme/ThemeProvider';

export default function FirstLoginChangePasswordScreen() {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const { user, updateUser, logout } = useAuthStore();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || newPassword.length < 6 || newPassword !== confirmPassword) {
      Alert.alert(t.common.errorGeneric, 'Mật khẩu mới tối thiểu 6 ký tự và phải khớp xác nhận.');
      return;
    }
    setSubmitting(true);
    try {
      await AuthService.firstLoginChangePassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      if (user) {
        await updateUser({
          ...user,
          is_first_login: false,
          must_change_password: false,
        });
      }
      router.replace('/' as never);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.auth.firstLoginTitle} />
      <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t.auth.firstLoginSubtitle}</Text>

      <Card>
        <InputField
          label={t.auth.currentPasswordLabel}
          secureTextEntry
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <InputField
          label={t.auth.newPasswordLabel}
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <InputField
          label={t.auth.confirmPasswordLabel}
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Button label={t.common.save} onPress={handleSubmit} loading={submitting} />
        <Button
          label={t.common.logout}
          variant="outline"
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login' as never);
          }}
        />
      </Card>
    </ScreenContainer>
  );
}
