import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { SubjectApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminSubjectsScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('3');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['subjects', 'admin-list', currentTenant?.schoolId],
    queryFn: () => SubjectApi.list({ include_inactive: 'true', limit: 100 }),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.subjects || query.data?.data || [];

  const handleCreate = async () => {
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    try {
      await SubjectApi.create({
        code: code.trim(),
        name: name.trim(),
        credits: Number(credits) || 3,
      });
      setCode('');
      setName('');
      await queryClient.invalidateQueries({ queryKey: ['subjects'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.schoolAdmin.subjects} showBack />

      <Card>
        <InputField label="Code" placeholder="SWD392" value={code} onChangeText={setCode} />
        <InputField label="Name" placeholder="Software Architecture" value={name} onChangeText={setName} />
        <InputField label="Credits" value={credits} onChangeText={setCredits} keyboardType="numeric" />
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
          {list.map((s) => (
            <Card key={String(s.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 }}>
                  {String(s.code || '')} — {String(s.name || '')}
                </Text>
                <Badge label={`${String(s.credits ?? 3)} TC`} tone="info" />
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
