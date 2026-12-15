import React from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Card } from '../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../components/ui/StateViews';
import { PlatformApi } from '../../services/api/platform.service';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { SPACING } from '../../theme/tokens';

export default function SuperadminAuditLogsScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const query = useQuery({
    queryKey: ['platform', 'audit-logs'],
    queryFn: () => PlatformApi.getAuditLogs({ limit: 50 }),
  });

  if (query.isLoading) return <LoadingView />;

  const logs: Array<Record<string, unknown>> =
    query.data?.data?.logs || query.data?.data || [];

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.superadmin.auditLogs} showBack />

      {logs.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {logs.map((log, i) => (
            <Card key={String(log.id || i)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, flex: 1 }}>
                  {String(log.action || 'Action')}
                </Text>
                {log.entity_type ? <Badge label={String(log.entity_type)} tone="info" /> : null}
              </View>
              <Text style={{ fontSize: 12, color: colors.textMuted }}>
                {String(log.actor_email || log.user_email || '')} •{' '}
                {log.created_at ? new Date(String(log.created_at)).toLocaleString() : ''}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
