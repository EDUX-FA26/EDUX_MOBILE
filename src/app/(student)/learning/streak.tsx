import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Flame, RotateCcw } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView, StatTile } from '../../../components/ui/StateViews';
import { LearningApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentStreakScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [recoveringId, setRecoveringId] = useState<string | null>(null);

  const streakQuery = useQuery({
    queryKey: ['learning', 'streak', currentTenant?.schoolId],
    queryFn: () => LearningApi.getAllStreaks(),
  });

  const heatmapQuery = useQuery({
    queryKey: ['learning', 'heatmap', currentTenant?.schoolId],
    queryFn: () => LearningApi.getHeatmap({ days: 60 }),
  });

  if (streakQuery.isLoading) return <LoadingView />;

  const streaksRaw = streakQuery.data?.data?.streaks || streakQuery.data?.data || [];
  const streaks: Array<Record<string, unknown>> = Array.isArray(streaksRaw) ? streaksRaw : [];
  const heatmap: Array<Record<string, unknown>> =
    heatmapQuery.data?.data?.days || heatmapQuery.data?.data || [];

  const totalCurrent = streaks.reduce(
    (sum, s) => sum + Number(s.current_streak ?? s.currentStreak ?? 0),
    0
  );
  const maxStreak = streaks.reduce(
    (max, s) => Math.max(max, Number(s.longest_streak ?? s.longestStreak ?? 0)),
    0
  );

  const handleRecover = async (subjectId: string) => {
    setRecoveringId(subjectId);
    try {
      await LearningApi.recoverStreak(subjectId);
      await queryClient.invalidateQueries({ queryKey: ['learning', 'streak'] });
      Alert.alert('EDUTRACK', 'Đã khôi phục chuỗi học tập!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setRecoveringId(null);
    }
  };

  return (
    <ScreenContainer
      refreshing={streakQuery.isRefetching}
      onRefresh={() => {
        streakQuery.refetch();
        heatmapQuery.refetch();
      }}
    >
      <AppHeader title={t.student.streak} showBack />

      <View style={{ flexDirection: 'row', gap: SPACING.md }}>
        <StatTile label="Active Streak Sum" value={totalCurrent} accent={colors.warning} />
        <StatTile label="Best Streak" value={maxStreak} accent={colors.primary} />
      </View>

      {Array.isArray(heatmap) && heatmap.length > 0 ? (
        <Card>
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
            Activity Heatmap (Last 60 days)
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {heatmap.slice(-60).map((d, i) => {
              const count = Number(d.count ?? d.activities ?? 0);
              const bg =
                count >= 3
                  ? colors.primaryDark
                  : count >= 1
                    ? colors.primary
                    : colors.surfaceMuted;
              return (
                <View
                  key={i}
                  style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: bg }}
                />
              );
            })}
          </View>
        </Card>
      ) : null}

      {streaks.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {streaks.map((s, idx) => {
            const sid = String(s.subject_id || s.subjectId || idx);
            const canRecover = Boolean(s.can_recover || s.recoverable);
            return (
              <Card key={sid}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <Flame size={22} color={colors.warning} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                      {String(s.subject_name || s.subject_code || 'Subject')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      Current: {String(s.current_streak ?? 0)} days • Best: {String(s.longest_streak ?? 0)} days
                    </Text>
                  </View>
                  <Badge label={`${String(s.current_streak ?? 0)}d`} tone="warning" />
                </View>
                {canRecover ? (
                  <Button
                    label={t.student.recoverStreak}
                    variant="secondary"
                    icon={<RotateCcw size={16} color={colors.primaryDark} />}
                    loading={recoveringId === sid}
                    onPress={() => handleRecover(sid)}
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
