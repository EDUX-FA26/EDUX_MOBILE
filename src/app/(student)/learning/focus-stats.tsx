import api from '../../../config/api';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, ChipBar, InputField, SimpleBarChart } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { ApiErrorView, ItemCard, MutationError, PageNavigator, WorkspaceScreen, useCopy } from '../../../components/ui/WorkspaceScreen';
import { FocusApi, type FocusTimeframe } from '../../../services/api/learning.service';
import { getPageCount } from '../../../services/api/contracts';
import { useAuthStore } from '../../../store/authStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

const minutes = (seconds: number) => Math.round(seconds / 60);

export default function FocusStatsScreen() {
  const copy = useCopy();
  const userId = useAuthStore(s => s.user?.id);
  const [tab, setTab] = useState('overview');
  const tabs = [
    { key: 'overview', label: copy('Tổng quan', 'Overview') },
    { key: 'weekly', label: copy('Theo tuần', 'Weekly') },
    { key: 'history', label: copy('Lịch sử', 'History') },
    { key: 'settings', label: copy('Cài đặt', 'Settings') },
  ];
  return <WorkspaceScreen title={copy('Thống kê tập trung', 'Focus statistics')}
    toolbar={<ChipBar items={tabs} selectedKey={tab} onSelect={setTab} />}>
    {tab === 'overview' ? <FocusOverview userId={userId} /> : null}
    {tab === 'weekly' ? <Weekly userId={userId} /> : null}
    {tab === 'history' ? <FocusHistory userId={userId} /> : null}
    {tab === 'settings' ? <FocusSettings userId={userId} /> : null}
  </WorkspaceScreen>;
}

function Weekly({ userId }: { userId?: string }) {
  const copy = useCopy();
  const stats = useQuery({
    queryKey: ['focus', userId, 'weekly'],
    queryFn: async () => {
      const [summary, weeks, days] = await Promise.all([
        api.get('/focus/stats/summary'),
        api.get('/focus/stats/weekly', { params: { weeks: 8 } }),
        api.get('/focus/stats/heatmap', { params: { days: 30 } }),
      ]);
      return {
        total: summary.data.data.total,
        weeks: weeks.data.data as { weekStart: string; focusSeconds: number }[],
        days: days.data.data as { date: string; focusSeconds: number }[],
      };
    },
  });
  if (stats.isError) return <ApiErrorView error={stats.error} onRetry={() => void stats.refetch()} />;
  if (!stats.data) return <LoadingView />;
  const { total, weeks, days } = stats.data;
  return <>
    <StatTile label={copy('Tổng số phút tập trung', 'Total focus minutes')} value={minutes(total.focusSeconds)} />
    <ItemCard title={copy('8 tuần gần nhất · phút', 'Last 8 weeks · minutes')}>
      <SimpleBarChart data={weeks.map(w => ({ label: w.weekStart.slice(5), value: minutes(w.focusSeconds) }))} />
    </ItemCard>
    <ItemCard title={copy('Số ngày tập trung trong 30 ngày qua', 'Active days in the last 30 days')}
      detail={days.filter(d => d.focusSeconds > 0).length + ' / 30'} />
  </>;
}

function FocusOverview({ userId }: { userId?: string }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const { language } = useLanguage();
  const [timeframe, setTimeframe] = useState<FocusTimeframe>('last_7_days');
  const periods = [
    { key: 'today', label: copy('Hôm nay', 'Today') },
    { key: 'last_7_days', label: copy('7 ngày', '7 days') },
    { key: 'last_30_days', label: copy('30 ngày', '30 days') },
    { key: 'this_semester', label: copy('Học kỳ này', 'This semester') },
    { key: 'all_time', label: copy('Tất cả', 'All time') },
  ];
  const overview = useQuery({ queryKey: ['focus', userId, 'overview', timeframe], queryFn: () => FocusApi.getOverview(timeframe) });
  const daily = useQuery({ queryKey: ['focus', userId, 'daily', timeframe], queryFn: () => FocusApi.getDailyStats(timeframe) });
  const distribution = useQuery({ queryKey: ['focus', userId, 'distribution', timeframe], queryFn: () => FocusApi.getDistribution(timeframe) });
  const linked = useQuery({ queryKey: ['focus', userId, 'linked-tasks', timeframe], queryFn: () => FocusApi.getTodoStats(timeframe) });
  const insights = useQuery({ queryKey: ['focus', userId, 'insights', timeframe], queryFn: () => FocusApi.getInsights(timeframe), enabled: false });
  const metrics = overview.data?.data.metrics;
  const comparison = overview.data?.data.comparison;
  const rows = daily.data?.data ?? [];
  const slots = distribution.data?.data.timeSlots ?? [];
  const tasks = linked.data?.data.topTasks ?? [];
  const insight = insights.data?.data;
  const slotLabels: Record<string, string> = {
    morning: copy('Sáng (05:00–12:00)', 'Morning (05:00–12:00)'),
    afternoon: copy('Chiều (12:00–18:00)', 'Afternoon (12:00–18:00)'),
    evening: copy('Tối (18:00–22:00)', 'Evening (18:00–22:00)'),
    night: copy('Đêm (22:00–05:00)', 'Night (22:00–05:00)'),
  };
  return <>
    <ChipBar items={periods} selectedKey={timeframe} onSelect={key => setTimeframe(key as FocusTimeframe)} />
    {overview.isPending ? <LoadingView /> : null}
    {overview.isError ? <ApiErrorView error={overview.error} onRetry={() => void overview.refetch()} /> : null}
    {metrics ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
      <StatTile label={copy('Phút tập trung', 'Focus minutes')} value={minutes(metrics.totalFocusSeconds)} />
      <StatTile label={copy('Phiên hoàn thành', 'Completed sessions')} value={metrics.completedSessions} accent={colors.success} />
      <StatTile label={copy('Chuỗi ngày tập trung', 'Current streak')} value={metrics.currentStreak}
        hint={copy('Dài nhất', 'Longest') + ' · ' + metrics.longestStreak} />
      {comparison ? <StatTile label={copy('So với kỳ trước', 'Compared with prior period')} value={`${comparison.diffPercent}%`}
        accent={comparison.diffPercent < 0 ? colors.error : colors.success} /> : null}
    </View> : null}
    <ItemCard title={copy('Phút tập trung theo ngày', 'Focus minutes by day')}
      detail={timeframe === 'all_time' ? copy('Biểu đồ theo ngày hiển thị 30 ngày gần nhất.', 'The daily chart shows the last 30 days.') : undefined}>
      {daily.isPending ? <LoadingView /> : daily.isError ? <ApiErrorView error={daily.error} onRetry={() => void daily.refetch()} />
        : rows.length ? <SimpleBarChart data={rows.map(row => ({
          label: language === 'vi' ? `${row.date.slice(8)}/${row.date.slice(5, 7)}` : row.date.slice(5),
          value: minutes(row.focusSeconds),
        }))} />
          : <EmptyView title={copy('Chưa có dữ liệu theo ngày', 'No daily activity yet')} />}
    </ItemCard>
    <ItemCard title={copy('Khung giờ tập trung', 'Focus by time of day')}>
      {distribution.isPending ? <LoadingView /> : distribution.isError ? <ApiErrorView error={distribution.error} onRetry={() => void distribution.refetch()} />
        : slots.map(slot => <LineItem key={slot.slot} label={slotLabels[slot.slot] ?? slot.label} value={`${minutes(slot.focusSeconds)} ${copy('phút', 'min')} · ${slot.percentage}%`} />)}
    </ItemCard>
    <ItemCard title={copy('Công việc đã liên kết', 'Linked tasks')}>
      {linked.isPending ? <LoadingView /> : linked.isError ? <ApiErrorView error={linked.error} onRetry={() => void linked.refetch()} />
        : tasks.length ? tasks.map(task => <LineItem key={task.id} label={task.title}
          value={`${minutes(task.focusSeconds)} ${copy('phút', 'min')} · ${task.status === 'COMPLETED'
            ? copy('Đã xong', 'Completed') : copy('Chưa xong', 'Open')}`} />)
          : <EmptyView title={copy('Chưa có công việc liên kết', 'No linked tasks yet')} />}
    </ItemCard>
    <ItemCard title={copy('Nhận xét về thói quen tập trung', 'Focus insights')}>
      {insight ? <>{insight.isAiGenerated ? <Badge label={copy('Nhận xét AI', 'AI insight')} tone="ai" /> : null}
        <Text style={{ color: colors.text, fontWeight: '700' }}>{insight.headline}</Text>
        {Array.isArray(insight.highlights) ? insight.highlights.filter(line => typeof line === 'string')
          .map((line, index) => <Text key={index} style={{ color: colors.textSecondary }}>{line}</Text>) : null}
        <Text style={{ color: colors.textSecondary }}>{insight.recommendation}</Text></> : null}
      <MutationError error={insights.error} />
      <Button variant="secondary" label={copy('Xem nhận xét', 'View insights')} loading={insights.isFetching} onPress={() => void insights.refetch()} />
    </ItemCard>
  </>;
}

function FocusHistory({ userId }: { userId?: string }) {
  const copy = useCopy();
  const { language } = useLanguage();
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['focus', userId, 'history', page], queryFn: () => FocusApi.getHistory({ page, limit: 10 }) });
  if (query.isPending) return <LoadingView />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => void query.refetch()} />;
  const sessions = query.data.data.items;
  return <>
    {sessions.length ? sessions.map(session => {
      const date = session.endedAt ?? session.startedAt;
      return <ItemCard key={session.id} title={date ? new Date(date).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')
        : copy('Phiên tập trung', 'Focus session')} detail={session.note ?? undefined}>
        <Badge tone={session.status === 'COMPLETED' ? 'success' : 'neutral'} label={session.status === 'COMPLETED'
          ? copy('Đã hoàn thành', 'Completed') : copy('Đã hủy', 'Cancelled')} />
        <LineItem label={copy('Thời gian tập trung', 'Focused time')} value={`${minutes(session.focusSeconds)} ${copy('phút', 'min')}`} />
      </ItemCard>;
    }) : <EmptyView title={copy('Chưa có phiên đã kết thúc', 'No finished sessions yet')} />}
    <PageNavigator page={page} count={getPageCount(query.data.data.pagination)} onChange={setPage} />
  </>;
}

function FocusSettings({ userId }: { userId?: string }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const client = useQueryClient();
  const key = ['focus', userId, 'preferences'];
  const prefs = useQuery({ queryKey: key, queryFn: FocusApi.getPreferences });
  const [draft, setDraft] = useState<string>();
  const value = draft ?? String(prefs.data?.data.preferences.focusMinutes ?? '');
  const parsed = Number(value);
  const valid = /^\d+$/.test(value.trim()) && parsed >= 1 && parsed <= 180;
  const save = useMutation({
    mutationFn: () => FocusApi.savePreferences({ focusMinutes: parsed }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      setDraft(undefined);
    },
  });
  if (prefs.isPending) return <LoadingView />;
  if (prefs.isError) return <ApiErrorView error={prefs.error} onRetry={() => void prefs.refetch()} />;
  return <Card>
    <InputField label={copy('Thời lượng Pomodoro mặc định', 'Default Pomodoro duration')} value={value} onChangeText={setDraft}
      keyboardType="number-pad" maxLength={3} error={!valid ? copy('Nhập từ 1 đến 180 phút.', 'Enter 1 to 180 minutes.') : undefined} />
    <Button label={copy('Lưu cài đặt', 'Save settings')} loading={save.isPending} disabled={!valid || draft === undefined} onPress={() => save.mutate()} />
    {save.isSuccess && draft === undefined ? <Text style={{ color: colors.success }}>{copy('Đã lưu cài đặt.', 'Settings saved.')}</Text> : null}
    <MutationError error={save.error} />
  </Card>;
}

function LineItem({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
    <Text style={{ color: colors.text, flex: 1 }}>{label}</Text>
    <Text style={{ color: colors.textSecondary, flexShrink: 1 }}>{value}</Text>
  </View>;
}
