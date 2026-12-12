import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, InputField, SectionTitle } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { FocusApi, LearningApi, TodoApi } from '../../services/api/learning.service';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';

export function TodoScreen() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [editing, edit] = useState<string>();
  const key = ['todos', schoolId];
  const todos = useQuery({ queryKey: key, queryFn: () => TodoApi.list({ limit: 100 }) });
  const suggestions = useQuery({ queryKey: [...key, 'suggestions'], queryFn: () => TodoApi.getStudyPlanSuggestions(), enabled: false });
  const action = useMutation({ mutationFn: (job: () => Promise<unknown>) => job(), onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  type Todo = { id: string; title: string; description?: string; status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED' };
  const rows: Todo[] = todos.data?.data?.items ?? [];
  const tips = suggestions.data?.data;
  return <WorkspaceScreen title={copy('Việc cần làm','Tasks')} query={todos}>
    <InputField label={copy('Tiêu đề','Title')} value={title} onChangeText={setTitle} maxLength={200} />
    <Button label={editing ? copy('Lưu','Save') : copy('Thêm việc','Add task')} loading={action.isPending} disabled={!title.trim()}
      onPress={() => action.mutate(() => editing ? TodoApi.update(editing, { title: title.trim() }) : TodoApi.create({ title: title.trim() }),
        { onSuccess: () => { setTitle(''); edit(undefined); } })} />
    {editing ? <Button label={copy('Hủy sửa','Cancel editing')} variant="ghost" onPress={() => { edit(undefined); setTitle(''); }} /> : null}
    <MutationError error={action.error || suggestions.error} />
    <ItemList records={rows} render={row => <ItemCard key={row.id} title={row.title} detail={row.description || row.status}>
      <Button label={row.status === 'COMPLETED' ? copy('Mở lại','Reopen') : copy('Hoàn thành','Complete')} variant="secondary" disabled={action.isPending}
        onPress={() => action.mutate(() => TodoApi.changeStatus(row.id, row.status === 'COMPLETED' ? 'TODO' : 'COMPLETED'))} />
      <Button label={copy('Sửa','Edit')} variant="ghost" disabled={action.isPending} onPress={() => { edit(row.id); setTitle(row.title); }} />
      <Button label={copy('Xóa','Delete')} variant="ghost" disabled={action.isPending} onPress={() => Alert.alert(copy('Xóa việc này?','Delete this task?'), row.title, [
        { text:copy('Hủy','Cancel'), style:'cancel' }, { text:copy('Xóa','Delete'),style:'destructive',onPress:() => action.mutate(() => TodoApi.remove(row.id)) },
      ])} />
    </ItemCard>} />
    <Button label={copy('Gợi ý từ lộ trình học','Study plan suggestions')} variant="secondary"
      loading={suggestions.isFetching} onPress={() => void suggestions.refetch()} />
    {Array.isArray(tips) ? <ItemList records={tips as { planDayId: string; activity: string; reason?: string; todoId?: string }[]} render={day =>
      <ItemCard key={day.planDayId} title={day.activity} detail={day.reason}><Button label={copy('Thêm vào danh sách','Add to tasks')} disabled={action.isPending || Boolean(day.todoId)}
        onPress={() => action.mutate(() => TodoApi.createFromStudyPlan(day.planDayId))} /></ItemCard>} /> : null}
  </WorkspaceScreen>;
}

export function FocusScreen() {
  const copy = useCopy();
  const userId = useAuthStore(s => s.user?.id);
  const client = useQueryClient();
  const key = ['focus', userId];
  const session = useQuery({ queryKey: key, queryFn: FocusApi.getCurrentSession, refetchInterval: 15_000 });
  const action = useMutation({ mutationFn: (job: () => Promise<unknown>) => job(), onSettled: () => client.invalidateQueries({ queryKey: key }) });
  const current = session.data?.data;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!current?.id) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [current?.id]);
  const sinceSync = current?.status === 'IN_PROGRESS' ? Math.max(0, now - session.dataUpdatedAt) : 0;
  const stopwatch = current?.timerMode === 'stopwatch';
  const time = stopwatch ? Number(current?.phaseElapsedMs) + sinceSync : Math.max(0, Number(current?.phaseRemainingMs) - sinceSync);
  const seconds = Number.isFinite(time) ? Math.floor(time / 1000) : 0;
  const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  return <WorkspaceScreen title={copy('Phòng tập trung','Focus room')} query={session}>
    <MutationError error={action.error} />
    {current?.id ? <ItemCard title={copy('Phiên hiện tại','Current session')} detail={current.phase + ' · ' + clock}>
      <Button label={current.status === 'PAUSED' ? copy('Tiếp tục','Resume') : copy('Tạm dừng','Pause')} disabled={action.isPending}
        onPress={() => action.mutate(() => current.status === 'PAUSED' ? FocusApi.resumeSession(current.id) : FocusApi.pauseSession(current.id))} />
      <Button label={copy('Hoàn tất','Finish')} variant="secondary" disabled={action.isPending} onPress={() => action.mutate(() => FocusApi.finishSession(current.id))} />
      <Button label={copy('Hủy phiên','Cancel session')} variant="ghost" disabled={action.isPending} onPress={() => Alert.alert(copy('Hủy phiên này?','Cancel this session?'), '', [
        { text:copy('Quay lại','Back'),style:'cancel' },{ text:copy('Hủy phiên','Cancel session'),style:'destructive',onPress:() => action.mutate(() => FocusApi.cancelSession(current.id)) },
      ])} />
    </ItemCard> : <Button label={copy('Bắt đầu Pomodoro','Start Pomodoro')} loading={action.isPending}
      onPress={() => action.mutate(() => FocusApi.startSession({ timerMode: 'pomodoro' }))} />}
  </WorkspaceScreen>;
}

export function StreakScreen() {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const client = useQueryClient();
  const key = ['learning', 'streak', schoolId];
  const streak = useQuery({ queryKey: key, queryFn: LearningApi.getAllStreaks });
  const [today] = useState(() => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10));
  const calendar = Array.from({ length: 28 }, (_, index) =>
    new Date(Date.parse(today) - (27 - index) * 86400_000).toISOString().slice(0, 10));
  const heatmap = useQuery({ queryKey: ['learning', 'heatmap', schoolId, today],
    queryFn: () => LearningApi.getHeatmap({ startDate: calendar[0], endDate: today }) });
  const counts = new Map<string, number>();
  for (const row of heatmap.data?.data ?? []) counts.set(row.date, (counts.get(row.date) ?? 0) + Number(row.count));
  const recover = useMutation({ mutationFn: LearningApi.recoverStreak,
    onSuccess: () => client.invalidateQueries({ queryKey: key }) });
  type Streak = { subjectId: string; subjectName?: string; currentStreak: number; longestStreak: number; lastActivityDate?: string; recoveryRemaining: number };
  const records: Streak[] = Array.isArray(streak.data?.data) ? streak.data.data : [];
  return <WorkspaceScreen title={copy('Chuỗi học tập','Learning streak')} query={streak}>
    <MutationError error={recover.error || heatmap.error} />
    {heatmap.isSuccess ? <ItemCard title={copy('Hoạt động 28 ngày', '28-day activity')}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {calendar.map(date => <Text key={date} accessibilityLabel={date + ' · ' + String(counts.get(date) ?? 0)}
          style={{ minWidth: 28, textAlign: 'center', paddingVertical: 5, borderRadius: 5,
            color: counts.has(date) ? colors.primaryDark : colors.textSecondary,
            backgroundColor: counts.has(date) ? colors.primarySoft : colors.surfaceMuted }}>
          {date.slice(-2)}
        </Text>)}
      </View>
    </ItemCard> : null}
    <SectionTitle title={copy('Theo môn học','By subject')} />
    <ItemList records={records} render={item => <ItemCard key={item.subjectId} title={item.subjectName ?? copy('Môn học','Subject')}
      detail={copy('Hiện tại','Current') + ' ' + item.currentStreak + ' · ' + copy('Dài nhất','Longest') + ' ' + item.longestStreak}>
      {item.lastActivityDate && item.recoveryRemaining > 0 && Date.parse(today) - Date.parse(item.lastActivityDate) === 2 * 86400_000
        ? <Button label={copy('Khôi phục','Recover')} disabled={recover.isPending} onPress={() => recover.mutate(item.subjectId)} /> : null}
    </ItemCard>} />
  </WorkspaceScreen>;
}
