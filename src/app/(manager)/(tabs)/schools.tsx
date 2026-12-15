import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ManagerSchoolsScreen() {
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['platform', 'schools'],
    queryFn: () => PlatformApi.getSchools(),
  });

  if (query.isLoading) return <LoadingView />;

  const raw: Array<Record<string, unknown>> =
    query.data?.data?.schools || query.data?.data || [];
  const schools = raw.filter((s) =>
    !search.trim()
      ? true
      : `${s.name || ''} ${s.code || ''}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleCreate = async () => {
    if (!name.trim() || !code.trim()) return;
    setBusy(true);
    try {
      await PlatformApi.createSchool({ name: name.trim(), code: code.trim() });
      setName('');
      setCode('');
      await queryClient.invalidateQueries({ queryKey: ['platform', 'schools'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['platform', 'schools'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.manager.tabSchools} portalLabel={t.manager.portal} />

      <Card>
        <InputField label="School Name" value={name} onChangeText={setName} />
        <InputField label="School Code" value={code} onChangeText={setCode} />
        <Button
          label={t.manager.createSchool}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={busy}
          onPress={handleCreate}
        />
      </Card>

      <InputField placeholder={t.common.search} value={search} onChangeText={setSearch} />

      {schools.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {schools.map((s) => {
            const st = String(s.status || 'active');
            return (
              <Card key={String(s.id)}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                      {String(s.name || '')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>{String(s.code || '')}</Text>
                  </View>
                  <Badge
                    label={st}
                    tone={st === 'active' ? 'success' : st === 'locked' || st === 'suspended' ? 'error' : 'warning'}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {st === 'locked' ? (
                    <Button label={t.manager.unlockSchool} variant="secondary" onPress={() => runAction(() => PlatformApi.unlockSchool(String(s.id)))} />
                  ) : (
                    <Button label={t.manager.lockSchool} variant="outline" onPress={() => runAction(() => PlatformApi.lockSchool(String(s.id), 'Manager action'))} />
                  )}
                  {st === 'suspended' ? (
                    <Button label={t.manager.restoreSchool} variant="secondary" onPress={() => runAction(() => PlatformApi.restoreSchool(String(s.id)))} />
                  ) : (
                    <Button label={t.manager.suspendSchool} variant="danger" onPress={() => runAction(() => PlatformApi.suspendSchool(String(s.id), 'Manager suspend'))} />
                  )}
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
