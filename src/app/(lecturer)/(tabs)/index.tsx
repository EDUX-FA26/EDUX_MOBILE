import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Layers, PlusCircle, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, SectionTitle } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { DashboardApi } from '../../../services/api/dashboard.service';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerDashboardScreen() {
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const dashQuery = useQuery({
    queryKey: ['dashboard', 'lecturer', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboard(),
  });

  const notifQuery = useQuery({
    queryKey: ['dashboard', 'notifications', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboardNotifications(),
  });

  const classesQuery = useQuery({
    queryKey: ['lecturer', 'classes', currentTenant?.schoolId, user?.id],
    queryFn: () => ClassApi.getMyClasses({ lecturerId: user?.id }),
  });

  if (dashQuery.isLoading) return <LoadingView />;

  const dashData = dashQuery.data?.data || dashQuery.data || {};
  const stats = dashData?.statistics || {};
  const recentSubs = Array.isArray(dashData?.recentSubmissions) ? dashData.recentSubmissions : [];
  const classesRaw = classesQuery.data?.data?.classes || classesQuery.data?.data || [];
  const classes = Array.isArray(classesRaw) ? classesRaw : [];
  const unreadCount = Number(notifQuery.data?.data?.unreadCount ?? notifQuery.data?.unreadCount ?? 0);

  return (
    <ScreenContainer
      refreshing={dashQuery.isRefetching || classesQuery.isRefetching}
      onRefresh={() => {
        dashQuery.refetch();
        notifQuery.refetch();
        classesQuery.refetch();
      }}
    >
      <AppHeader
        portalLabel={t.lecturer.portal}
        title={t.lecturer.teachingOverview}
        subtitle={currentTenant?.schoolName}
        showSearch
        showNotifications
        unreadCount={unreadCount}
      />

      {dashQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(dashQuery.error)} onRetry={() => dashQuery.refetch()} />
      ) : null}

      <View style={styles.grid}>
        <StatTile label={t.lecturer.tabClasses} value={stats.totalClasses ?? classes.length} />
        <StatTile
          label={t.lecturer.needGrading}
          value={stats.pendingSubmissions ?? stats.ungradedCount ?? recentSubs.length}
          accent={colors.warning}
        />
      </View>

      <Card highlighted>
        <View style={styles.row}>
          <Sparkles size={26} color={colors.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
              {t.lecturer.aiAdvisor}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Class Health & AI Rubric Audit Insights
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <Button
            label={t.lecturer.tabAi}
            style={{ flex: 1 }}
            onPress={() => router.push('/(lecturer)/(tabs)/ai-insights' as never)}
          />
          <Button
            label={t.lecturer.manageFlashcards}
            variant="secondary"
            style={{ flex: 1 }}
            icon={<Layers size={16} color={colors.primaryDark} />}
            onPress={() => router.push('/(lecturer)/flashcards/manage' as never)}
          />
        </View>
      </Card>

      <Button
        label={t.lecturer.createAssignment}
        variant="outline"
        icon={<PlusCircle size={18} color={colors.primary} />}
        onPress={() => router.push('/(lecturer)/assignments/manage' as never)}
      />

      <SectionTitle title={t.lecturer.needGrading} />
      {recentSubs.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {recentSubs.slice(0, 6).map((sub: Record<string, unknown>) => (
            <Pressable
              key={String(sub.id)}
              onPress={() =>
                router.push({
                  pathname: `/(lecturer)/grading/${sub.id}`,
                  params: { assignmentId: String(sub.assignment_id || '') },
                } as never)
              }
            >
              <Card>
                <View style={styles.row}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {String(sub.student_name || sub.full_name || 'Student')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                      {String(sub.assignment_title || 'Assignment')}
                    </Text>
                  </View>
                  <Badge label={String(sub.status || 'submitted')} tone="warning" />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
