import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronRight } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Card } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerClassesScreen() {
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const query = useQuery({
    queryKey: ['lecturer', 'classes', currentTenant?.schoolId, user?.id],
    queryFn: () => ClassApi.getMyClasses({ lecturerId: user?.id }),
  });

  if (query.isLoading) return <LoadingView />;

  const raw = query.data?.data?.classes || query.data?.data || [];
  const classes = Array.isArray(raw) ? raw : [];

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title={t.lecturer.tabClasses} portalLabel={currentTenant?.schoolName} showSearch />
      {query.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : null}
      <FlatList
        data={classes}
        keyExtractor={(item: Record<string, unknown>) => String(item.id)}
        refreshing={query.isRefetching}
        onRefresh={() => query.refetch()}
        contentContainerStyle={{ gap: SPACING.md, paddingBottom: 100 }}
        ListEmptyComponent={<EmptyView title={t.common.empty} />}
        renderItem={({ item }: { item: Record<string, unknown> }) => (
          <Pressable onPress={() => router.push(`/(lecturer)/classes/${item.id}` as never)}>
            <Card>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                  <BookOpen size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {String(item.class_code || item.name || 'Class')}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textMuted }} numberOfLines={1}>
                    {String(item.subject_name || (item.subject as { name?: string } | undefined)?.name || '')}
                  </Text>
                  {item.semester_name ? <Badge label={String(item.semester_name)} tone="info" /> : null}
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </Card>
          </Pressable>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
