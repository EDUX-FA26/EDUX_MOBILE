import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RotateCw } from 'lucide-react-native';
import { ScreenContainer } from '../../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../../components/ui/StateViews';
import { FlashcardApi, ReviewRating } from '../../../../services/api/learning.service';
import { useSchoolStore } from '../../../../store/schoolStore';
import { useAppTheme } from '../../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../../config/api';
import { SPACING } from '../../../../theme/tokens';

export default function StudentFlashcardStudyScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);

  const studyQuery = useQuery({
    queryKey: ['flashcards', 'study', currentTenant?.schoolId, deckId],
    queryFn: () => FlashcardApi.getStudyQueue(deckId),
    enabled: Boolean(deckId),
  });

  if (studyQuery.isLoading) return <LoadingView />;

  const raw = studyQuery.data?.data?.cards || studyQuery.data?.data || [];
  const cards: Array<Record<string, unknown>> = Array.isArray(raw) ? raw : [];
  const card = cards[index];

  const handleRate = async (rating: ReviewRating) => {
    if (!card?.id || submitting) return;
    setSubmitting(true);
    try {
      await FlashcardApi.submitReview(String(card.id), rating);
      if (index + 1 < cards.length) {
        setIndex((i) => i + 1);
        setFlipped(false);
      } else {
        await FlashcardApi.completeDeck(deckId).catch(() => {});
        await queryClient.invalidateQueries({ queryKey: ['learning', 'streak'] });
        setFinished(true);
      }
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (finished) {
    return (
      <ScreenContainer>
        <AppHeader title="Study Complete" showBack />
        <Card highlighted>
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 16 }}>
            <CheckCircle2 size={44} color={colors.success} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text }}>
              Hoàn thành phiên học!
            </Text>
            <Button label="Quay lại" onPress={() => router.back()} />
          </View>
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title="Study Session"
        subtitle={cards.length > 0 ? `${index + 1} / ${cards.length}` : undefined}
        showBack
      />

      {!card ? (
        <EmptyView title="Không có thẻ cần ôn tập lúc này" />
      ) : (
        <View style={{ gap: SPACING.md }}>
          <Pressable onPress={() => setFlipped((f) => !f)}>
            <Card highlighted style={styles.flashcard}>
              <Badge label={flipped ? 'Answer' : 'Question'} tone={flipped ? 'success' : 'primary'} />
              <Text style={[styles.cardText, { color: colors.text }]}>
                {flipped ? String(card.answer || '') : String(card.question || '')}
              </Text>
              {flipped && card.explanation ? (
                <Text style={{ fontSize: 13, color: colors.textMuted, textAlign: 'center' }}>
                  {String(card.explanation)}
                </Text>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                <RotateCw size={14} color={colors.textMuted} />
                <Text style={{ fontSize: 12, color: colors.textMuted }}>Chạm để lật thẻ</Text>
              </View>
            </Card>
          </Pressable>

          {flipped ? (
            <View style={styles.ratingRow}>
              <Button label="Again" variant="danger" style={styles.rateBtn} loading={submitting} onPress={() => handleRate('again')} />
              <Button label="Hard" variant="outline" style={styles.rateBtn} loading={submitting} onPress={() => handleRate('hard')} />
              <Button label="Good" variant="secondary" style={styles.rateBtn} loading={submitting} onPress={() => handleRate('good')} />
              <Button label="Easy" variant="primary" style={styles.rateBtn} loading={submitting} onPress={() => handleRate('easy')} />
            </View>
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flashcard: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  cardText: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 26,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 6,
  },
  rateBtn: {
    flex: 1,
    paddingHorizontal: 6,
  },
});
