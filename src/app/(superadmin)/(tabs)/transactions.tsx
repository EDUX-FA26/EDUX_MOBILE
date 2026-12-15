import React from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

export default function SuperadminTransactionsScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const query = useQuery({
    queryKey: ['platform', 'transactions'],
    queryFn: () => PlatformApi.getTransactions({ limit: 50 }),
  });

  if (query.isLoading) return <LoadingView />;

  const txs: Array<Record<string, unknown>> =
    query.data?.data?.transactions || query.data?.data || [];

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.superadmin.tabTransactions} portalLabel={t.superadmin.portal} />

      {txs.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {txs.map((tx, idx) => (
            <Card key={String(tx.id || idx)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                  {Number(tx.amount || 0).toLocaleString()} đ
                </Text>
                <Badge
                  label={String(tx.status || 'pending')}
                  tone={tx.status === 'success' ? 'success' : tx.status === 'failed' ? 'error' : 'warning'}
                />
              </View>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {String(tx.school_name || '')} • {String(tx.plan_name || tx.plan_id || '')}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
