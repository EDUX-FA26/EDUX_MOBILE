import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { LearningApi } from '../../../services/api/learning.service';
import { SubjectApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentStudyPlannerScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [generating, setGenerating] = useState(false);

  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'student-planner', currentTenant?.schoolId],
    queryFn: () => SubjectApi.list({ limit: 50 }),
  });

  const planQuery = useQuery({
    queryKey: ['learning', 'study-plan', currentTenant?.schoolId, selectedSubjectId],
    queryFn: () => LearningApi.getActiveStudyPlan(selectedSubjectId || undefined),
  });

  const reviewTopicsQuery = useQuery({
    queryKey: ['learning', 'review-topics', currentTenant?.schoolId, selectedSubjectId],
    queryFn: () => LearningApi.getReviewTopics(selectedSubjectId || undefined),
  });

  const plan = planQuery.data?.data || planQuery.data || null;
  const planId = plan?.id ? String(plan.id) : '';

  const insightsQuery = useQuery({
    queryKey: ['learning', 'ai-insights', currentTenant?.schoolId, planId],
    queryFn: () => LearningApi.getStudyPlanAiInsights(planId),
    enabled: Boolean(planId),
  });

  if (planQuery.isLoading) return <LoadingView />;

  const subjects: Array<Record<string, unknown>> =
    subjectsQuery.data?.data?.subjects || subjectsQuery.data?.data || [];
  const days: Array<Record<string, unknown>> = Array.isArray(plan?.days) ? plan.days : [];
  const reviewTopics: Array<Record<string, unknown>> =
    reviewTopicsQuery.data?.data || [];

  const handleGenerate = async (force = false) => {
    const sid = selectedSubjectId || String(subjects[0]?.id || '');
    if (!sid) {
      Alert.alert(t.common.errorGeneric, 'Vui lòng chọn môn học để tạo lộ trình.');
      return;
    }
    setGenerating(true);
    try {
      await LearningApi.generateStudyPlan(sid, force);
      await queryClient.invalidateQueries({ queryKey: ['learning', 'study-plan'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ScreenContainer refreshing={planQuery.isRefetching} onRefresh={() => planQuery.refetch()}>
      <AppHeader title={t.student.studyPlanner} showBack />

      {subjects.length > 0 ? (
        <ChipBar
          selectedKey={selectedSubjectId || String(subjects[0]?.id || '')}
          onSelect={setSelectedSubjectId}
          items={subjects.map((s) => ({ key: String(s.id), label: String(s.code || s.name) }))}
        />
      ) : null}

      {planQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(planQuery.error)} onRetry={() => planQuery.refetch()} />
      ) : null}

      <Card highlighted>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Sparkles size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
              {t.student.studyDaysTitle}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              {plan?.subject_name ? String(plan.subject_name) : 'Personalized by EDUTRACK AI'}
            </Text>
          </View>
        </View>
        <Button
          label={plan ? t.student.regeneratePlan : t.student.generatePlan}
          loading={generating}
          onPress={() => handleGenerate(Boolean(plan))}
        />
      </Card>

      {insightsQuery.data?.data ? (
        <Card>
          <Badge label="AI Insights" tone="ai" />
          <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
            {String(
              insightsQuery.data.data.summary ||
                insightsQuery.data.data.explanation ||
                JSON.stringify(insightsQuery.data.data)
            )}
          </Text>
        </Card>
      ) : null}

      {Array.isArray(reviewTopics) && reviewTopics.length > 0 ? (
        <Card>
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
            Topics to Review
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {reviewTopics.map((rt, i) => (
              <Badge key={i} label={String(rt.name || rt.topic_name || rt)} tone="warning" />
            ))}
          </View>
        </Card>
      ) : null}

      {days.length === 0 ? (
        <EmptyView title="Chưa có lộ trình 7 ngày cho môn này" />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {days.map((day, idx) => {
            const isLocked = Boolean(day.is_locked || day.locked);
            return (
              <Pressable
                key={String(day.id)}
                disabled={isLocked}
                onPress={() => router.push(`/(student)/learning/study-day/${day.id}` as never)}
              >
                <Card style={{ opacity: isLocked ? 0.6 : 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                    <Badge label={`Day ${String(day.day_number ?? idx + 1)}`} tone="primary" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                        {String(day.topic_name || day.title || `Ngày ${idx + 1}`)}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {String(day.status || (isLocked ? 'locked' : 'ready'))}
                      </Text>
                    </View>
                    {!isLocked ? <ChevronRight size={18} color={colors.textMuted} /> : null}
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
