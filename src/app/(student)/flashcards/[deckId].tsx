import { useCopy } from '../../../components/ui/WorkspaceScreen';
import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { FlashcardApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentFlashcardDeckDetailScreen() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const copy = useCopy();

  const start = useMutation({
    mutationFn: () => FlashcardApi.createTest(deckId),
    onSuccess: res => router.push(('/(student)/flashcards/test/' + res.data.test_id) as never),
  });
  const deckQuery = useQuery({
    queryKey: ['flashcards', 'deck', currentTenant?.schoolId, deckId],
    queryFn: () => FlashcardApi.getDeckById(deckId),
    enabled: Boolean(deckId),
  });

  const statsQuery = useQuery({
    queryKey: ['flashcards', 'stats', currentTenant?.schoolId, deckId],
    queryFn: () => FlashcardApi.getReviewStats(deckId),
    enabled: Boolean(deckId),
  });

  if (deckQuery.isLoading) return <LoadingView />;

  const deck = deckQuery.data?.data || deckQuery.data || {};
  const stats = statsQuery.data?.data || statsQuery.data || {};
  const cards = Array.isArray(deck.cards) ? deck.cards : [];

  return (
    <ScreenContainer
      refreshing={deckQuery.isRefetching}
      onRefresh={() => {
        deckQuery.refetch();
        statsQuery.refetch();
      }}
    >
      {start.isError ? <ErrorView message={extractApiErrorMessage(start.error)} onRetry={() => start.mutate()} /> : null}
      <AppHeader title={String(deck.title || 'Flashcard Deck')} showBack />

      {deckQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(deckQuery.error)} onRetry={() => deckQuery.refetch()} />
      ) : null}

      <Card highlighted>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
          {String(deck.title || '')}
        </Text>
        {deck.description ? (
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>{String(deck.description)}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', gap: SPACING.sm, marginTop: 4 }}>
          <Button
            label={copy('Ôn thẻ', 'Study (SRS)')}
            style={{ flex: 1 }}
            icon={<BookOpen size={16} color="#FFFFFF" />}
            onPress={() => router.push(`/(student)/flashcards/study/${deckId}` as never)}
          />
          <Button
            label={copy('Kiểm tra', 'Take Test')}
            variant="secondary"
            style={{ flex: 1 }}
            icon={<ClipboardCheck size={16} color={colors.primaryDark} />}
            disabled={!deckQuery.isSuccess} loading={start.isPending} onPress={() => start.mutate()}
          />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: SPACING.md }}>
        <StatTile label={copy('Tổng số thẻ', 'Total Cards')} value={stats.total_cards ?? stats.total ?? cards.length} />
        <StatTile label={copy('Đã ôn', 'Reviewed')} value={stats.reviewed_cards ?? stats.mastered ?? stats.reviewed ?? 0} accent={colors.success} />
      </View>
    </ScreenContainer>
  );
}
