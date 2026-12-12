import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, ChipBar } from '../../components/ui/Primitives';
import { EmptyView } from '../../components/ui/StateViews';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { ClassApi } from '../../services/api/studentAcademic.service';
import { LearningApi } from '../../services/api/learning.service';
import { useSchoolStore } from '../../store/schoolStore';

type PlanDay = { planDayId: string; day: number; topicName?: string; reason?: string; submission?: { scorePercent: number } };
type Answer = 'A' | 'B' | 'C' | 'D';
type Question = { id: string; question: string; options: Partial<Record<Answer, string>> };
const answerKeys: Answer[] = ['A', 'B', 'C', 'D'];

export function StudyPlanner() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const [chosen, setChosen] = useState('');
  const classes = useQuery({ queryKey: ['study-plan', schoolId, 'classes'], queryFn: () => ClassApi.getMyClasses() });
  const groups = classes.data?.data?.classes ?? classes.data?.data ?? [];
  const unique = new Map<string, string>();
  if (Array.isArray(groups)) {
    for (const row of groups) {
      const id = row.subject_id ?? row.subject?.id;
      if (id) unique.set(String(id), String(row.subject_name ?? row.subject?.name ?? row.subject_code ?? id));
    }
  }
  const subjects = Array.from(unique, ([key, label]) => ({ key, label }));
  const subject = unique.has(chosen) ? chosen : subjects[0]?.key;
  const plan = useQuery({ queryKey: ['study-plan', schoolId, subject], queryFn: () => LearningApi.getActiveStudyPlan(subject), enabled: Boolean(subject) });
  const generate = useMutation({ mutationFn: () => LearningApi.generateStudyPlan(subject!), onSuccess: () => plan.refetch() });
  const planId: string | undefined = plan.data?.data?.planId;
  const insights = useQuery({
    queryKey: ['study-plan-insights', schoolId, planId],
    queryFn: () => LearningApi.getStudyPlanAiInsights(planId!),
    enabled: false,
  });
  const days: PlanDay[] = plan.data?.data?.days ?? [];
  return <WorkspaceScreen title={copy('Lộ trình học', 'Study planner')} query={classes}>
    {!subject ? <EmptyView title={copy('Chưa có môn học', 'No enrolled subjects')} /> : <>
      <ChipBar items={subjects} selectedKey={subject} onSelect={setChosen} />
      <MutationError error={plan.error || generate.error || insights.error} />
      {!plan.isFetching && !plan.isError && !days.length ? <Button label={copy('Tạo lộ trình 7 ngày', 'Generate 7-day plan')}
        loading={generate.isPending} onPress={() => generate.mutate()} /> : null}
      {planId ? <Button label={copy('Xem hướng dẫn AI', 'Get AI guidance')} variant="secondary"
        loading={insights.isFetching} onPress={() => void insights.refetch()} /> : null}
      {insights.data?.data?.summary ? <ItemCard title={copy('Hướng dẫn tuần này', 'This week’s guidance')}
        detail={insights.data.data.summary} /> : null}
      {days.map(day => <ItemCard key={day.planDayId}
        title={copy('Ngày ', 'Day ') + day.day + (day.topicName ? ' · ' + day.topicName : '')}
        detail={day.submission ? copy('Điểm ', 'Score ') + day.submission.scorePercent + '%' : day.reason}>
        <Button label={copy('Mở bài luyện tập', 'Open practice')} variant="outline"
          onPress={() => router.push(`/(student)/learning/day/${day.planDayId}` as never)} />
      </ItemCard>)}
    </>}
  </WorkspaceScreen>;
}

export function StudyPlannerDay() {
  const copy = useCopy();
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const client = useQueryClient();
  const [selected, setSelected] = useState<Record<string, Answer>>({});
  const day = useQuery({ queryKey: ['study-plan', schoolId, 'day', dayId], queryFn: () => LearningApi.getStudyPlanDay(dayId) });
  const detail = day.data?.data;
  const questions: Question[] = detail?.questions ?? [];
  const result = useQuery({ queryKey: ['study-plan', schoolId, 'result', dayId], queryFn: () => LearningApi.getStudyPlanDayResult(dayId),
    enabled: detail?.submitted === true });
  const feedback = useQuery({
    queryKey: ['study-plan-feedback', schoolId, dayId],
    queryFn: () => LearningApi.getStudyPlanDayAiFeedback(dayId),
    enabled: false,
  });
  const generate = useMutation({ mutationFn: () => LearningApi.generateStudyPlanDay(dayId), onSuccess: () => day.refetch() });
  const submit = useMutation({ mutationFn: () => LearningApi.submitStudyPlanDay(dayId,
    questions.map(question => ({ questionId: question.id, selectedAnswer: selected[question.id] }))),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ['study-plan', schoolId] }); } });
  const score = result.data?.data;
  return <WorkspaceScreen title={copy('Bài luyện tập', 'Practice')} query={day}>
    <ItemCard title={String(detail?.topicName ?? copy('Nội dung học', 'Study activity'))} />
    <MutationError error={generate.error || submit.error || result.error || feedback.error} />
    {detail?.submitted ? <ItemCard title={copy('Đã nộp bài', 'Practice submitted')}
      detail={score ? copy('Điểm ', 'Score ') + score.scorePercent + '%' : undefined}>
      <Button label={copy('Xem phản hồi AI', 'Get AI feedback')} variant="secondary" loading={feedback.isFetching}
        onPress={() => void feedback.refetch()} />
      {feedback.data?.data ? <ItemCard title={copy('Gợi ý ôn tập', 'Review guidance')}
        detail={[feedback.data.data.whatWentWell, ...(feedback.data.data.nextSteps ?? [])].filter(Boolean).join('\n')} /> : null}
    </ItemCard>
      : detail?.contentStatus === 'unavailable' ? <EmptyView title={copy('Chủ đề không còn khả dụng', 'Topic unavailable')} />
      : !questions.length ? <Button label={copy('Tạo câu hỏi', 'Generate questions')} loading={generate.isPending} onPress={() => generate.mutate()} />
      : <>
        <ItemList records={questions} render={(question) => <ItemCard key={question.id} title={question.question}>
          {answerKeys.filter(key => question.options?.[key] != null).map(key => <Button key={key}
            label={key + '. ' + question.options[key]} multilineLabel variant={selected[question.id] === key ? 'secondary' : 'outline'}
            onPress={() => setSelected(previous => ({ ...previous, [question.id]: key }))} />)}
        </ItemCard>} />
        <Button label={copy('Nộp bài', 'Submit')} loading={submit.isPending} disabled={questions.some(q => !selected[q.id])} onPress={() => submit.mutate()} />
      </>}
  </WorkspaceScreen>;
}
