import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ChevronRight,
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
  const { t, language } = useLanguage();

  const items = [
    {
      title: t.student.studyPlanner,
      subtitle: language === 'vi' ? 'Tạo lịch ôn tập 7 ngày và làm bài theo ngày' : 'Plan a week of practice and daily quizzes',
      icon: <Compass size={22} color={colors.primary} />,
      bg: colors.primarySoft,
      route: '/(student)/learning/study-planner',
    },
    {
      title: t.student.flashcards,
      subtitle: language === 'vi' ? 'Ôn thẻ và kiểm tra kiến thức' : 'Review cards and test your knowledge',
      icon: <Layers size={22} color={colors.accentAi} />,
      bg: colors.accentAiSoft,
      route: '/(student)/flashcards',
    },
    {
      title: t.student.streak,
      subtitle: language === 'vi' ? 'Theo dõi chuỗi ngày học theo môn' : 'Track your study streak by subject',
      icon: <Flame size={22} color={colors.warning} />,
      bg: colors.warningSoft,
      route: '/(student)/learning/streak',
    },
    {
      title: t.student.focusRoom,
      subtitle: language === 'vi' ? 'Đặt hẹn giờ và xem thời gian tập trung' : 'Set a timer and review your focus time',
      icon: <Timer size={22} color={colors.info} />,
      bg: colors.infoSoft,
      route: '/(student)/learning/focus',
    },
    {
      title: t.student.smartTodo,
      subtitle: language === 'vi' ? 'Sắp xếp việc cần làm và nhận gợi ý' : 'Plan tasks and get study suggestions',
      icon: <CheckSquare size={22} color={colors.success} />,
      bg: colors.successSoft,
      route: '/(student)/learning/todos',
    },
    {
      title: t.common.projects,
      subtitle: language === 'vi' ? 'Tham gia nhóm và theo dõi tiến độ' : 'Join a team and track progress',
      icon: <FolderKanban size={22} color={colors.primaryDark} />,
      bg: colors.primarySoft,
      route: '/(shared)/projects',
    },
    {
      title: t.common.forum,
      subtitle: language === 'vi' ? 'Trao đổi với mọi người trong trường' : 'Discuss topics with your school',
      icon: <MessageSquare size={22} color={colors.info} />,
      bg: colors.infoSoft,
      route: '/(shared)/forum',
    },
  ];

  return (
    <ScreenContainer>
      <AppHeader title={t.student.tabLearn} portalLabel={t.student.portal} />
      <View style={{ gap: SPACING.md, flexDirection: 'row', flexWrap: 'wrap' }}>
        {items.map((item) => (
          <Pressable accessibilityRole="button" style={({pressed}) => ({flexGrow:1, flexBasis:340, maxWidth:'100%', opacity:pressed ? 0.75 : 1})} key={item.route} onPress={() => router.push(item.route as never)}>
            <Card style={{flex:1, justifyContent: 'center'}}>
              <View style={styles.row}>
                <View style={[styles.iconCircle, { backgroundColor: item.bg }]}>{item.icon}</View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                  <Text style={{ fontSize: 13, lineHeight:19, color: colors.textMuted }}>{item.subtitle}</Text>
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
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
