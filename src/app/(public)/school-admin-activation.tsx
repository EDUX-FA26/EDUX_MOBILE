import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { PublicRegistrationApi } from '../../services/api/platform.service';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';

export default function SchoolAdminActivationScreen() {
  const { t } = useLanguage();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleActivate = async () => {
    if (!token.trim() || password.length < 6) {
      Alert.alert(t.common.errorGeneric, 'Nhập token kích hoạt và mật khẩu (>=6 ký tự).');
      return;
    }
    setBusy(true);
    try {
      await PublicRegistrationApi.completeSchoolAdminActivation(token.trim(), password);
      Alert.alert('EDUTRACK', 'Kích hoạt tài khoản School Admin thành công!', [
        { text: 'Đăng nhập', onPress: () => router.replace('/(auth)/login' as never) },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.publicReg.activateAccount} showBack />
      <Card>
        <InputField label="Activation Token" value={token} onChangeText={setToken} autoCapitalize="none" />
        <InputField label={t.auth.newPasswordLabel} value={password} onChangeText={setPassword} secureTextEntry />
        <Button label={t.publicReg.activateAccount} loading={busy} onPress={handleActivate} />
      </Card>
    </ScreenContainer>
  );
}
