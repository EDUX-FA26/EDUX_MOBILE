import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { House, BookOpen, Compass, Bot, UserRound } from 'lucide-react-native';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';

export default function StudentWorkspace() {
  const { width, fontScale } = useWindowDimensions();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const labels = width >= 350 && fontScale <= 1.12;
  const pages = [
    ['index', t.student.tabHome, House],
    ['classes', t.student.tabClasses, BookOpen],
    ['learning', t.student.tabLearn, Compass],
    ['ai-chat', t.student.tabAi, Bot],
    ['profile', t.student.tabProfile, UserRound],
  ] as const;
  return <Tabs backBehavior="history" safeAreaInsets={{ bottom: 0 }} screenOptions={{
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarShowLabel: labels,
    tabBarLabelPosition: 'below-icon',
    tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
    tabBarActiveTintColor: colors.primaryDark,
    tabBarInactiveTintColor: colors.tabInactive,
    tabBarStyle: {
      display: width >= 1024 ? 'none' : 'flex',
      height: labels ? 66 : 54,
      paddingVertical: 5,
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      elevation: 0,
    },
  }}>
    {pages.map(([name, title, Icon]) => <Tabs.Screen key={name} name={name} options={{
      title, tabBarAccessibilityLabel: title,
      tabBarIcon: ({ color, focused }) => <Icon color={color} size={22} strokeWidth={focused ? 2.7 : 1.8} />,
    }} />)}
  </Tabs>;
}
