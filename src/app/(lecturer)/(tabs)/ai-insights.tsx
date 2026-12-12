import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, HeartPulse, RefreshCw, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerAiInsightsScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [chosenClassId, setSelectedClassId] = useState('');
  const [notifyMsg, setNotifyMsg] = useState('');
  const [refreshingAi, setRefreshingAi] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);

  const classesQuery = useQuery({
    queryKey: ['lecturer', 'classes', currentTenant?.schoolId, user?.id],
    queryFn: () => ClassApi.getMyClasses({ lecturerId: user?.id }),
  });

  const classesRaw = classesQuery.data?.data?.classes || classesQuery.data?.data || [];
  const classes: Array<Record<string, unknown>> = Array.isArray(classesRaw) ? classesRaw : [];

  const selectedClassId = classes.some(row => String(row.id) === chosenClassId) ? chosenClassId : String(classes[0]?.id ?? '');

  const advisorQuery = useQuery({
    queryKey: ['lecturer', 'ai-advisor', currentTenant?.schoolId, selectedClassId],
    queryFn: () => ClassApi.getClassAiAdvisor(selectedClassId),
    enabled: Boolean(selectedClassId),
  });

  const healthQuery = useQuery({
    queryKey: ['lecturer', 'health', currentTenant?.schoolId, selectedClassId],
    queryFn: () => ClassApi.getClassHealthSnapshot(selectedClassId),
    enabled: Boolean(selectedClassId),
  });

  const handleRefreshAdvisor = async () => {
    if (!selectedClassId) return;
    setRefreshingAi(true);
    try {
      await ClassApi.refreshClassAiAdvisor(selectedClassId);
      await queryClient.invalidateQueries({
        queryKey: ['lecturer', 'ai-advisor', currentTenant?.schoolId, selectedClassId],
      });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setRefreshingAi(false);
    }
  };

  const handleBulkNotify = async () => {
    if (!selectedClassId || !notifyMsg.trim()) return;
    setSendingAlert(true);
    try {
      await ClassApi.sendClassHealthNotification(selectedClassId, {
        message: notifyMsg.trim(),
        title: t.lecturer.classHealth,
      });
      setNotifyMsg('');
      Alert.alert('EDUTRACK', 'Đã gửi thông báo học tập tới sinh viên cần theo dõi.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSendingAlert(false);
    }
  };

  if (classesQuery.isLoading) return <LoadingView />;

  const advisor = advisorQuery.data?.data || advisorQuery.data || {};
  const health = healthQuery.data?.data || healthQuery.data || {};

  return (
    <ScreenContainer
      refreshing={advisorQuery.isRefetching || healthQuery.isRefetching}
      onRefresh={() => {
        advisorQuery.refetch();
        healthQuery.refetch();
      }}
    >
      <AppHeader title={t.lecturer.tabAi} portalLabel={currentTenant?.schoolName} />

      {classes.length > 0 ? (
        <ChipBar
          selectedKey={selectedClassId}
          onSelect={setSelectedClassId}
          items={classes.map((c) => ({
            key: String(c.id),
            label: String(c.class_code || c.name || 'Class'),
          }))}
        />
      ) : (
        <EmptyView title={t.common.empty} />
      )}

      {selectedClassId ? (
        <View style={{ gap: SPACING.md }}>
          <Card highlighted>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Sparkles size={20} color={colors.primary} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                  {t.lecturer.aiAdvisor}
                </Text>
              </View>
              {advisor?.status ? <Badge label={String(advisor.status)} tone="ai" /> : null}
            </View>

            {advisorQuery.isError ? (
              <ErrorView
                message={extractApiErrorMessage(advisorQuery.error)}
                onRetry={() => advisorQuery.refetch()}
              />
            ) : (
              <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 20 }}>
                {String(
                  advisor?.summary ||
                    advisor?.analysis?.summary ||
                    advisor?.message ||
                    'Chưa có phân tích AI cho lớp này.'
                )}
              </Text>
            )}

            <Button
              label={t.lecturer.refreshAdvisor}
              variant="secondary"
              icon={<RefreshCw size={16} color={colors.primaryDark} />}
              loading={refreshingAi}
              onPress={handleRefreshAdvisor}
            />
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <HeartPulse size={20} color={colors.error} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                {t.lecturer.classHealth}
              </Text>
            </View>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              At-Risk Students: {String(health?.atRiskCount ?? health?.at_risk_students?.length ?? 0)} •{' '}
              Submission Rate: {String(health?.submissionRate ?? health?.submission_rate ?? 'N/A')}
            </Text>
            <InputField
              label={t.lecturer.notifyStudents}
              placeholder="Nhắc nhở tiến độ nộp bài hoặc ôn tập..."
              value={notifyMsg}
              onChangeText={setNotifyMsg}
              multiline
            />
            <Button
              label={t.lecturer.notifyStudents}
              variant="outline"
              icon={<Bell size={16} color={colors.primary} />}
              loading={sendingAlert}
              onPress={handleBulkNotify}
            />
          </Card>
        </View>
      ) : null}
    </ScreenContainer>
  );
}
