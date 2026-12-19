import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ChipBar } from '../../../components/ui/Primitives';
import { WorkspaceScreen, ItemCard, PageNavigator, useCopy } from '../../../components/ui/WorkspaceScreen';
import { EmptyView } from '../../../components/ui/StateViews';
import { LearningApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAuthStore } from '../../../store/authStore';

export default function Results() {
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const school = useSchoolStore(s => s.currentTenant?.schoolId);
  const user = useAuthStore(s => s.user?.id);
  const copy = useCopy();
  const [tab, select] = useState('profile');
  const [page, setPage] = useState(1);
  const sections = [
    { key: 'profile', label: copy('Kết quả', 'Results'), load: () => LearningApi.getProfile(subjectId) },
    { key: 'topics', label: copy('Chủ đề', 'Topics'), load: () => LearningApi.getTopicPerformance(subjectId) },
    { key: 'preview', label: copy('Lịch đề xuất', 'Suggested plan'), load: () => LearningApi.getStudyPlanPreview(subjectId) },
    { key: 'mistakes', label: copy('Câu sai', 'Mistakes'), load: () => LearningApi.getStudyPlanMistakes(subjectId) },
    { key: 'history', label: copy('Hoạt động', 'Activity'), load: () => LearningApi.getActivityHistory({ subjectId, page, limit: 15 }) },
  ];
  const section = sections.find(s => s.key === tab)!;
  const query = useQuery({
    queryKey: ['learning', school, user, subjectId, tab, page],
    queryFn: section.load, enabled: Boolean(subjectId && school),
  });
  const data = query.data?.data;
  const raw = tab === 'history' ? data : tab === 'preview' ? data?.days : data?.topics;
  const rows: Record<string, unknown>[] = Array.isArray(raw) ? raw : [];
  return <WorkspaceScreen title={copy('Tiến độ học tập', 'Learning progress')} query={query}
    toolbar={<ChipBar items={sections} selectedKey={tab} onSelect={key => { select(key); setPage(1); }} />}>
    {tab === 'profile' && data ? <>
      <ItemCard title={data.subject?.name} detail={copy('Bài đã chấm', 'Graded assignments') + ' · ' + (data.assignments?.gradedCount ?? 0)} />
      <ItemCard title={copy('Ôn thẻ', 'Flashcard practice')} detail={[
        copy('Đúng', 'Correct') + ' ' + (data.flashcardTests?.correctAnswers ?? 0) + '/' + (data.flashcardTests?.totalAnswers ?? 0),
        copy('Đến hạn', 'Due') + ' ' + (data.dueFlashcards?.length ?? 0),
      ].join(' · ')} />
      {Array.isArray(data.assignments?.items) && data.assignments.items.map((a: Record<string, unknown>) =>
        <ItemCard key={String(a.assignmentId)} title={String(a.title)} detail={String(a.earnedScore ?? '—') + ' / ' + String(a.maxScore ?? '—')} />)}
    </> : null}
    {tab !== 'profile' && query.isSuccess && !rows.length ? <EmptyView title={copy('Chưa có dữ liệu', 'No records yet')} /> : null}
    {rows.map((r,i) => {
      const title = String(r.topicName ?? r.deck_title ?? r.subject_name ?? r.activity ?? section.label);
      const detail = tab === 'topics' ? copy('Độ chính xác', 'Accuracy') + ' · ' + (r.accuracyPercent == null ? '—' : r.accuracyPercent + '%')
        : tab === 'history' ? [r.activity_date, r.activity_type].filter(Boolean).join(' · ')
        : tab === 'preview' ? [copy('Ngày ', 'Day ') + (r.day ?? i+1), r.activity, r.reason].filter(Boolean).join(' · ')
        : (Array.isArray(r.flashcards) ? r.flashcards.map(c => c.question).join('\n') : '');
      return <ItemCard key={String(r.id ?? r.day ?? r.topicId ?? i)} title={title} detail={detail} />;
    })}
    {tab === 'history' ? <PageNavigator page={page} count={query.data?.pagination?.totalPages ?? 1} onChange={setPage} /> : null}
  </WorkspaceScreen>;
}
