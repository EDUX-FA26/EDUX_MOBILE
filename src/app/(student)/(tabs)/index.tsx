import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bot,
  CalendarClock,
  CheckSquare,
  Flame,
  Layers,
  Sparkles,
  Timer,
} from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, SectionTitle } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { DashboardApi } from '../../../services/api/dashboard.service';
import { LearningApi } from '../../../services/api/learning.service';
import { AssignmentApi } from '../../../services/api/studentAcademic.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { RADIUS, SPACING } from '../../../theme/tokens';

export default function StudentDashboardScreen() {
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const dashQuery = useQuery({
    queryKey: ['dashboard', 'student', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboard(),
  });

  const notifQuery = useQuery({
    queryKey: ['dashboard', 'notifications', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboardNotifications(),
  });

  const studyPlanQuery = useQuery({
    queryKey: ['learning', 'study-plan', currentTenant?.schoolId],
    queryFn: () => LearningApi.getActiveStudyPlan(),
  });

  const assignmentsQuery = useQuery({
    queryKey: ['assignments', 'upcoming', currentTenant?.schoolId],
    queryFn: () => AssignmentApi.list({ limit: 6, page: 1 }),
  });

  const isRefreshing = dashQuery.isRefetching || assignmentsQuery.isRefetching;
  const handleRefresh = () => {
    dashQuery.refetch();
    notifQuery.refetch();
    studyPlanQuery.refetch();
    assignmentsQuery.refetch();
  };

  if (dashQuery.isLoading) {
    return <LoadingView />;
  }

  const dashData = dashQuery.data?.data || dashQuery.data || {};
  const stats = dashData?.statistics || {};
  const recentAssignments = Array.isArray(dashData?.recentAssignments)
    ? dashData.recentAssignments
    : Array.isArray(assignmentsQuery.data?.data)
      ? assignmentsQuery.data.data
      : [];

  const unreadCount = Number(notifQuery.data?.data?.unreadCount ?? notifQuery.data?.unreadCount ?? 0);
  const activePlan = studyPlanQuery.data?.data || studyPlanQuery.data || null;
  const planDays = Array.isArray(activePlan?.days) ? activePlan.days : [];
  const completedDays = planDays.filter((d: { status?: string }) => d.status === 'completed').length;

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={handleRefresh}>
      <AppHeader
        portalLabel={t.student.portal}
        title={`${t.student.greeting}, ${String(user?.full_name || user?.username || 'Student')}`}
        subtitle={currentTenant?.schoolName || t.student.subtitle}
        showSearch
        showNotifications
        unreadCount={unreadCount}
      />

      {dashQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(dashQuery.error)} onRetry={handleRefresh} />
      ) : null}

      <Card highlighted>
        <View style={styles.bannerTop}>
          <View style={{ flex: 1, gap: 4 }}>
            <Badge label={t.student.studyPlanBanner} tone="primary" />
            <Text style={[styles.bannerTitle, { color: colors.text }]}>
              {activePlan?.subject_name
                ? `${activePlan.subject_name} (${completedDays}/${planDays.length || 7})`
                : t.student.studyDaysTitle}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {activePlan ? t.student.continueLearning : t.student.generatePlan}
            </Text>
          </View>
          <Sparkles size={28} color={colors.primary} />
        </View>
        <Button
          label={activePlan ? t.student.continueLearning : t.student.generatePlan}
          onPress={() => router.push('/(student)/learning/study-planner' as never)}
        />
      </Card>

      <View style={styles.statsGrid}>
        <StatTile label={t.student.tabClasses} value={stats.totalClasses ?? stats.total_classes ?? 0} />
        <StatTile
          label={t.student.upcomingDeadlines}
          value={stats.pendingAssignments ?? stats.pending_assignments ?? recentAssignments.length}
          accent={colors.warning}
        />
      </View>

      <SectionTitle title={t.student.quickActions} />
      <View style={styles.quickGrid}>
        <QuickShortcut
          icon={<Bot size={20} color={colors.accentAi} />}
          bg={colors.accentAiSoft}
          label={t.student.aiChat}
          onPress={() => router.push('/(student)/(tabs)/ai-chat' as never)}
        />
        <QuickShortcut
          icon={<Layers size={20} color={colors.primary} />}
          bg={colors.primarySoft}
          label={t.student.flashcards}
          onPress={() => router.push('/(student)/flashcards' as never)}
        />
        <QuickShortcut
          icon={<Timer size={20} color={colors.info} />}
          bg={colors.infoSoft}
          label={t.student.focusRoom}
          onPress={() => router.push('/(student)/learning/focus' as never)}
        />
        <QuickShortcut
          icon={<CheckSquare size={20} color={colors.success} />}
          bg={colors.successSoft}
          label={t.student.smartTodo}
          onPress={() => router.push('/(student)/learning/todos' as never)}
        />
        <QuickShortcut
          icon={<Flame size={20} color={colors.warning} />}
          bg={colors.warningSoft}
          label={t.student.streak}
          onPress={() => router.push('/(student)/learning/streak' as never)}
        />
      </View>

      <SectionTitle
        title={t.student.upcomingDeadlines}
        actionLabel={t.common.viewAll}
        onAction={() => router.push('/(student)/(tabs)/classes' as never)}
      />

      {recentAssignments.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {recentAssignments.slice(0, 5).map((item: Record<string, unknown>) => {
            const assignId = String(item.id || item.assignment_id || '');
            const status = String(item.submission_status || item.status || 'pending');
            return (
              <Pressable
                key={assignId}
                onPress={() => router.push(`/(student)/assignments/${assignId}` as never)}
              >
                <Card>
                  <View style={styles.assignRow}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.assignTitle, { color: colors.text }]} numberOfLines={1}>
                        {String(item.title || 'Assignment')}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>
                        {String(item.class_name || item.class_code || item.subject_name || '')}
                      </Text>
                      {item.deadline ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <CalendarClock size={12} color={colors.textMuted} />
                          <Text style={{ fontSize: 11, color: colors.textMuted }}>
                            {new Date(String(item.deadline)).toLocaleDateString()}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Badge
                      label={status}
                      tone={status === 'graded' ? 'success' : status === 'submitted' ? 'info' : 'warning'}
                    />
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

function QuickShortcut({
  icon,
  bg,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.shortcut, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={[styles.shortcutIcon, { backgroundColor: bg }]}>{icon}</View>
      <Text style={[styles.shortcutLabel, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bannerTop: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  bannerTitle: { fontSize: 18, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', gap: SPACING.md },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  shortcut: {
    width: '31%',
    minWidth: 96,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    alignItems: 'center',
    gap: 8,
  },
  shortcutIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  assignRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  assignTitle: { fontSize: 15, fontWeight: '700' },
});
