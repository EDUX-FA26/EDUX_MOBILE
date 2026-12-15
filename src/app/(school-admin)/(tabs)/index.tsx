import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, SimpleBarChart } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView, QuotaProgressBar, StatTile } from '../../../components/ui/StateViews';
import { DashboardApi } from '../../../services/api/dashboard.service';
import { SchoolContextService } from '../../../services/api/auth.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminDashboardScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const dashQuery = useQuery({
    queryKey: ['dashboard', 'school_admin', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboard(),
  });

  const settingsQuery = useQuery({
    queryKey: ['school', 'settings', currentTenant?.schoolId],
    queryFn: () => SchoolContextService.getSchoolSettings(),
  });

  const notifQuery = useQuery({
    queryKey: ['dashboard', 'notifications', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboardNotifications(),
  });

  if (dashQuery.isLoading) return <LoadingView />;

  const stats = dashQuery.data?.data?.statistics || dashQuery.data?.statistics || {};
  const school = settingsQuery.data?.data?.school || settingsQuery.data?.school || {};
  const sub = settingsQuery.data?.data?.subscription || settingsQuery.data?.subscription || {};
  const unreadCount = Number(notifQuery.data?.data?.unreadCount ?? notifQuery.data?.unreadCount ?? 0);

  const studentLimit = Number(sub.student_limit ?? stats.student_limit ?? 0);
  const activeStudents = Number(sub.active_students ?? stats.totalStudents ?? stats.total_students ?? 0);

  const chartData = [
    { label: 'Students', value: Number(stats.totalStudents ?? stats.total_students ?? 0) },
    { label: 'Lecturers', value: Number(stats.totalLecturers ?? stats.total_lecturers ?? 0) },
    { label: 'Classes', value: Number(stats.totalClasses ?? stats.total_classes ?? 0) },
    { label: 'Subjects', value: Number(stats.totalSubjects ?? stats.total_subjects ?? 0) },
  ];

  return (
    <ScreenContainer
      refreshing={dashQuery.isRefetching || settingsQuery.isRefetching}
      onRefresh={() => {
        dashQuery.refetch();
        settingsQuery.refetch();
        notifQuery.refetch();
      }}
    >
      <AppHeader
        portalLabel={t.schoolAdmin.portal}
        title={String(school.name || currentTenant?.schoolName || 'School Admin')}
        showNotifications
        unreadCount={unreadCount}
      />

      {dashQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(dashQuery.error)} onRetry={() => dashQuery.refetch()} />
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
        <StatTile label="Students" value={activeStudents} />
        <StatTile label="Lecturers" value={stats.totalLecturers ?? stats.total_lecturers ?? 0} accent={colors.info} />
        <StatTile label="Classes" value={stats.totalClasses ?? stats.total_classes ?? 0} accent={colors.success} />
        <StatTile label="Subjects" value={stats.totalSubjects ?? stats.total_subjects ?? 0} accent={colors.accentAi} />
      </View>

      {studentLimit > 0 ? (
        <Card highlighted>
          <QuotaProgressBar
            activeStudents={activeStudents}
            studentLimit={studentLimit}
            label={t.schoolAdmin.studentQuota}
          />
          <Button
            label={t.schoolAdmin.billingAndPlans}
            variant="secondary"
            onPress={() => router.push('/(school-admin)/school/billing' as never)}
          />
        </Card>
      ) : null}

      <Card>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          Overview Chart
        </Text>
        <SimpleBarChart data={chartData} />
      </Card>
    </ScreenContainer>
  );
}
