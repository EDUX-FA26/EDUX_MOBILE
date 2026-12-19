import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Calendar, FileText, FolderOpen, Users } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { downloadAndShareFile } from '../../../utils/fileHelper';
import { AssignmentApi, ClassApi, MaterialApi } from '../../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentClassDetailScreen() {
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const vi = language === 'vi';
  const [tab, setTab] = useState<'overview' | 'assignments' | 'slots' | 'members'>('assignments');

  const classQuery = useQuery({
    queryKey: ['class', 'detail', currentTenant?.schoolId, classId],
    queryFn: () => ClassApi.getClassDetail(classId),
    enabled: Boolean(classId),
  });

  const assignQuery = useQuery({
    queryKey: ['class', 'assignments', currentTenant?.schoolId, classId],
    queryFn: () => AssignmentApi.list({ class_id: classId, limit: 50 }),
    enabled: Boolean(classId),
  });

  const slotsQuery = useQuery({
    queryKey: ['class', 'slots', currentTenant?.schoolId, classId],
    queryFn: () => ClassApi.getClassSlots(classId),
    enabled: Boolean(classId) && tab === 'slots',
  });

  const membersQuery = useQuery({
    queryKey: ['class', 'members', currentTenant?.schoolId, classId],
    queryFn: () => ClassApi.getClassMembers(classId),
    enabled: Boolean(classId) && tab === 'members',
  });

  if (classQuery.isLoading) return <LoadingView />;

  const cls = classQuery.data?.data?.class || classQuery.data?.data || classQuery.data || {};
  const assignments = Array.isArray(assignQuery.data?.data?.assignments)
    ? assignQuery.data.data.assignments
    : Array.isArray(assignQuery.data?.data)
      ? assignQuery.data.data
      : [];
  const slots = Array.isArray(slotsQuery.data?.data) ? slotsQuery.data.data : [];
  const members = Array.isArray(membersQuery.data?.data?.members)
    ? membersQuery.data.data.members
    : Array.isArray(membersQuery.data?.data)
      ? membersQuery.data.data
      : [];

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
          label={vi ? 'Tài liệu' : 'Materials'}
          variant="secondary"
          style={{ flex: 1 }}
          icon={<FolderOpen size={16} color={colors.primaryDark} />}
          onPress={() => router.push(`/(shared)/materials/${classId}` as never)}
        />
        <Button
          label={t.common.projects}
          variant="outline"
          style={{ flex: 1 }}
          onPress={() => router.push('/(shared)/projects' as never)}
        />
      </View>

      <ChipBar
        selectedKey={tab}
        onSelect={(k) => setTab(k as typeof tab)}
        items={[
          { key: 'assignments', label:  `${vi ? 'Bài tập' : 'Assignments'} (${assignments.length})` },
          { key: 'overview', label: vi ? 'Tổng quan' : 'Overview' },
          { key: 'slots', label: vi ? 'Lịch học' : 'Sessions' },
          { key: 'members', label: vi ? 'Thành viên' : 'Members' },
        ]}
      />

      {tab === 'overview' ? (
        <Card>
          <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
            {String(cls.class_code || '')} — {String(cls.subject_name || cls.subject?.name || '')}
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            {vi ? 'Giảng viên' : 'Lecturer'} · {String(cls.lecturer_name || cls.lecturer?.full_name || 'N/A')}
          </Text>
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            {vi ? 'Học kỳ' : 'Semester'} · {String(cls.semester_name || cls.semester?.name || 'N/A')}
          </Text>
          {cls.schedule_text ? (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>{vi ? 'Lịch học' : 'Schedule'} · {String(cls.schedule_text)}</Text>
          ) : null}
        </Card>
      ) : null}

      {tab === 'assignments' ? (
        assignQuery.isError ? <ErrorView message={extractApiErrorMessage(assignQuery.error)} onRetry={() => void assignQuery.refetch()} /> : assignQuery.isLoading ? <LoadingView /> : assignments.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {assignments.map((a: Record<string, unknown>) => (
              <Pressable key={String(a.id)} onPress={() => router.push(`/(student)/assignments/${a.id}` as never)}>
                <Card>
                  <View style={styles.row}>
                    <FileText size={20} color={colors.primary} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                        {String(a.title || 'Assignment')}
                      </Text>
                      {a.deadline ? (
                        <Text style={{ fontSize: 12, color: colors.textMuted }}>
                          {vi ? 'Hạn nộp' : 'Due'} · {new Date(String(a.deadline)).toLocaleString(vi ? 'vi-VN' : 'en-US')}
                        </Text>
                      ) : null}
                    </View>
                    <Badge label={String(a.publish_status || 'published')} tone="info" />
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )
      ) : null}

      {tab === 'slots' ? (
        slotsQuery.isError ? <ErrorView message={extractApiErrorMessage(slotsQuery.error)} onRetry={() => void slotsQuery.refetch()} /> : slotsQuery.isLoading ? (
          <LoadingView />
        ) : slots.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {slots.map((s: Record<string, unknown>, idx: number) => (
              <Card key={String(s.id || idx)}>
                <View style={styles.row}>
                  <Calendar size={18} color={colors.primary} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {vi ? 'Buổi' : 'Session'} {String(s.slot_number ?? idx + 1)} {String(s.title || '')}
                    </Text>
                    {s.date ? (
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {new Date(String(s.date)).toLocaleDateString(vi ? 'vi-VN' : 'en-US')} {s.time ? `• ${String(s.time)}` : ''}
                      </Text>
                    ) : null}
                    {s.content ? (
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>{String(s.content)}</Text>
                    ) : null}
                    {Array.isArray(s.assignments) && s.assignments.filter(a => a.id && a.publish_status !== 'draft').map(a =>
                      <Button key={'assignment-' + a.id} variant="secondary" multilineLabel label={a.title}
                        onPress={() => router.push(('/(student)/assignments/' + a.id) as never)} />)}
                    {Array.isArray(s.materials) && s.materials.filter(m => m.id).map(m =>
                      <Button key={'material-' + m.id} variant="secondary" multilineLabel label={t.common.download + ' · ' + (m.title || m.file_name)}
                        onPress={async () => {
                          try {
                            const response = await MaterialApi.getMaterialDownloadUrl(m.id);
                            const url = response.data?.url ?? response.download_url ?? response.url;
                            if (!url) throw new Error(t.common.errorGeneric);
                            await downloadAndShareFile({ url, fileName: m.file_name || m.title || 'material' });
                          } catch (error) { Alert.alert('EDUX', extractApiErrorMessage(error)); }
                        }} />)}
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )
      ) : null}

      {tab === 'members' ? (
        membersQuery.isError ? <ErrorView message={extractApiErrorMessage(membersQuery.error)} onRetry={() => void membersQuery.refetch()} /> : membersQuery.isLoading ? (
          <LoadingView />
        ) : members.length === 0 ? (
          <EmptyView title={t.common.empty} />
        ) : (
          <View style={{ gap: SPACING.sm }}>
            {members.map((m: Record<string, unknown>, idx: number) => (
              <Card key={String(m.studentId || m.id || m.user_id || idx)}>
                <View style={styles.row}>
                  <Users size={18} color={colors.info} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {String(m.fullName || m.full_name || m.username || m.email || 'Member')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>{[m.studentCode ?? m.student_code, m.email].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Badge label={String(m.role || 'student')} tone="neutral" />
                </View>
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
