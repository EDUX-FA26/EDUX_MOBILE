import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bot,
  CalendarClock,
  CheckSquare,
  Flame,
  FileText,
  Layers,
  Compass,
  Timer,
} from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { StudyBanner } from '../../../components/ui/StudyBanner';
import { Badge, Button, Card, SectionTitle } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { DashboardApi } from '../../../services/api/dashboard.service';
import { LearningApi } from '../../../services/api/learning.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { ApiErrorView } from '../../../components/ui/WorkspaceScreen';
import { RADIUS, SPACING } from '../../../theme/tokens';

export default function StudentDashboardScreen() {
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();

  const dashQuery = useQuery({
    queryKey: ['dashboard', 'student', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboard(),
  });

  const studyPlanQuery = useQuery({
    queryKey: ['learning', 'study-plan', currentTenant?.schoolId],
    queryFn: () => LearningApi.getActiveStudyPlan(),
  });

  const isRefreshing = dashQuery.isRefetching || studyPlanQuery.isRefetching;
  const handleRefresh = () => {
    dashQuery.refetch();
    studyPlanQuery.refetch();
  };

  if (dashQuery.isLoading) {
    return <LoadingView />;
  }

  const dashData = dashQuery.data?.data || dashQuery.data || {};
  const stats = dashData?.statistics || {};
  const recentAssignments = Array.isArray(dashData?.recentAssignments) ? dashData.recentAssignments : [];
  const vi = language === 'vi';

  const activePlan = studyPlanQuery.data?.data ?? null;
  const planDays = Array.isArray(activePlan?.days) ? activePlan.days : [];
  const completedDays = activePlan?.completedDays ?? planDays.filter((d: { isCompleted?: boolean }) => d.isCompleted).length;

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={handleRefresh}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '600' }}>{t.student.portal}</Text>
        <Text accessibilityRole="header" style={{ color: colors.text, fontWeight: '800', fontSize: 25, letterSpacing: -0.6 }}>
          {t.student.greeting}, {user?.full_name || user?.username || (vi ? 'bạn' : 'student')}!
        </Text>
      </View>
      {dashQuery.isError ? <ApiErrorView error={dashQuery.error} onRetry={handleRefresh} /> : null}
      {studyPlanQuery.isSuccess ? <StudyBanner eyebrow={t.student.studyPlanBanner}
        title={activePlan?.subjectName || activePlan?.subject_name || t.student.studyDaysTitle}
        detail={planDays.length
          ? (vi ? 'Đã hoàn thành ' : 'Completed ') + completedDays + '/' + planDays.length + (vi ? ' ngày' : ' days')
          : (vi ? 'Chọn môn để tạo lịch ôn tập của bạn.' : 'Choose a subject to plan your review.')}>
        {planDays.length > 0 ? <View style={{ flexDirection: 'row', gap: 5 }}>
          {planDays.map((day: { planDayId: string; isCompleted: boolean }, i: number) =>
            <View key={day.planDayId || i} style={{flex:1,height:6,borderRadius:4,backgroundColor:day.isCompleted ? '#FFAA64' : '#526991'}} />)}
        </View> : null}
        <Button icon={<Compass color="#fff" size={18} />} label={activePlan ? t.student.continueLearning : t.student.generatePlan}
          onPress={() => router.push({ pathname: '/(student)/learning/study-planner', params: activePlan?.subjectId ? {subjectId:activePlan.subjectId} : {} } as never)} />
      </StudyBanner> : null}
      {studyPlanQuery.isError ? <ApiErrorView error={studyPlanQuery.error} onRetry={() => void studyPlanQuery.refetch()} /> : null}

      <View style={styles.statsGrid}>
        <StatTile label={t.student.tabClasses} value={stats.totalClasses ?? '—'} />
        <StatTile
          label={t.student.upcomingDeadlines}
          value={stats.pendingAssignments ?? '—'}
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
        <QuickShortcut icon={<FileText size={20} color={colors.info} />} bg={colors.infoSoft}
          label={vi ? 'Bài đã nộp' : 'Submissions'} onPress={() => router.push('/(student)/submissions' as never)} />
      </View>

      <SectionTitle
        title={vi ? 'Bài tập trong các lớp' : 'Assignments across your classes'}
        actionLabel={t.common.viewAll}
        onAction={() => router.push('/(student)/(tabs)/classes' as never)}
      />

      {!dashQuery.isSuccess ? null : recentAssignments.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {recentAssignments.slice(0, 5).map((item: Record<string, unknown>) => {
            const assignId = String(item.id || item.assignment_id || '');
            const submitted = item.is_submitted === true;
            const status = submitted ? (vi ? 'Đã nộp' : 'Submitted') : (vi ? 'Chưa nộp' : 'Not submitted');
            return (
              <Pressable
                key={assignId}
                onPress={() => router.push(`/(student)/assignments/${assignId}` as never)}
              >
                <Card>
                  <View style={styles.assignRow}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.assignTitle, { color: colors.text }]}>
                        {String(item.title || 'Assignment')}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {String(item.class_name || item.class_code || item.subject_name || '')}
                      </Text>
                      {item.deadline ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <CalendarClock size={12} color={colors.textMuted} />
                          <Text style={{ fontSize: 11, color: colors.textMuted }}>
                            {new Date(String(item.deadline)).toLocaleDateString(vi ? 'vi-VN' : 'en-US')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Badge
                      label={status}
                      tone={submitted ? 'success' : 'warning'}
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
      <Text style={[styles.shortcutLabel, { color: colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', gap: SPACING.md },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  shortcut: {
    flexBasis: '30%',
    flexGrow: 1,
    minWidth: 85,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 6,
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
