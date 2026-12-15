import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Pause, Play, Plus, Timer } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { LoadingView, StatTile } from '../../../components/ui/StateViews';
import { FocusApi } from '../../../services/api/learning.service';
import { computeFocusTimerState, FocusSessionLike } from '../../../utils/aiAuditHelper';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function StudentFocusRoomScreen() {
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [nowMs, setNowMs] = useState(Date.now());
  const [busy, setBusy] = useState(false);

  const currentQuery = useQuery({
    queryKey: ['focus', 'current'],
    queryFn: () => FocusApi.getCurrentSession(),
  });

  const overviewQuery = useQuery({
    queryKey: ['focus', 'overview'],
    queryFn: () => FocusApi.getOverview('last_7_days'),
  });

  const session = (currentQuery.data?.data || null) as (FocusSessionLike & { id?: string }) | null;
  const timer = computeFocusTimerState(session, nowMs);

  useEffect(() => {
    if (!timer.isRunning) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer.isRunning]);

  if (currentQuery.isLoading) return <LoadingView />;

  const overview = overviewQuery.data?.data || {};

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      setNowMs(Date.now());
      await queryClient.invalidateQueries({ queryKey: ['focus'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer
      refreshing={currentQuery.isRefetching}
      onRefresh={() => {
        currentQuery.refetch();
        overviewQuery.refetch();
      }}
    >
      <AppHeader title={t.student.focusRoom} showBack />

      <Card highlighted>
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 16 }}>
          <Timer size={32} color={colors.primary} />
          <Badge
            label={session ? String(session.status || 'IN_PROGRESS') : 'Ready'}
            tone={timer.isRunning ? 'success' : 'neutral'}
          />
          <Text style={{ fontSize: 44, fontWeight: '900', color: colors.text }}>
            {session ? formatClock(timer.remainingSeconds || timer.elapsedSeconds) : '25:00'}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textMuted }}>
            {session
              ? `Elapsed: ${formatClock(timer.elapsedSeconds)}`
              : 'Timestamp-synced Pomodoro Session'}
          </Text>
        </View>

        {!session ? (
          <Button
            label="Start 25m Focus"
            icon={<Play size={16} color="#FFFFFF" />}
            loading={busy}
            onPress={() => runAction(() => FocusApi.startSession({ timerMode: 'pomodoro', focusMinutes: 25 }))}
          />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              {timer.isRunning ? (
                <Button
                  label="Pause"
                  variant="secondary"
                  style={{ flex: 1 }}
                  icon={<Pause size={16} color={colors.primaryDark} />}
                  loading={busy}
                  onPress={() => runAction(() => FocusApi.pauseSession(String(session.id)))}
                />
              ) : (
                <Button
                  label="Resume"
                  style={{ flex: 1 }}
                  icon={<Play size={16} color="#FFFFFF" />}
                  loading={busy}
                  onPress={() => runAction(() => FocusApi.resumeSession(String(session.id)))}
                />
              )}
              <Button
                label="+5m"
                variant="outline"
                style={{ flex: 1 }}
                icon={<Plus size={16} color={colors.primary} />}
                loading={busy}
                onPress={() => runAction(() => FocusApi.adjustSession(String(session.id), 5))}
              />
            </View>
            <Button
              label="Finish Session"
              variant="primary"
              icon={<CheckCircle2 size={16} color="#FFFFFF" />}
              loading={busy}
              onPress={() => runAction(() => FocusApi.finishSession(String(session.id)))}
            />
          </View>
        )}
      </Card>

      <View style={{ flexDirection: 'row', gap: SPACING.md }}>
        <StatTile label="7d Focus (min)" value={overview.totalFocusMinutes ?? overview.totalMinutes ?? 0} />
        <StatTile label="Sessions" value={overview.completedSessions ?? overview.totalSessions ?? 0} accent={colors.success} />
      </View>
    </ScreenContainer>
  );
}
