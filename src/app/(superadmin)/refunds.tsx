import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../components/ui/StateViews';
import { PlatformApi } from '../../services/api/platform.service';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { extractApiErrorMessage } from '../../config/api';
import { SPACING } from '../../theme/tokens';

export default function SuperadminRefundsScreen() {
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['platform', 'refunds'],
    queryFn: () => PlatformApi.getRefunds(),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> =
    query.data?.data?.refunds || query.data?.data || [];

  const confirmAndRun = (id: string, title: string, fn: () => Promise<unknown>) => {
    Alert.alert(title, 'Xác nhận thực hiện thao tác tài chính này?', [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.confirm,
        onPress: async () => {
          setBusyId(id);
          try {
            await fn();
            await queryClient.invalidateQueries({ queryKey: ['platform', 'refunds'] });
            await queryClient.invalidateQueries({ queryKey: ['platform', 'transactions'] });
          } catch (err) {
            Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.superadmin.refunds} showBack />

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((r) => {
            const rid = String(r.id);
            const st = String(r.status || 'pending');
            const isBusy = busyId === rid;
            return (
              <Card key={rid}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {Number(r.amount || 0).toLocaleString()} đ
                  </Text>
                  <Badge
                    label={st}
                    tone={st === 'executed' ? 'success' : st === 'rejected' ? 'error' : 'warning'}
                  />
                </View>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>{String(r.reason || '')}</Text>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {st === 'pending' ? (
                    <>
                      <Button
                        label={t.superadmin.approveRefund}
                        variant="secondary"
                        disabled={isBusy}
                        onPress={() => confirmAndRun(rid, t.superadmin.approveRefund, () => PlatformApi.approveRefund(rid))}
                      />
                      <Button
                        label={t.superadmin.rejectRefund}
                        variant="danger"
                        disabled={isBusy}
                        onPress={() => confirmAndRun(rid, t.superadmin.rejectRefund, () => PlatformApi.rejectRefund(rid, 'Rejected by Superadmin'))}
                      />
                    </>
                  ) : null}
                  {st === 'approved' ? (
                    <Button
                      label={t.superadmin.executeRefund}
                      disabled={isBusy}
                      loading={isBusy}
                      onPress={() => confirmAndRun(rid, t.superadmin.executeRefund, () => PlatformApi.executeRefund(rid))}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
