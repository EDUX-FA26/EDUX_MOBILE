import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FolderOpen, PlusCircle } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { AssignmentApi, ClassApi } from '../../../services/api/studentAcademic.service';
import { GradingApi } from '../../../services/api/grading.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerClassDetailScreen() {
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'assignments' | 'gradebook' | 'students'>('assignments');

  const classQuery = useQuery({
    queryKey: ['lecturer', 'class', currentTenant?.schoolId, classId],
    queryFn: () => ClassApi.getClassDetail(classId),
    enabled: Boolean(classId),
  });

  const assignQuery = useQuery({
    queryKey: ['lecturer', 'class-assignments', currentTenant?.schoolId, classId],
    queryFn: () => AssignmentApi.list({ class_id: classId, limit: 50 }),
    enabled: Boolean(classId),
  });

  const gradebookQuery = useQuery({
    queryKey: ['lecturer', 'gradebook', currentTenant?.schoolId, classId],
    queryFn: () => GradingApi.getGradebook(classId),
    enabled: Boolean(classId) && tab === 'gradebook',
  });

  const membersQuery = useQuery({
    queryKey: ['lecturer', 'class-members', currentTenant?.schoolId, classId],
    queryFn: () => ClassApi.getClassMembers(classId),
    enabled: Boolean(classId) && tab === 'students',
  });

  if (classQuery.isLoading) return <LoadingView />;

  const cls = classQuery.data?.data?.class || classQuery.data?.data || classQuery.data || {};
  const assignments: Array<Record<string, unknown>> =
    assignQuery.data?.data?.assignments || assignQuery.data?.data || [];
  const gradebookRows: Array<Record<string, unknown>> =
    gradebookQuery.data?.data?.students || gradebookQuery.data?.data?.rows || gradebookQuery.data?.data || [];
  const members: Array<Record<string, unknown>> =
    membersQuery.data?.data?.members || membersQuery.data?.data || [];

  return (
    <ScreenContainer
      refreshing={classQuery.isRefetching || assignQuery.isRefetching}
      onRefresh={() => {
        classQuery.refetch();
        assignQuery.refetch();
      }}
    >
      <AppHeader
        title={String(cls.class_code || cls.name || 'Class')}
        subtitle={String(cls.subject_name || cls.subject?.name || '')}
        showBack
      />

      {classQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(classQuery.error)} onRetry={() => classQuery.refetch()} />
      ) : null}

      <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
        <Button
          label={t.lecturer.createAssignment}
          style={{ flex: 1 }}
          icon={<PlusCircle size={16} color="#FFFFFF" />}
          onPress={() =>
            router.push({ pathname: '/(lecturer)/assignments/manage', params: { classId } } as never)
          }
        />
        <Button
          label="Materials"
          variant="secondary"
          style={{ flex: 1 }}
          icon={<FolderOpen size={16} color={colors.primaryDark} />}
          onPress={() => router.push(`/(shared)/materials/${classId}` as never)}
        />
      </View>

      <ChipBar
        selectedKey={tab}
        onSelect={(k) => setTab(k as typeof tab)}
        items={[
          { key: 'assignments', label: `Assignments (${assignments.length})` },
          { key: 'gradebook', label: 'Gradebook' },
          { key: 'students', label: 'Students' },
        ]}
      />

      {tab === 'assignments' ? (
        assignments.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {assignments.map((a) => (
              <Pressable
                key={String(a.id)}
                onPress={() =>
                  router.push({
                    pathname: '/(lecturer)/assignments/manage',
                    params: { classId, assignmentId: String(a.id) },
                  } as never)
                }
              >
                <Card>
                  <View style={styles.row}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                        {String(a.title || '')}
                      </Text>
                      {a.deadline ? (
                        <Text style={{ fontSize: 12, color: colors.textMuted }}>
                          {new Date(String(a.deadline)).toLocaleString()}
                        </Text>
                      ) : null}
                    </View>
                    <Badge
                      label={String(a.publish_status || 'draft')}
                      tone={a.publish_status === 'published' ? 'success' : 'warning'}
                    />
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )
      ) : null}

      {tab === 'gradebook' ? (
        gradebookQuery.isLoading ? (
          <LoadingView />
        ) : !Array.isArray(gradebookRows) || gradebookRows.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {gradebookRows.map((row, idx) => (
              <Card key={String(row.student_id || idx)}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {String(row.full_name || row.student_name || 'Student')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {String(row.student_code || row.email || '')}
                    </Text>
                  </View>
                  <Badge
                    label={row.average_score != null ? `Avg: ${String(row.average_score)}` : 'N/A'}
                    tone="primary"
                  />
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {tab === 'students' ? (
        membersQuery.isLoading ? (
          <LoadingView />
        ) : members.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {members.map((m, idx) => (
              <Card key={String(m.id || m.user_id || idx)}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                  {String(m.full_name || m.email || 'Member')}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {String(m.student_code || m.role || '')} • {String(m.email || '')}
                </Text>
              </Card>
            ))}
          </View>
        )
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
