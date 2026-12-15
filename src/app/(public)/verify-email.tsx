import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { PublicRegistrationApi } from '../../services/api/platform.service';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';

export default function PublicVerifyEmailScreen() {
  const { t } = useLanguage();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);

  const handleVerify = async () => {
    if (!token.trim()) return;
    setBusy(true);
    try {
      await PublicRegistrationApi.verifySchoolEmail(token.trim());
      Alert.alert('EDUTRACK', 'Xác minh email thành công! Bạn có thể tiếp tục thanh toán.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title="Verify School Email" showBack />
      <Card>
        <InputField label="Verification Token" value={token} onChangeText={setToken} autoCapitalize="none" />
        <Button label={t.common.confirm} loading={busy} onPress={handleVerify} />
      </Card>
    </ScreenContainer>
  );
}
