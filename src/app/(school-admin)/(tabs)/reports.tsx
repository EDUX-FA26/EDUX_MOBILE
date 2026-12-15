import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { ReportsApi } from '../../../services/api/admin.service';
import { downloadAndShareFile } from '../../../utils/fileHelper';
import { env } from '../../../config/env';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminReportsScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [exporting, setExporting] = useState(false);

  const handleExport = async (path: string, fileName: string) => {
    setExporting(true);
    try {
      await downloadAndShareFile({
        url: `${env.API_URL}${path}`,
        fileName,
        includeAuthHeaders: true,
      });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const sysQuery = useQuery({
    queryKey: ['reports', 'system', currentTenant?.schoolId],
    queryFn: () => ReportsApi.getSystemReports(),
  });

  const aiQuery = useQuery({
    queryKey: ['reports', 'ai-usage', currentTenant?.schoolId],
    queryFn: () => ReportsApi.getAiUsageStats(),
  });

  const logsQuery = useQuery({
    queryKey: ['reports', 'audit-logs', currentTenant?.schoolId],
    queryFn: () => ReportsApi.getAuditLogs({ limit: 20 }),
  });

  if (sysQuery.isLoading) return <LoadingView />;

  const sys = sysQuery.data?.data || sysQuery.data || {};
  const ai = aiQuery.data?.data || aiQuery.data || {};
  const logs: Array<Record<string, unknown>> =
    logsQuery.data?.data?.logs || logsQuery.data?.data || [];

  return (
    <ScreenContainer
      refreshing={sysQuery.isRefetching || aiQuery.isRefetching}
      onRefresh={() => {
        sysQuery.refetch();
        aiQuery.refetch();
        logsQuery.refetch();
      }}
    >
      <AppHeader title={t.schoolAdmin.tabReports} portalLabel={currentTenant?.schoolName} />

      {sysQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(sysQuery.error)} onRetry={() => sysQuery.refetch()} />
      ) : null}

      <View style={{ flexDirection: 'row', gap: SPACING.md }}>
        <StatTile label="AI Requests" value={ai.totalRequests ?? ai.total_requests ?? 0} accent={colors.accentAi} />
        <StatTile label="Submissions" value={sys.totalSubmissions ?? sys.total_submissions ?? 0} />
      </View>

      <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
        <Button
          label="Export Activity"
          variant="secondary"
          style={{ flex: 1 }}
          icon={<Download size={16} color={colors.primaryDark} />}
          loading={exporting}
          onPress={() => handleExport('/reports/learning-activity/export', 'learning_activity.xlsx')}
        />
        <Button
          label="Export AI Report"
          variant="outline"
          style={{ flex: 1 }}
          icon={<Download size={16} color={colors.primary} />}
          loading={exporting}
          onPress={() => handleExport('/reports/ai-transparency/export', 'ai_transparency.xlsx')}
        />
      </View>

      <Card>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          Recent School Audit Logs
        </Text>
        {logs.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.textMuted }}>{t.common.empty}</Text>
        ) : (
          logs.slice(0, 10).map((log, i) => (
            <View key={String(log.id || i)} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
                {String(log.action || 'Action')}
              </Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>
                {String(log.actor_email || log.user_email || '')} • {log.created_at ? new Date(String(log.created_at)).toLocaleString() : ''}
              </Text>
            </View>
          ))
        )}
      </Card>
    </ScreenContainer>
  );
}
