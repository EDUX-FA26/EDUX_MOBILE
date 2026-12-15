import React from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Card, SimpleBarChart } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SuperadminDashboardScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const revQuery = useQuery({
    queryKey: ['platform', 'revenue'],
    queryFn: () => PlatformApi.getRevenue(),
  });

  const overviewQuery = useQuery({
    queryKey: ['platform', 'overview'],
    queryFn: () => PlatformApi.getOverview(),
  });

  const notifQuery = useQuery({
    queryKey: ['platform', 'notifications'],
    queryFn: () => PlatformApi.getNotifications({ limit: 5 }),
  });

  if (revQuery.isLoading) return <LoadingView />;

  const rev = revQuery.data?.data || revQuery.data || {};
  const ov = overviewQuery.data?.data || overviewQuery.data || {};
  const unreadCount = Number(notifQuery.data?.unread_count ?? 0);

  const months: Array<Record<string, unknown>> = Array.isArray(rev.by_month || rev.monthly)
    ? (rev.by_month || rev.monthly)
    : [];
  const chartData = months.map((m) => ({
    label: String(m.month || m.label || ''),
    value: Number(m.revenue || m.total || 0),
  }));

  return (
    <ScreenContainer
      refreshing={revQuery.isRefetching || overviewQuery.isRefetching}
      onRefresh={() => {
        revQuery.refetch();
        overviewQuery.refetch();
        notifQuery.refetch();
      }}
    >
      <AppHeader
        portalLabel={t.superadmin.portal}
        title={t.superadmin.revenueOverview}
        showNotifications
        unreadCount={unreadCount}
      />

      {revQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(revQuery.error)} onRetry={() => revQuery.refetch()} />
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
        <StatTile
          label="Total Revenue"
          value={`${Number(rev.total_revenue ?? ov.total_revenue ?? 0).toLocaleString()} đ`}
        />
        <StatTile
          label="Active Schools"
          value={ov.schools?.length ?? ov.total_schools ?? 0}
          accent={colors.success}
        />
      </View>

      {chartData.length > 0 ? (
        <Card>
          <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
            Monthly Revenue
          </Text>
          <SimpleBarChart data={chartData} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}
