import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  CheckSquare,
  Compass,
  Flame,
  FolderKanban,
  Layers,
  MessageSquare,
  Timer,
} from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Card } from '../../../components/ui/Primitives';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

export default function StudentLearningHubScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const items = [
    {
      title: t.student.studyPlanner,
      subtitle: 'AI 7-Day Plan, Daily Quiz, Insights & Feedback',
      icon: <Compass size={22} color={colors.primary} />,
      bg: colors.primarySoft,
      route: '/(student)/learning/study-planner',
    },
    {
      title: t.student.flashcards,
      subtitle: 'Spaced Repetition (SRS) & Timed Knowledge Test',
      icon: <Layers size={22} color={colors.accentAi} />,
      bg: colors.accentAiSoft,
      route: '/(student)/flashcards',
    },
    {
      title: t.student.streak,
      subtitle: 'Subject Streaks, Heatmap & Recovery',
      icon: <Flame size={22} color={colors.warning} />,
      bg: colors.warningSoft,
      route: '/(student)/learning/streak',
    },
    {
      title: t.student.focusRoom,
      subtitle: 'Timestamp-Synced Pomodoro & Statistics',
      icon: <Timer size={22} color={colors.info} />,
      bg: colors.infoSoft,
      route: '/(student)/learning/focus',
    },
    {
      title: t.student.smartTodo,
      subtitle: 'Tasks & AI Study Plan Suggestions',
      icon: <CheckSquare size={22} color={colors.success} />,
      bg: colors.successSoft,
      route: '/(student)/learning/todos',
    },
    {
      title: t.common.projects,
      subtitle: 'Team Invitations & Mobile Kanban Board',
      icon: <FolderKanban size={22} color={colors.primaryDark} />,
      bg: colors.primarySoft,
      route: '/(shared)/projects',
    },
    {
      title: t.common.forum,
      subtitle: 'Campus Academic Discussion Feed',
      icon: <MessageSquare size={22} color={colors.info} />,
      bg: colors.infoSoft,
      route: '/(shared)/forum',
    },
  ];

  return (
    <ScreenContainer>
      <AppHeader title={t.student.tabLearn} portalLabel={t.student.portal} />
      <View style={{ gap: SPACING.md }}>
        {items.map((item) => (
          <Pressable key={item.route} onPress={() => router.push(item.route as never)}>
            <Card>
              <View style={styles.row}>
                <View style={[styles.iconCircle, { backgroundColor: item.bg }]}>{item.icon}</View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>{item.subtitle}</Text>
                </View>
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '800' },
});
