import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SuperadminManagersScreen() {
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['platform', 'managers'],
    queryFn: () => PlatformApi.getManagers(),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.managers || query.data?.data || [];

  const handleCreate = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert(t.common.errorGeneric, 'Nhập đầy đủ tên, email và mật khẩu (>=6 ký tự).');
      return;
    }
    setSaving(true);
    try {
      await PlatformApi.createManager({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      setFullName('');
      setEmail('');
      setPassword('');
      await queryClient.invalidateQueries({ queryKey: ['platform', 'managers'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (m: Record<string, unknown>) => {
    try {
      await PlatformApi.setManagerStatus(String(m.id), !m.is_active);
      await queryClient.invalidateQueries({ queryKey: ['platform', 'managers'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.superadmin.tabManagers} portalLabel={t.superadmin.portal} />

      <Card>
        <InputField label="Full Name" value={fullName} onChangeText={setFullName} />
        <InputField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <InputField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Button
          label={t.superadmin.createManager}
          icon={<UserPlus size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleCreate}
        />
      </Card>

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((m) => (
            <Card key={String(m.id)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                    {String(m.full_name || m.email || 'Manager')}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{String(m.email || '')}</Text>
                  <Badge label={m.is_active ? 'Active' : 'Disabled'} tone={m.is_active ? 'success' : 'error'} />
                </View>
                <Button
                  label={m.is_active ? 'Disable' : 'Enable'}
                  variant={m.is_active ? 'outline' : 'secondary'}
                  onPress={() => handleToggle(m)}
                />
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
