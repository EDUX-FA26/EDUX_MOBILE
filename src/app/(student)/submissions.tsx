import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../components/ui/StateViews';
import { extractApiErrorMessage } from '../../config/api';
import { useLanguage } from '../../locales';
import { SubmissionApi } from '../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';

const pageSize = 20;

export default function StudentSubmissionsScreen() {
  const schoolId = useSchoolStore(state => state.currentTenant?.schoolId);
  return <SubmissionList key={schoolId} schoolId={schoolId} />;
}

function SubmissionList({ schoolId }: { schoolId?: string }) {
  const { language, t } = useLanguage();
  const { colors } = useAppTheme();
  const [page, setPage] = useState(1);
  const vi = language === 'vi';
  const submissions = useQuery({
    queryKey: ['student', 'submissions', schoolId, page],
    queryFn: () => SubmissionApi.getMySubmissions({ page, limit: pageSize }),
    enabled: Boolean(schoolId),
  });
  const rows = submissions.data?.data ?? [];
  const pages = submissions.data?.pagination.totalPages;
  const status = (value: string) => {
    const labels: Record<string, string[]> = {
      draft: ['Bản nháp', 'Draft'],
      submitted: ['Đã nộp', 'Submitted'],
      reviewed: ['Đã nhận xét', 'Reviewed'],
      graded: ['Đã chấm điểm', 'Graded'],
      resubmission_requested: ['Yêu cầu nộp lại', 'Resubmission requested'],
      resubmit_requested: ['Yêu cầu nộp lại', 'Resubmission requested'],
    };
    return labels[value]?.[vi ? 0 : 1] ?? value;
  };

  return <ScreenContainer onRefresh={() => submissions.refetch()} refreshing={submissions.isRefetching}>
    <AppHeader title={vi ? 'Bài nộp của tôi' : 'My submissions'} showBack />
    {submissions.isPending ? <LoadingView /> : submissions.isError
      ? <ErrorView message={extractApiErrorMessage(submissions.error)} onRetry={() => submissions.refetch()} />
      : rows.length === 0 ? <EmptyView title={t.common.empty} /> : rows.map(row => <Card key={row.id}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>
          {row.assignment_title ?? (vi ? 'Bài tập' : 'Assignment')}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: SPACING.sm }}>
          {row.status ? <Badge label={status(row.status)} tone={row.status === 'graded' ? 'success' : 'info'} /> : null}
          {row.updated_at ? <Text style={{ color: colors.textMuted }}>
            {new Date(row.updated_at).toLocaleString(vi ? 'vi-VN' : 'en-US')}
          </Text> : null}
        </View>
        <Button label={vi ? 'Xem bài nộp' : 'View submission'} variant="secondary"
          disabled={!row.assignment_id}
          onPress={() => router.push({ pathname: '/(student)/assignments/[assignmentId]', params: { assignmentId: row.assignment_id } } as never)} />
      </Card>)}
    {page > 1 || (pages ?? 0) > 1 ? <View style={{ flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' }}>
      <Button label={vi ? 'Trang trước' : 'Previous page'} variant="secondary" disabled={page === 1}
        onPress={() => setPage(current => current - 1)} />
      <Button label={vi ? 'Trang sau' : 'Next page'} variant="secondary" disabled={!pages || page >= pages}
        onPress={() => setPage(current => current + 1)} />
    </View> : null}
  </ScreenContainer>;
}
