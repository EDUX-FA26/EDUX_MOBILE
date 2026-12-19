import React, { useEffect, useState } from 'react';
import { Alert, AppState, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, Pause, Play, Plus, Timer } from 'lucide-react-native';
import { router } from 'expo-router';
import { ApiErrorView, MutationError, useCopy } from '../../../components/ui/WorkspaceScreen';
import { useAuthStore } from '../../../store/authStore';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { LoadingView, StatTile } from '../../../components/ui/StateViews';
import { FocusApi } from '../../../services/api/learning.service';
import { readFocusPhase } from '../../../utils/focusClock';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function StudentFocusRoomScreen() {
  const queryClient = useQueryClient();
  const userId = useAuthStore(s => s.user?.id);
  const copy = useCopy();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [nowMs, setNowMs] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const currentQuery = useQuery({
    queryKey: ['focus', userId, 'current'],
    queryFn: () => FocusApi.getCurrentSession(),
  });

  const overviewQuery = useQuery({
    queryKey: ['focus', userId, 'overview', 'last_7_days'],
    queryFn: () => FocusApi.getOverview('last_7_days'),
  });

  const prefs = useQuery({ queryKey: ['focus', userId, 'preferences'], queryFn: FocusApi.getPreferences });
  const preferredMinutes = prefs.data?.data.preferences.focusMinutes;
  const session = currentQuery.data?.data ?? null;
  const running = session?.status === 'IN_PROGRESS';
  const timer = session ? readFocusPhase(session, currentQuery.dataUpdatedAt, nowMs) : null;
  const { refetch: syncTimer } = currentQuery;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (!timer?.waitingForNextPhase) return;
    const sync = () => { void syncTimer({ cancelRefetch: false }); };
    const first = setTimeout(sync, 0);
    const retry = setInterval(sync, 5000);
    return () => { clearTimeout(first); clearInterval(retry); };
  }, [syncTimer, timer?.waitingForNextPhase]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNowMs(Date.now());
        void syncTimer({ cancelRefetch: false });
      }
    });
    return () => subscription.remove();
  }, [syncTimer]);

  if (currentQuery.isLoading) return <LoadingView />;

  const metrics = overviewQuery.data?.data.metrics;

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      setNowMs(Date.now());
      await queryClient.invalidateQueries({ queryKey: ['focus', userId] });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };
  const phaseLabel = session?.timerMode === 'stopwatch' ? copy('Đồng hồ bấm giờ', 'Stopwatch')
    : session?.phase === 'SHORT_BREAK' ? copy('Nghỉ ngắn', 'Short break')
      : session?.phase === 'LONG_BREAK' ? copy('Nghỉ dài', 'Long break') : copy('Tập trung', 'Focus');

  return (
    <ScreenContainer
      refreshing={currentQuery.isRefetching || overviewQuery.isRefetching || prefs.isRefetching}
      onRefresh={() => {
        currentQuery.refetch();
        overviewQuery.refetch();
        prefs.refetch();
      }}
    >
      <AppHeader title={t.student.focusRoom} showBack />

      {currentQuery.isError ? <ApiErrorView error={currentQuery.error} onRetry={() => void currentQuery.refetch()} /> : null}
      <MutationError error={actionError} />

      <Card style={{backgroundColor: '#172D54', borderColor: '#315389', borderRadius: 24}}>
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}>
          <Timer size={32} color="#FFB677" />
          <Badge
            label={!session ? copy('Sẵn sàng', 'Ready') : running ? phaseLabel : copy('Đã tạm dừng', 'Paused')}
            tone={running ? 'success' : 'neutral'}
          />
          <Text style={{ fontSize: 54, fontVariant: ['tabular-nums'], fontWeight: '800', color: '#FFFFFF' }}>
            {timer ? formatClock(timer.seconds) : preferredMinutes ? formatClock(preferredMinutes * 60) : '—'}
          </Text>
          <Text style={{ fontSize: 14, textAlign: 'center', color: '#DFEAFE' }}>
            {timer?.waitingForNextPhase ? copy('Đang đồng bộ pha tiếp theo…', 'Syncing the next phase…') : phaseLabel}
          </Text>
        </View>

        {!session ? (
          <Button
            label={copy('Bắt đầu tập trung', 'Start focus session')}
            icon={<Play size={16} color="#FFFFFF" />}
            loading={busy}
            disabled={currentQuery.isError}
            onPress={() => runAction(() => FocusApi.startSession({ timerMode: 'pomodoro' }))}
          />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              {running ? (
                <Button
                  label={copy('Tạm dừng', 'Pause')}
                  variant="secondary"
                  style={{ flex: 1 }}
                  icon={<Pause size={16} color={colors.primaryDark} />}
                  loading={busy}
                  onPress={() => runAction(() => FocusApi.pauseSession(String(session.id)))}
                />
              ) : (
                <Button
                  label={copy('Tiếp tục', 'Resume')}
                  style={{ flex: 1 }}
                  icon={<Play size={16} color="#FFFFFF" />}
                  loading={busy}
                  onPress={() => runAction(() => FocusApi.resumeSession(String(session.id)))}
                />
              )}
              <Button
                label={copy('+5 phút', '+5 min')}
                variant="outline"
                style={{ flex: 1 }}
                icon={<Plus size={16} color={colors.primary} />}
                loading={busy}
                onPress={() => runAction(() => FocusApi.adjustSession(String(session.id), 5))}
              />
            </View>
            <Button
              label={copy('Kết thúc phiên', 'Finish session')}
              variant="primary"
              icon={<CheckCircle2 size={16} color="#FFFFFF" />}
              loading={busy}
              onPress={() => runAction(() => FocusApi.finishSession(String(session.id)))}
            />
            <Button variant="secondary" disabled={busy} label={copy('Hủy phiên', 'Cancel session')}
              onPress={() => Alert.alert(copy('Hủy phiên tập trung?', 'Cancel this session?'), '', [
                { text: copy('Quay lại', 'Back'), style: 'cancel' },
                { text: copy('Hủy phiên', 'Cancel session'), style: 'destructive', onPress: () => runAction(() => FocusApi.cancelSession(session.id)) },
              ])} />
          </View>
        )}
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md }}>
        <StatTile label={copy('Phút tập trung · 7 ngày', 'Focus minutes · 7 days')} value={metrics ? Math.round(metrics.totalFocusSeconds / 60) : '—'} />
        <StatTile label={copy('Phiên đã hoàn thành', 'Completed sessions')} value={metrics?.completedSessions ?? '—'} accent={colors.success} />
      </View>
      {overviewQuery.isError ? <ApiErrorView error={overviewQuery.error} onRetry={() => void overviewQuery.refetch()} /> : null}
      <Button label={copy('Thống kê, lịch sử và cài đặt', 'Statistics, history and settings')} variant="secondary"
        icon={<BarChart3 size={17} color={colors.primaryDark} />} onPress={() => router.push('/(student)/learning/focus-stats' as never)} />
    </ScreenContainer>
  );
}
