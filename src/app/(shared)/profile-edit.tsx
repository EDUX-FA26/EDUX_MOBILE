import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../components/ui/Primitives';
import { AuthService } from '../../services/api/auth.service';
import { useAuthStore } from '../../store/authStore';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';

export default function ProfileEditScreen() {
  const { user, updateUser } = useAuthStore();
  const { t } = useLanguage();
  const [fullName, setFullName] = useState(String(user?.full_name || ''));
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const res = await AuthService.updateMyProfile({ full_name: fullName.trim() });
      const updated = res?.data || res;
      if (user) {
        await updateUser({ ...user, full_name: updated?.full_name || fullName.trim() });
      }
      Alert.alert('EDUTRACK', 'Đã cập nhật hồ sơ.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || newPassword.length < 6) {
      Alert.alert(t.common.errorGeneric, 'Mật khẩu mới tối thiểu 6 ký tự.');
      return;
    }
    setSaving(true);
    try {
      await AuthService.changeAccountPassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      Alert.alert('EDUTRACK', 'Đã đổi mật khẩu thành công!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.common.profile} showBack />

      <Card>
        <InputField label="Full Name" value={fullName} onChangeText={setFullName} />
        <Button label={t.common.save} loading={saving} onPress={handleSaveProfile} />
      </Card>

      <Card>
        <InputField
          label={t.auth.currentPasswordLabel}
          secureTextEntry
          value={oldPassword}
          onChangeText={setOldPassword}
        />
        <InputField
          label={t.auth.newPasswordLabel}
          secureTextEntry
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Button
          label={t.auth.resetPasswordButton}
          variant="secondary"
          loading={saving}
          onPress={handleChangePassword}
        />
      </Card>
    </ScreenContainer>
  );
}
