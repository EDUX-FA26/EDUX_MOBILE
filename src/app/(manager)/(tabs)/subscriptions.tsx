import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ManagerSubscriptionsScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [remindingId, setRemindingId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['platform', 'subscriptions'],
    queryFn: () => PlatformApi.getSubscriptions(),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.subscriptions || query.data?.data || [];

  const handleRemind = async (id: string) => {
    setRemindingId(id);
    try {
      await PlatformApi.remindSubscriptionRenewal(id);
      Alert.alert('EDUTRACK', 'Đã gửi thông báo nhắc gia hạn hợp đồng!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setRemindingId(null);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.manager.tabSubscriptions} portalLabel={t.manager.portal} />

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((s) => (
            <Card key={String(s.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text, flex: 1 }}>
                  {String(s.school_name || 'School')}
                </Text>
                <Badge label={String(s.status || 'active')} tone={s.status === 'active' ? 'success' : 'warning'} />
              </View>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                Plan: {String(s.plan_name || s.plan_id || '')} • {String(s.billing_cycle || 'monthly')} •{' '}
                {Number(s.price ?? s.amount ?? 0).toLocaleString()} đ
              </Text>
              <Button
                label={t.manager.remindRenewal}
                variant="secondary"
                icon={<Bell size={16} color={colors.primaryDark} />}
                loading={remindingId === String(s.id)}
                onPress={() => handleRemind(String(s.id))}
              />
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
