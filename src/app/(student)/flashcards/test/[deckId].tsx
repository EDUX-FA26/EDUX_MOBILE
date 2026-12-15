import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../../components/ui/Primitives';
import { LoadingView } from '../../../../components/ui/StateViews';
import { FlashcardApi } from '../../../../services/api/learning.service';
import { useAppTheme } from '../../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../../config/api';
import { SPACING } from '../../../../theme/tokens';

export default function StudentFlashcardTestScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();

  const [loading, setLoading] = useState(true);
  const [testId, setTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Array<Record<string, unknown>>>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    FlashcardApi.createTest(deckId)
      .then((res) => {
        if (!active) return;
        const d = res?.data || res;
        setTestId(String(d.test_id || d.id));
        setQuestions(Array.isArray(d.questions) ? d.questions : []);
      })
      .catch((err) => {
        if (!active) return;
        Alert.alert('Flashcard Test', extractApiErrorMessage(err), [
          { text: 'OK', onPress: () => router.back() },
        ]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [deckId]);

  if (loading) return <LoadingView />;

  const handleSubmit = async () => {
    if (!testId) return;
    setSubmitting(true);
    try {
      const payload = questions.map((q) => ({
        flashcard_id: String(q.id),
        answer: answers[String(q.id)] || '',
      }));
      const res = await FlashcardApi.submitTest(testId, payload);
      setResult(res?.data || res);
      await queryClient.invalidateQueries({ queryKey: ['learning', 'streak'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <ScreenContainer>
        <AppHeader title="Test Result" showBack />
        <Card highlighted>
          <Text style={{ fontSize: 28, fontWeight: '900', color: colors.primary }}>
            {String(result.score ?? 0)} / 10 ({String(result.percentage ?? 0)}%)
          </Text>
          <Text style={{ fontSize: 14, color: colors.textSecondary }}>
            Correct: {String(result.correct ?? 0)} / {String(result.total_questions ?? questions.length)}
          </Text>
          {result.passed_streak ? (
            <Badge label="Streak +1!" tone="success" />
          ) : (
            <Badge label="Need >=50% for Streak" tone="warning" />
          )}
          <Button label="Done" onPress={() => router.back()} />
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title="Flashcard Test"
        subtitle={`${Object.keys(answers).length} / ${questions.length} answered`}
        showBack
      />
      <View style={{ gap: SPACING.md }}>
        {questions.map((q, idx) => {
          const qid = String(q.id);
          const opts = Array.isArray(q.options) ? q.options : [];
          return (
            <Card key={qid}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                {idx + 1}. {String(q.question || '')}
              </Text>
              <View style={{ gap: 6 }}>
                {opts.map((opt: unknown, oIdx: number) => {
                  const optStr = String(opt);
                  const selected = answers[qid] === optStr;
                  return (
                    <Pressable
                      key={oIdx}
                      onPress={() => setAnswers((prev) => ({ ...prev, [qid]: optStr }))}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                        backgroundColor: selected ? colors.primarySoft : colors.surface,
                      }}
                    >
                      <Text style={{ color: selected ? colors.primaryDark : colors.text, fontWeight: '600' }}>
                        {optStr}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          );
        })}
        <Button label="Submit Test" loading={submitting} onPress={handleSubmit} />
      </View>
    </ScreenContainer>
  );
}
