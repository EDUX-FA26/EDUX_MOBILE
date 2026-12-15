import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../../components/ui/Primitives';
import { LoadingView } from '../../../../components/ui/StateViews';
import { LearningApi } from '../../../../services/api/learning.service';
import { useSchoolStore } from '../../../../store/schoolStore';
import { useAppTheme } from '../../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../../config/api';
import { SPACING } from '../../../../theme/tokens';

export default function StudentStudyDayScreen() {
  const { planDayId } = useLocalSearchParams<{ planDayId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();

  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const dayQuery = useQuery({
    queryKey: ['learning', 'study-day', currentTenant?.schoolId, planDayId],
    queryFn: () => LearningApi.getStudyPlanDay(planDayId),
    enabled: Boolean(planDayId),
  });

  const day = dayQuery.data?.data || dayQuery.data || {};
  const isCompleted = day.status === 'completed' || day.status === 'submitted';

  const resultQuery = useQuery({
    queryKey: ['learning', 'study-day-result', currentTenant?.schoolId, planDayId],
    queryFn: () => LearningApi.getStudyPlanDayResult(planDayId),
    enabled: Boolean(planDayId) && isCompleted,
  });

  const feedbackQuery = useQuery({
    queryKey: ['learning', 'study-day-feedback', currentTenant?.schoolId, planDayId],
    queryFn: () => LearningApi.getStudyPlanDayAiFeedback(planDayId),
    enabled: Boolean(planDayId) && isCompleted,
  });

  if (dayQuery.isLoading) return <LoadingView />;

  const questions: Array<Record<string, unknown>> = Array.isArray(day.questions) ? day.questions : [];

  const handleGenerateQuestions = async () => {
    setBusy('generate');
    try {
      await LearningApi.generateStudyPlanDay(planDayId);
      await queryClient.invalidateQueries({ queryKey: ['learning', 'study-day'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = async () => {
    if (questions.length === 0) return;
    setBusy('submit');
    try {
      const payload = questions.map((q) => ({
        questionId: String(q.id),
        selectedAnswer: answers[String(q.id)] || 'NONE',
      }));
      await LearningApi.submitStudyPlanDay(planDayId, payload);
      await queryClient.invalidateQueries({ queryKey: ['learning'] });
      Alert.alert('EDUTRACK', 'Đã nộp bài ngày học!');
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const resultData = resultQuery.data?.data || resultQuery.data;
  const aiFeedback = feedbackQuery.data?.data || feedbackQuery.data;

  return (
    <ScreenContainer>
      <AppHeader
        title={String(day.topic_name || day.title || 'Study Day')}
        showBack
      />

      {isCompleted && resultData ? (
        <Card highlighted>
          <Badge label="Completed" tone="success" />
          <Text style={{ fontSize: 22, fontWeight: '900', color: colors.primary }}>
            Score: {String(resultData.score ?? 0)} / {String(resultData.total ?? questions.length)}
          </Text>
          {aiFeedback ? (
            <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
              {String(aiFeedback.feedback || aiFeedback.summary || JSON.stringify(aiFeedback))}
            </Text>
          ) : null}
        </Card>
      ) : null}

      {questions.length === 0 ? (
        <Card>
          <Text style={{ fontSize: 14, color: colors.textSecondary }}>
            Chưa có câu hỏi luyện tập cho ngày này.
          </Text>
          <Button
            label="Tạo câu hỏi AI"
            icon={<Sparkles size={16} color="#FFFFFF" />}
            loading={busy === 'generate'}
            onPress={handleGenerateQuestions}
          />
        </Card>
      ) : (
        <View style={{ gap: SPACING.md }}>
          {questions.map((q, idx) => {
            const qid = String(q.id);
            const opts = [
              { key: 'A' as const, text: q.option_a || q.optionA },
              { key: 'B' as const, text: q.option_b || q.optionB },
              { key: 'C' as const, text: q.option_c || q.optionC },
              { key: 'D' as const, text: q.option_d || q.optionD },
            ].filter((o) => o.text);
            return (
              <Card key={qid}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  {idx + 1}. {String(q.question || q.content || '')}
                </Text>
                {opts.map((opt) => {
                  const selected = answers[qid] === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      disabled={isCompleted}
                      onPress={() => setAnswers((prev) => ({ ...prev, [qid]: opt.key }))}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                        backgroundColor: selected ? colors.primarySoft : colors.surface,
                      }}
                    >
                      <Text style={{ color: selected ? colors.primaryDark : colors.text, fontWeight: '600' }}>
                        {opt.key}. {String(opt.text)}
                      </Text>
                    </Pressable>
                  );
                })}
              </Card>
            );
          })}
          {!isCompleted ? (
            <Button label="Nộp bài" loading={busy === 'submit'} onPress={handleSubmit} />
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
}
