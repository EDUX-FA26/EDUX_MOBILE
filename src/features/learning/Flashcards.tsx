import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, InputField } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { FlashcardApi, type ReviewRating } from '../../services/api/learning.service';
import { useSchoolStore } from '../../store/schoolStore';

type Deck = { id: string; title: string; description?: string; subject_name?: string };
type Question = { id: string; question: string; answer?: string; options?: (string | { text?: string; label?: string; value?: string })[] };
type Test = { test_id: string; deck_title: string; status: string; questions: Question[] };

export function FlashcardDecks() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const decks = useQuery({ queryKey: ['flashcards', schoolId], queryFn: async () => (await FlashcardApi.getDecks({ limit: 100 })).data as Deck[] });
  return <WorkspaceScreen title={copy('Bộ thẻ học', 'Flashcard decks')} query={decks}>
    <ItemList records={decks.data ?? []} render={deck => <ItemCard key={deck.id} title={deck.title} detail={deck.subject_name || deck.description}>
      <Button label={copy('Ôn tập', 'Review')} onPress={() => router.push(`/(student)/flashcards/${deck.id}` as never)} />
    </ItemCard>} />
  </WorkspaceScreen>;
}

export function FlashcardDeck() {
  const { deckId } = useLocalSearchParams<{ deckId: string }>();
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const client = useQueryClient();
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [revealedId, reveal] = useState<string>();
  const queue = useQuery({ queryKey: ['flashcard-study', schoolId, deckId],
    queryFn: async () => (await FlashcardApi.getStudyQueue(deckId)).data as { cards: Question[] }, enabled: Boolean(deckId) });
  const complete = useMutation({ mutationFn: () => FlashcardApi.completeDeck(deckId), onSuccess: () => {
    void client.invalidateQueries({ queryKey: ['flashcards', schoolId] });
    void client.invalidateQueries({ queryKey: ['learning', 'streak'] });
  } });
  const review = useMutation({ mutationFn: ({ id, rating }: { id: string; rating: ReviewRating }) => FlashcardApi.submitReview(id, rating),
    onSuccess: (_, { id }) => { reveal(undefined); setReviewed(value => [...value, id]); } });
  const start = useMutation({ mutationFn: () => FlashcardApi.createTest(deckId),
    onSuccess: res => router.push(`/(student)/flashcards/test/${res.data.test_id}` as never) });
  const cards = queue.data?.cards ?? [];
  const card = cards.find(current => !reviewed.includes(current.id));
  const revealed = Boolean(card && revealedId === card.id);
  const ratings: [ReviewRating, string][] = [
    ['again', copy('Ôn lại','Again')], ['hard',copy('Khó','Hard')], ['good',copy('Nhớ','Good')], ['easy',copy('Dễ','Easy')],
  ];
  return <WorkspaceScreen title={copy('Ôn thẻ', 'Review cards')} query={queue}>
    <MutationError error={review.error || complete.error || start.error} />
    {card ? <ItemCard title={card.question} detail={revealed ? card.answer : undefined}>
      {revealed ? ratings.map(([rating, label]) => <Button key={rating} label={label} variant="secondary" disabled={review.isPending}
        onPress={() => review.mutate({ id: card.id, rating })} />) :
        <Button label={copy('Lật thẻ', 'Reveal answer')} onPress={() => reveal(card.id)} />}
    </ItemCard> : <ItemCard title={copy('Đã xem hết thẻ trong lượt này', 'You reached the end of this queue')}>
      {reviewed.length > 0 && !complete.isSuccess ? <Button label={copy('Hoàn tất lượt học','Complete review')}
        loading={complete.isPending} onPress={() => complete.mutate()} /> : null}
    </ItemCard>}
    <Button label={copy('Bắt đầu kiểm tra', 'Start test')} variant="secondary" loading={start.isPending} onPress={() => start.mutate()} />
  </WorkspaceScreen>;
}

export function FlashcardTest() {
  const { testId } = useLocalSearchParams<{ testId: string }>();
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const test = useQuery({ queryKey: ['flashcard-test', schoolId, testId],
    queryFn: async () => (await FlashcardApi.getTest(testId)).data as Test, enabled: Boolean(testId) });
  const questions = test.data?.questions ?? [];
  const client = useQueryClient();
  const submit = useMutation({ mutationFn: () => FlashcardApi.submitTest(testId,
    questions.map(q => ({ flashcard_id: q.id, answer: answers[q.id] ?? '' }))),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['learning'] }); void client.invalidateQueries({ queryKey: ['flashcard-test', schoolId, testId] }); },
  });
  const finished = test.data?.status === 'submitted' || submit.isSuccess;
  const result = useQuery({ queryKey: ['flashcard-test-result', schoolId, testId],
    queryFn: async () => (await FlashcardApi.getTestResult(testId)).data, enabled: Boolean(finished) });
  return <WorkspaceScreen title={test.data?.deck_title || copy('Kiểm tra thẻ học','Flashcard test')} query={test}>
    <MutationError error={submit.error || result.error} />
    {finished ? <ItemCard title={copy('Kết quả','Result')} detail={result.data ? String(result.data.score ?? '—') + ' · ' + String(result.data.percentage ?? '—') + '%' : undefined} /> : <>
      {questions.map(q => <ItemCard key={q.id} title={q.question}>
        {Array.isArray(q.options) && q.options.length ? q.options.map((option, i) => {
          const answer = typeof option === 'string' ? option : option.text ?? option.label ?? option.value ?? '';
          return <Button key={i} label={answer} multilineLabel disabled={submit.isPending || !answer}
            variant={answers[q.id] === answer ? 'primary' : 'secondary'} onPress={() => setAnswers(value => ({ ...value, [q.id]: answer }))} />;
        }) : <InputField value={answers[q.id] ?? ''} placeholder={copy('Nhập câu trả lời','Your answer')}
          onChangeText={text => setAnswers(previous => ({ ...previous, [q.id]: text }))} />}
      </ItemCard>)}
      <Button label={copy('Nộp bài','Submit test')} disabled={!questions.length || questions.some(q => !answers[q.id])} loading={submit.isPending} onPress={() => submit.mutate()} />
    </>}
  </WorkspaceScreen>;
}
