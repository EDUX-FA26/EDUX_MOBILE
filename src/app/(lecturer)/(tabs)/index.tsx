import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Layers, PlusCircle, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, SectionTitle } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { DashboardApi } from '../../../services/api/dashboard.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { ApiErrorView } from '../../../components/ui/WorkspaceScreen';
import { SPACING } from '../../../theme/tokens';

export default function LecturerDashboardScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const vi = language === 'vi';

  const dashQuery = useQuery({
    queryKey: ['dashboard', 'lecturer', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboard(),
  });

  const notifQuery = useQuery({
    queryKey: ['dashboard', 'notifications', currentTenant?.schoolId],
    queryFn: () => DashboardApi.getDashboardNotifications(),
  });

    if (dashQuery.isLoading) return <LoadingView />;

  const dashData = dashQuery.data?.data || dashQuery.data || {};
  const stats = dashData?.statistics || {};
  const recentSubs = Array.isArray(dashData?.recentSubmissions) ? dashData.recentSubmissions : [];
  const unreadCount = Number(notifQuery.data?.data?.unreadCount ?? notifQuery.data?.unreadCount ?? 0);

  return (
    <ScreenContainer
      
      onRefresh={() => {
        dashQuery.refetch();
        notifQuery.refetch();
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
        <ApiErrorView error={dashQuery.error} onRetry={() => void dashQuery.refetch()} />
      ) : null}

      <View style={styles.grid}>
        <StatTile label={t.lecturer.tabClasses} value={stats.totalClasses ?? '—'} />
        <StatTile
          label={t.lecturer.needGrading}
          value={stats.pendingSubmissions ?? '—'}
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
              {vi ? 'Theo dõi tình hình lớp và kết quả đối chiếu AI' : 'Review class health and AI audit results'}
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
      {!dashQuery.isSuccess ? null : recentSubs.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {recentSubs.slice(0, 6).map((sub: Record<string, unknown>) => (
            <Pressable
              key={String(sub.id)}
              onPress={() =>
                router.push({
                  pathname: `/(lecturer)/grading/${sub.id}`,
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
                  <Badge label={sub.status === 'late' ? (vi ? 'Nộp muộn' : 'Late') : sub.status === 'resubmitted' ? (vi ? 'Đã nộp lại' : 'Resubmitted') : (vi ? 'Đã nộp' : 'Submitted')} tone="warning" />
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
