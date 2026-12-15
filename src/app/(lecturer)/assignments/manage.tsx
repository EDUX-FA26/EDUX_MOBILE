import React, { useState } from 'react';
import { downloadAndShareFile, pickDocumentAsset } from '../../../utils/fileHelper';
import { Alert, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { AssignmentApi, ClassApi } from '../../../services/api/studentAcademic.service';
import { useAuthStore } from '../../../store/authStore';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerAssignmentManageScreen() {
  const { classId: initialClassId, assignmentId } = useLocalSearchParams<{
    classId?: string;
    assignmentId?: string;
  }>();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const vi = language === 'vi';

  const [classInput, setClassId] = useState(initialClassId || '');
  const [titleInput, setTitle] = useState<string>();
  const [descriptionInput, setDescription] = useState<string>();
  const [deadlineInput, setDeadline] = useState<string>();
  const [defaultDeadline] = useState(() => new Date(Date.now() + 7 * 86400_000).toISOString());
  const [maxScoreInput, setMaxScore] = useState<string>();
  const [weightInput, setWeight] = useState<string>();
  const [aiRequiredInput, setAiRequired] = useState<boolean>();
  const [allowLateInput, setAllowLate] = useState<boolean>();
  const [saving, setSaving] = useState(false);

  const classesQuery = useQuery({
    queryKey: ['lecturer', 'classes', currentTenant?.schoolId, user?.id],
    queryFn: () => ClassApi.getMyClasses({ lecturerId: user?.id }),
  });

  const detailQuery = useQuery({
    queryKey: ['assignment', 'detail', currentTenant?.schoolId, assignmentId],
    queryFn: () => AssignmentApi.getDetail(assignmentId!),
    enabled: Boolean(assignmentId),
  });

  const materials = useQuery({
    queryKey: ['assignment', 'materials', currentTenant?.schoolId, assignmentId],
    queryFn: () => AssignmentApi.getAssignmentMaterials(assignmentId!),
    enabled: Boolean(assignmentId),
  });

  if (assignmentId && detailQuery.isLoading) return <LoadingView />;
  if (assignmentId && detailQuery.isError) return <ErrorView message={extractApiErrorMessage(detailQuery.error)} onRetry={() => void detailQuery.refetch()} />;

  const classesList: Array<Record<string, unknown>> =
    classesQuery.data?.data?.classes || classesQuery.data?.data || [];
  const assignment = detailQuery.data?.data ?? detailQuery.data;
  const classId = String(assignment?.class_id ?? (classInput || classesList[0]?.id || ''));
  const title = titleInput ?? String(assignment?.title ?? '');
  const description = descriptionInput ?? String(assignment?.description ?? '');
  const deadline = deadlineInput ?? String(assignment?.deadline ?? defaultDeadline);
  const maxScore = maxScoreInput ?? String(assignment?.max_score ?? 10);
  const weight = weightInput ?? String(assignment?.weight ?? 10);
  const aiRequired = aiRequiredInput ?? (assignment?.ai_declaration_required !== false);
  const allowLate = allowLateInput ?? Boolean(assignment?.allow_late_submission);

  const handleSave = async (publishStatus?: 'draft' | 'published' | 'closed') => {
    if (!classId || !title.trim()) {
      Alert.alert(t.common.errorGeneric, 'Vui lòng chọn lớp và nhập tiêu đề bài tập.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        class_id: classId,
        title: title.trim(),
        description: description.trim(),
        deadline,
        max_score: Number(maxScore) || 10,
        weight: Number(weight) || 0,
        ai_declaration_required: aiRequired,
        allow_late_submission: allowLate,
      };
      if (assignmentId) {
        await AssignmentApi.update(assignmentId, payload);
        if (publishStatus) {
          await AssignmentApi.updatePublishStatus(assignmentId, publishStatus);
        }
      } else {
        await AssignmentApi.create({ ...payload, ...(publishStatus ? { publish_status: publishStatus } : {}) });
      }
      await queryClient.invalidateQueries({ queryKey: ['lecturer'] });
      await queryClient.invalidateQueries({ queryKey: ['assignments'] });
      Alert.alert('EDUTRACK', 'Đã lưu bài tập thành công!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const runAssignmentAction = async (action: () => Promise<void>) => {
    setSaving(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };
  const confirmAction = (label: string, action: () => Promise<void>) => Alert.alert(label, title, [
    { text: t.common.cancel, style: 'cancel' },
    { text: t.common.confirm, style: 'destructive', onPress: () => void runAssignmentAction(action) },
  ]);

  return (
    <ScreenContainer>
      <AppHeader
        title={assignmentId ? 'Chỉnh sửa bài tập' : t.lecturer.createAssignment}
        showBack
      />

      {classesList.length > 0 && !assignmentId ? (
        <ChipBar
          selectedKey={classId}
          onSelect={setClassId}
          items={classesList.map((c) => ({
            key: String(c.id),
            label: String(c.class_code || c.name || 'Class'),
          }))}
        />
      ) : null}

      <Card>
        <InputField label="Title" value={title} onChangeText={setTitle} placeholder="Assignment title" />
        <InputField
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Instructions..."
        />
        <InputField
          label="Deadline (ISO-8601)"
          value={deadline}
          onChangeText={setDeadline}
          autoCapitalize="none"
        />
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <View style={{ flex: 1 }}>
            <InputField label="Max Score" value={maxScore} onChangeText={setMaxScore} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label="Weight (%)" value={weight} onChangeText={setWeight} keyboardType="numeric" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
            Require AI Audit Declaration
          </Text>
          <Switch value={aiRequired} onValueChange={setAiRequired} trackColor={{ true: colors.primary }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>
            Allow Late Submission
          </Text>
          <Switch value={allowLate} onValueChange={setAllowLate} trackColor={{ true: colors.primary }} />
        </View>

        <Button
          label={t.lecturer.publishAssignment}
          loading={saving}
          onPress={() => handleSave('published')}
        />
        <Button
          label={t.common.save + ' (Draft)'}
          variant="secondary"
          loading={saving}
          onPress={() => handleSave('draft')}
        />
        {assignmentId ? (
          <Button
            label={t.lecturer.closeAssignment}
            variant="outline"
            loading={saving}
            onPress={() => handleSave('closed')}
          />
        ) : null}
      </Card>
      {assignmentId ? <Card>
        <Text accessibilityRole="header" style={{ color: colors.text, fontWeight: '700' }}>
          {vi ? 'Tài liệu đính kèm' : 'Attachments'}
        </Text>
        {materials.isPending ? <LoadingView /> : materials.isError
          ? <ErrorView message={extractApiErrorMessage(materials.error)} onRetry={() => materials.refetch()} />
          : (materials.data?.data ?? []).map(item => <Card key={item.id}>
            <Text style={{ color: colors.text }}>{item.file_name}</Text>
            <Button label={vi ? 'Tải tệp' : 'Download'} variant="secondary" disabled={saving}
              onPress={() => void runAssignmentAction(async () => {
                const response = await AssignmentApi.getMaterialDownloadUrl(assignmentId, item.id);
                const url = response?.data?.url;
                if (!url) throw new Error(vi ? 'Không tìm thấy liên kết tải' : 'Download link unavailable');
                await downloadAndShareFile({ fileName: item.file_name, url });
              })} />
            <Button label={vi ? 'Xóa tài liệu' : 'Delete attachment'} variant="ghost" disabled={saving}
              onPress={() => confirmAction(vi ? 'Xóa tài liệu?' : 'Delete attachment?', async () => {
                await AssignmentApi.deleteAssignmentMaterial(assignmentId, item.id);
                await Promise.all([materials.refetch(), detailQuery.refetch()]);
              })} />
          </Card>)}
        <Button label={vi ? 'Tải tài liệu lên' : 'Upload attachment'} variant="secondary" disabled={saving}
          onPress={() => void runAssignmentAction(async () => {
            const file = await pickDocumentAsset();
            if (!file) return;
            await AssignmentApi.uploadAssignmentMaterial(assignmentId, file);
            await Promise.all([materials.refetch(), detailQuery.refetch()]);
          })} />
        <Button label={vi ? 'Xóa bài tập' : 'Delete assignment'} variant="ghost" disabled={saving}
          onPress={() => confirmAction(vi ? 'Xóa bài tập?' : 'Delete assignment?', async () => {
            await AssignmentApi.remove(assignmentId);
            await Promise.all([queryClient.invalidateQueries({ queryKey: ['lecturer'] }),
              queryClient.invalidateQueries({ queryKey: ['assignments'] })]);
            router.back();
          })} />
      </Card> : null}
    </ScreenContainer>
  );
}
