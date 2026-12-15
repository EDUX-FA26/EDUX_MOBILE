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

export default function SuperadminPlansScreen() {
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [monthly, setMonthly] = useState('');
  const [yearly, setYearly] = useState('');
  const [limit, setLimit] = useState('500');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['platform', 'plans'],
    queryFn: () => PlatformApi.getPlans(true),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.plans || query.data?.plans || query.data?.data || [];

  const handleCreate = async () => {
    if (!id.trim() || !name.trim()) return;
    setSaving(true);
    try {
      await PlatformApi.createPlan({
        id: id.trim().toLowerCase(),
        name: name.trim(),
        price_monthly: Number(monthly) || 0,
        price_yearly: Number(yearly) || 0,
        student_limit: Number(limit) || 500,
      });
      setId('');
      setName('');
      setMonthly('');
      setYearly('');
      await queryClient.invalidateQueries({ queryKey: ['platform', 'plans'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.superadmin.tabPlans} portalLabel={t.superadmin.portal} />

      <Card>
        <InputField label="Plan ID" placeholder="enterprise" value={id} onChangeText={setId} autoCapitalize="none" />
        <InputField label="Name" placeholder="Enterprise AI" value={name} onChangeText={setName} />
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <View style={{ flex: 1 }}>
            <InputField label="Monthly (VND)" value={monthly} onChangeText={setMonthly} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label="Yearly (VND)" value={yearly} onChangeText={setYearly} keyboardType="numeric" />
          </View>
        </View>
        <InputField label="Student Limit" value={limit} onChangeText={setLimit} keyboardType="numeric" />
        <Button
          label={t.superadmin.createPlan}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleCreate}
        />
      </Card>

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((p) => (
            <Card key={String(p.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                  {String(p.name || p.id)}
                </Text>
                <Badge label={`${String(p.student_limit ?? 0)} SV`} tone="primary" />
              </View>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                Monthly: {Number(p.price_monthly || 0).toLocaleString()} đ • Yearly:{' '}
                {Number(p.price_yearly || 0).toLocaleString()} đ
              </Text>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
