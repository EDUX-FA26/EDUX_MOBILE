import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BookOpen, Building, Calendar, Layers } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Card } from '../../../components/ui/Primitives';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminAcademicHubScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const items = [
    {
      title: t.schoolAdmin.departments,
      subtitle: 'Manage Departments & Faculties',
      icon: <Building size={22} color={colors.primary} />,
      bg: colors.primarySoft,
      route: '/(school-admin)/academic/departments',
    },
    {
      title: t.schoolAdmin.semesters,
      subtitle: 'Create, Activate, Close, Reopen & Lock Semesters',
      icon: <Calendar size={22} color={colors.info} />,
      bg: colors.infoSoft,
      route: '/(school-admin)/academic/semesters',
    },
    {
      title: t.schoolAdmin.subjects,
      subtitle: 'Subjects Catalog & Restore',
      icon: <BookOpen size={22} color={colors.accentAi} />,
      bg: colors.accentAiSoft,
      route: '/(school-admin)/academic/subjects',
    },
    {
      title: t.schoolAdmin.classes,
      subtitle: 'Classes, Lecturers, Students & Excel Import',
      icon: <Layers size={22} color={colors.success} />,
      bg: colors.successSoft,
      route: '/(school-admin)/academic/classes',
    },
  ];

  return (
    <ScreenContainer>
      <AppHeader title={t.schoolAdmin.tabAcademic} portalLabel={t.schoolAdmin.portal} />
      <View style={{ gap: SPACING.md }}>
        {items.map((item) => (
          <Pressable key={item.route} onPress={() => router.push(item.route as never)}>
            <Card>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: item.bg }]}>{item.icon}</View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                    {item.title}
                  </Text>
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
  iconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
