import React from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Card } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { PlatformApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ManagerDashboardScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const schoolsQuery = useQuery({
    queryKey: ['platform', 'schools'],
    queryFn: () => PlatformApi.getSchools(),
  });

  const subsQuery = useQuery({
    queryKey: ['platform', 'subscriptions'],
    queryFn: () => PlatformApi.getSubscriptions(),
  });

  const notifQuery = useQuery({
    queryKey: ['platform', 'notifications'],
    queryFn: () => PlatformApi.getNotifications({ limit: 5 }),
  });

  if (schoolsQuery.isLoading) return <LoadingView />;

  const schools: Array<Record<string, unknown>> =
    schoolsQuery.data?.data?.schools || schoolsQuery.data?.data || [];
  const subs: Array<Record<string, unknown>> =
    subsQuery.data?.data?.subscriptions || subsQuery.data?.data || [];

  const activeSchools = schools.filter((s) => s.status === 'active').length;
  const suspendedOrLocked = schools.filter((s) => s.status === 'locked' || s.status === 'suspended').length;
  const unreadCount = Number(notifQuery.data?.unread_count ?? 0);

  return (
    <ScreenContainer
      refreshing={schoolsQuery.isRefetching || subsQuery.isRefetching}
      onRefresh={() => {
        schoolsQuery.refetch();
        subsQuery.refetch();
        notifQuery.refetch();
      }}
    >
      <AppHeader
        portalLabel={t.manager.portal}
        title={t.manager.tabDashboard}
        showNotifications
        unreadCount={unreadCount}
      />

      {schoolsQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(schoolsQuery.error)} onRetry={() => schoolsQuery.refetch()} />
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
        <StatTile label="Total Schools" value={schools.length} />
        <StatTile label="Active Schools" value={activeSchools} accent={colors.success} />
        <StatTile label="Locked/Suspended" value={suspendedOrLocked} accent={colors.error} />
        <StatTile label="Subscriptions" value={subs.length} accent={colors.info} />
      </View>

      <Card highlighted>
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>{t.manager.readOnlyHint}</Text>
      </Card>
    </ScreenContainer>
  );
}
