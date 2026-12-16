import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { shareExcelReport } from '../../../utils/fileHelper';
import { TopicPanel } from '../../../features/administration/AdminActions';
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
  const { language, t } = useLanguage();
  const vi = language === 'vi';
  const exportGrades = useMutation({ mutationFn: () => shareExcelReport(`Gradebook_${classId}.xlsx`, () => GradingApi.exportGradebook(classId)) });
  const exportMembers = useMutation({ mutationFn: () => shareExcelReport(`Class_${classId}_Members.xlsx`, () => ClassApi.exportClassMembers(classId)) });
  const [tab, setTab] = useState<'assignments' | 'gradebook' | 'students' | 'topics'>('assignments');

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
  const subjectId = String(cls.subject_id ?? cls.subject?.id ?? '');
  const assignments: Record<string, unknown>[] =
    assignQuery.data?.data?.assignments || assignQuery.data?.data || [];
  const gradebookRows = gradebookQuery.data?.data?.students ?? [];
  const members: Record<string, unknown>[] =
    membersQuery.data?.data?.members || membersQuery.data?.data || [];

  return (
    <ScreenContainer
      refreshing={classQuery.isRefetching || assignQuery.isRefetching || gradebookQuery.isRefetching || membersQuery.isRefetching}
      onRefresh={() => {
        classQuery.refetch();
        assignQuery.refetch();
        if (tab === 'gradebook') gradebookQuery.refetch();
        if (tab === 'students') membersQuery.refetch();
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
          { key: 'students', label: vi ? 'Sinh viên' : 'Students' },
          ...(subjectId ? [{ key: 'topics', label: vi ? 'Chủ đề' : 'Topics' }] : []),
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

      {tab === 'gradebook' && gradebookQuery.isSuccess ? <Button
        label={vi ? 'Xuất bảng điểm Excel' : 'Export gradebook to Excel'}
        variant="secondary" loading={exportGrades.isPending} onPress={() => exportGrades.mutate()}
      /> : null}
      {tab === 'gradebook' && exportGrades.isError ? <ErrorView message={extractApiErrorMessage(exportGrades.error)}
        onRetry={() => exportGrades.mutate()} /> : null}
      {tab === 'gradebook' ? (
        gradebookQuery.isError ? <ErrorView message={extractApiErrorMessage(gradebookQuery.error)} onRetry={() => gradebookQuery.refetch()} />
        : gradebookQuery.isLoading ? (
          <LoadingView />
        ) : !Array.isArray(gradebookRows) || gradebookRows.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {gradebookRows.map(row => (
              <Card key={row.studentId}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {row.studentName}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {row.studentCode || row.email}
                    </Text>
                  </View>
                  <Badge
                    label={row.averageScore == null ? '—' : `${vi ? 'TB' : 'Avg'} ${row.averageScore}/10`}
                    tone="primary"
                  />
                </View>
                {row.assignments.map(item => <Text key={item.assignmentId} style={{ color: colors.textMuted }}>
                  {item.assignmentTitle} · {item.score == null ? '—' : `${item.score}/${item.maxScore}`}
                </Text>)}
              </Card>
            ))}
          </View>
        )
      ) : null}

      {tab === 'topics' && subjectId ? <TopicPanel subjectId={subjectId} lecturer /> : null}

      {tab === 'students' && membersQuery.isSuccess && members.length ? <Button
        label={vi ? 'Xuất danh sách sinh viên' : 'Export student list'}
        variant="secondary" loading={exportMembers.isPending} onPress={() => exportMembers.mutate()}
      /> : null}
      {tab === 'students' && exportMembers.isError ? <ErrorView message={extractApiErrorMessage(exportMembers.error)}
        onRetry={() => exportMembers.mutate()} /> : null}
      {tab === 'students' ? (
        membersQuery.isError ? <ErrorView message={extractApiErrorMessage(membersQuery.error)} onRetry={() => void membersQuery.refetch()} />
        : membersQuery.isLoading ? (
          <LoadingView />
        ) : members.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {members.map((m, idx) => (
              <Card key={String(m.studentId || m.id || m.user_id || idx)}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                  {String(m.fullName || m.full_name || m.email || (vi ? 'Sinh viên' : 'Student'))}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {[m.studentCode ?? m.student_code, m.email].filter(Boolean).join(' · ')}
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
