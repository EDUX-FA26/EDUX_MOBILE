import { identifiedRows } from '../../../utils/identifiedRows';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { LearningApi } from '../../../services/api/learning.service';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentStudyPlannerScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const params = useLocalSearchParams<{ subjectId?: string }>();
  const [selectedSubjectId, setSelectedSubjectId] = useState(params.subjectId ?? '');
  const [generating, setGenerating] = useState(false);

  const subjectsQuery = useQuery({
    queryKey: ['student', currentTenant?.schoolId, 'enrolled-subjects'],
    queryFn: async () => {
      const { data } = await ClassApi.getMyClasses();
      const rows = data?.classes ?? data;
      return identifiedRows(Array.isArray(rows) ? rows.map(row => ({
        id: row.subject_id ?? row.subject?.id,
        code: row.subject_code ?? row.subject?.code,
        name: row.subject_name ?? row.subject?.name,
      })) : []);
    },
  });
  const subjects = subjectsQuery.data ?? [];
  const subjectId = subjects.find(s => s.id === selectedSubjectId)?.id ?? subjects[0]?.id ?? '';

  const planQuery = useQuery({
    queryKey: ['learning', 'study-plan', currentTenant?.schoolId, subjectId],
    enabled: Boolean(subjectId),
    queryFn: () => LearningApi.getActiveStudyPlan(subjectId),
  });

  const reviewTopicsQuery = useQuery({
    queryKey: ['learning', 'review-topics', currentTenant?.schoolId, subjectId],
    enabled: Boolean(subjectId),
    queryFn: () => LearningApi.getReviewTopics(subjectId),
  });

  const plan = planQuery.data?.data ?? null;
  const planId = String(plan?.planId ?? plan?.id ?? '');

  const insightsQuery = useQuery({
    queryKey: ['learning', 'ai-insights', currentTenant?.schoolId, planId],
    queryFn: () => LearningApi.getStudyPlanAiInsights(planId),
    enabled: Boolean(planId),
  });

  if (subjectsQuery.isLoading || planQuery.isLoading) return <LoadingView />;

  const days = identifiedRows(plan?.days, 'planDayId');
  const reviewTopics: Array<Record<string, unknown>> =
    reviewTopicsQuery.data?.data || [];

  const handleGenerate = async (force = false) => {
    const sid = subjectId;
    if (!sid) {
      Alert.alert(t.common.errorGeneric, language === 'vi' ? 'Vui lòng chọn môn học để tạo lộ trình.' : 'Choose a subject to create a plan.');
      return;
    }
    setGenerating(true);
    try {
      await LearningApi.generateStudyPlan(sid, force);
      setSelectedSubjectId(sid);
      await queryClient.invalidateQueries({ queryKey: ['learning', 'study-plan'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ScreenContainer refreshing={planQuery.isRefetching} onRefresh={() => { void subjectsQuery.refetch(); if (subjectId) { void planQuery.refetch(); void reviewTopicsQuery.refetch(); } }}>
      <AppHeader title={t.student.studyPlanner} showBack />

      {subjectsQuery.isError ? <ErrorView message={extractApiErrorMessage(subjectsQuery.error)} onRetry={() => subjectsQuery.refetch()} /> : null}
      {subjects.length > 0 ? (
        <ChipBar
          selectedKey={subjectId}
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
              {String(subjects.find(s => s.id === subjectId)?.name ?? t.student.studyPlanner)}
            </Text>
          </View>
        </View>
        <Button
          label={plan ? t.student.regeneratePlan : t.student.generatePlan}
          loading={generating}
          disabled={!subjectId || planQuery.isError}
          onPress={() => handleGenerate(Boolean(plan))}
        />
      </Card>

      {subjectId ? <Button variant="secondary" label={language === 'vi' ? 'Kết quả và lịch sử học tập' : 'Results and learning history'}
        onPress={() => router.push({ pathname: '/(student)/learning/results', params: { subjectId } } as never)} /> : null}

      {reviewTopicsQuery.isError ? <ErrorView message={extractApiErrorMessage(reviewTopicsQuery.error)} onRetry={() => reviewTopicsQuery.refetch()} /> : null}
      {insightsQuery.isError ? <ErrorView message={extractApiErrorMessage(insightsQuery.error)} onRetry={() => insightsQuery.refetch()} /> : null}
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
            {language === 'vi' ? 'Chủ đề cần ôn' : 'Topics to review'}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {reviewTopics.map((rt, i) => (
              <Badge key={i} label={String(rt.topicName || rt.name || rt.topic_name || '—')} tone="warning" />
            ))}
          </View>
        </Card>
      ) : null}

      {planQuery.isError || subjectsQuery.isError ? null : days.length === 0 ? (
        <EmptyView title={language === 'vi' ? 'Chưa có lộ trình 7 ngày cho môn này' : 'No seven-day plan yet'} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {days.map((day, idx) => {
            const isLocked = Boolean(day.isLocked || day.is_locked || day.locked || (!day.isCompleted && day.contentStatus === 'unavailable'));
            const number = day.day ?? day.day_number ?? idx + 1;
            return (
              <Pressable
                key={String(day.id)}
                disabled={isLocked}
                onPress={() => router.push(`/(student)/learning/study-day/${day.id}` as never)}
              >
                <Card style={{ opacity: isLocked ? 0.6 : 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                    <Badge label={`${language === 'vi' ? 'Ngày' : 'Day'} ${String(number)}`} tone="primary" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                        {String(day.topicName || day.topic_name || day.title || day.activity || number)}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {String(day.isCompleted ? (language === 'vi' ? 'Đã hoàn thành' : 'Completed') : isLocked ? (language === 'vi' ? 'Đã khóa' : 'Locked') : day.status || day.contentStatus || 'ready')}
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
