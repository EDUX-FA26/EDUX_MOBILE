import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { SemesterApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminSemestersScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['semesters', 'list', currentTenant?.schoolId],
    queryFn: () => SemesterApi.list({ limit: 50 }),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.semesters || query.data?.data || [];

  const handleCreate = async () => {
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    try {
      const start = new Date().toISOString();
      const end = new Date(Date.now() + 90 * 86400_000).toISOString();
      await SemesterApi.create({
        code: code.trim(),
        name: name.trim(),
        academic_year: academicYear.trim(),
        start_date: start,
        end_date: end,
      });
      setCode('');
      setName('');
      await queryClient.invalidateQueries({ queryKey: ['semesters'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const runLifecycle = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['semesters'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.schoolAdmin.semesters} showBack />

      <Card>
        <InputField label="Code" placeholder="FA26" value={code} onChangeText={setCode} />
        <InputField label="Name" placeholder="Fall 2026" value={name} onChangeText={setName} />
        <InputField label="Academic Year" value={academicYear} onChangeText={setAcademicYear} />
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
            <Card key={String(s.id)} highlighted={Boolean(s.is_current)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                  {String(s.code || '')} — {String(s.name || '')}
                </Text>
                <Badge
                  label={s.is_locked ? 'Locked' : s.is_active ? 'Active' : 'Closed'}
                  tone={s.is_locked ? 'error' : s.is_active ? 'success' : 'neutral'}
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {!s.is_active && !s.is_locked ? (
                  <Button label="Activate" variant="secondary" onPress={() => runLifecycle(() => SemesterApi.activate(String(s.id)))} />
                ) : null}
                {s.is_active && !s.is_locked ? (
                  <Button label="Close" variant="outline" onPress={() => runLifecycle(() => SemesterApi.close(String(s.id)))} />
                ) : null}
                {!s.is_locked ? (
                  <Button label="Lock" variant="danger" onPress={() => runLifecycle(() => SemesterApi.lock(String(s.id)))} />
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
