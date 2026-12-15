import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { AdminApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminDepartmentsScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'departments', currentTenant?.schoolId],
    queryFn: () => AdminApi.getDepartments(),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.departments || query.data?.data || [];

  const handleCreate = async () => {
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    try {
      await AdminApi.createDepartment({ code: code.trim(), name: name.trim(), is_active: true });
      setCode('');
      setName('');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await AdminApi.deleteDepartment(id);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.schoolAdmin.departments} showBack />

      <Card>
        <InputField label="Code" placeholder="SE" value={code} onChangeText={setCode} />
        <InputField label="Name" placeholder="Software Engineering" value={name} onChangeText={setName} />
        <Button
          label={t.common.create}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleCreate}
        />
      </Card>

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((d) => (
            <Card key={String(d.id)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                    {String(d.code || '')} — {String(d.name || '')}
                  </Text>
                </View>
                <Button
                  label={t.common.delete}
                  variant="danger"
                  icon={<Trash2 size={15} color="#FFFFFF" />}
                  onPress={() => handleDelete(String(d.id))}
                />
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
