import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Card, ChipBar } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { AssignmentApi, SubmissionApi } from '../../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerGradingQueueScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [chosenAssignId, setSelectedAssignId] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const assignQuery = useQuery({
    queryKey: ['lecturer', 'assignments', currentTenant?.schoolId],
    queryFn: () => AssignmentApi.list({ limit: 30, page: 1 }),
  });

  const assignmentsRaw =
    assignQuery.data?.data?.assignments || assignQuery.data?.data || [];
  const assignments: Array<Record<string, unknown>> = Array.isArray(assignmentsRaw) ? assignmentsRaw : [];

  const selectedAssignId = assignments.some(row => String(row.id) === chosenAssignId) ? chosenAssignId : String(assignments[0]?.id ?? '');

  const subsQuery = useQuery({
    queryKey: ['lecturer', 'submissions', currentTenant?.schoolId, selectedAssignId, statusFilter],
    queryFn: () =>
      SubmissionApi.getAssignmentSubmissions(
        selectedAssignId,
        statusFilter === 'all' ? {} : { status: statusFilter }
      ),
    enabled: Boolean(selectedAssignId),
  });

  if (assignQuery.isLoading) return <LoadingView />;

  const subsRaw = subsQuery.data?.data?.submissions || subsQuery.data?.data || [];
  const submissions: Array<Record<string, unknown>> = Array.isArray(subsRaw) ? subsRaw : [];

  return (
    <ScreenContainer
      refreshing={subsQuery.isRefetching}
      onRefresh={() => subsQuery.refetch()}
    >
      <AppHeader title={t.lecturer.tabGrading} portalLabel={currentTenant?.schoolName} />

      {assignments.length > 0 ? (
        <ChipBar
          selectedKey={selectedAssignId}
          onSelect={setSelectedAssignId}
          items={assignments.map((a) => ({
            key: String(a.id),
            label: String(a.title || 'Assignment').slice(0, 22),
          }))}
        />
      ) : null}

      <ChipBar
        selectedKey={statusFilter}
        onSelect={setStatusFilter}
        items={[
          { key: 'all', label: t.common.all },
          { key: 'submitted', label: 'Submitted' },
          { key: 'graded', label: 'Graded' },
          { key: 'resubmission_requested', label: 'Resubmit' },
        ]}
      />

      {subsQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(subsQuery.error)} onRetry={() => subsQuery.refetch()} />
      ) : null}

      {subsQuery.isLoading ? (
        <LoadingView />
      ) : submissions.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {submissions.map((s) => (
            <Pressable
              key={String(s.id)}
              onPress={() =>
                router.push({
                  pathname: `/(lecturer)/grading/${s.id}`,
                  params: { assignmentId: selectedAssignId },
                } as never)
              }
            >
              <Card>
                <View style={styles.row}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                      {String(s.student_name || s.full_name || s.student_code || 'Student')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {s.score != null ? `Score: ${String(s.score)}` : 'Pending grade'}
                    </Text>
                  </View>
                  <Badge
                    label={String(s.status || 'submitted')}
                    tone={s.status === 'graded' ? 'success' : 'warning'}
                  />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
