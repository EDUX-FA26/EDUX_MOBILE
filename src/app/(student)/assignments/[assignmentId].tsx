import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileUp, ShieldCheck, Sparkles, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView } from '../../../components/ui/StateViews';
import {
  AssignmentApi,
  MobileFileAsset,
  SubmissionApi,
} from '../../../services/api/studentAcademic.service';
import {
  AuditScope,
  COMPUTATIONAL_THINKING_KEYS,
  ComputationalThinkingKey,
  createEmptyScope,
  normalizeAuditData,
  RUBRIC_LABELS,
  serializeSubmissionNote,
} from '../../../utils/aiAuditHelper';
import { downloadAndShareFile, pickDocumentAsset } from '../../../utils/fileHelper';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

const DECISION_OPTIONS = ['Fully Accepted', 'Partially Modified', 'Heavily Adapted', 'Rejected'];

export default function StudentAssignmentDetailScreen() {
  const { assignmentId } = useLocalSearchParams<{ assignmentId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();

  const [tab, setTab] = useState<'submit' | 'ai_audit' | 'result'>('submit');
  const [pickedFile, setPickedFile] = useState<MobileFileAsset | null>(null);
  const [noAiUsedEdit, setNoAiUsed] = useState<boolean>();
  const [noAiNoteEdit, setNoAiNote] = useState<string>();
  const [scopeEdits, setScopes] = useState<AuditScope[]>();
  const [activeDim, setActiveDim] = useState<ComputationalThinkingKey>('decomposition');
  const [sanityResult, setSanityResult] = useState<Record<string, unknown> | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const assignQuery = useQuery({
    queryKey: ['assignment', 'detail', currentTenant?.schoolId, assignmentId],
    queryFn: () => AssignmentApi.getDetail(assignmentId),
    enabled: Boolean(assignmentId),
  });

  const subQuery = useQuery({
    queryKey: ['submission', 'mine', currentTenant?.schoolId, assignmentId],
    queryFn: async () => {
      const listRes = await SubmissionApi.getMySubmissions({ assignment_id: assignmentId });
      const first = listRes?.data?.[0];
      if (!first?.id) return null;
      const detail = await SubmissionApi.getSubmissionById(first.id, true);
      return { ...first, ...(detail?.data || {}) };
    },
    enabled: Boolean(assignmentId),
  });

  if (assignQuery.isLoading || subQuery.isLoading) return <LoadingView />;

  const assignment = assignQuery.data?.data || assignQuery.data || {};
  const submission = subQuery.data;
  const subStatus = String(submission?.status || '').toLowerCase();
  const isResubmitRequested =
    subStatus === 'resubmission_requested' || subStatus === 'resubmit_requested';
  const isGraded = !isResubmitRequested && (submission?.score != null || subStatus === 'graded');

  const materials: Array<Record<string, unknown>> =
    Array.isArray(assignment.materials) && assignment.materials.length > 0
      ? assignment.materials
      : Array.isArray(assignment.attachments)
        ? assignment.attachments
        : [];

  const latestVer =
    submission?.versions?.find((v: { is_latest?: boolean }) => v.is_latest) ||
    submission?.versions?.[0];
  const savedAudit = normalizeAuditData(latestVer?.note || submission?.latest_note || submission?.note);
  const scopes = scopeEdits ?? savedAudit.scopes;
  const noAiUsed = noAiUsedEdit ?? Boolean(submission?.no_ai_used ?? savedAudit.no_ai_used);
  const noAiNote = noAiNoteEdit ?? String(submission?.no_ai_note ?? savedAudit.no_ai_note ?? '');
  let serverFiles: Array<Record<string, unknown>> = [];
  const rawFiles = latestVer?.files || submission?.latest_files;
  if (typeof rawFiles === 'string') {
    try {
      serverFiles = JSON.parse(rawFiles);
    } catch {
      serverFiles = [];
    }
  } else if (Array.isArray(rawFiles)) {
    serverFiles = rawFiles;
  }

  const currentScope = scopes[0] || createEmptyScope(0);
  const currentDimValue = currentScope.declarations[activeDim];

  const updateDimension = (field: string, val: string) => {
    setScopes((prev) => {
      const next = [...(prev ?? scopes)];
      const target = next[0] || createEmptyScope(0);
      const updatedDim = {
        ...target.declarations[activeDim],
        [field]: val,
        ...(field === 'tool' ? { aiTool: val } : {}),
        ...(field === 'response' ? { responseSummary: val } : {}),
        ...(field === 'reflection' ? { studentReflection: val } : {}),
      };
      next[0] = {
        ...target,
        declarations: {
          ...target.declarations,
          [activeDim]: updatedDim,
        },
      };
      return next;
    });
  };

  const handleDownloadMaterial = async (material: Record<string, unknown>) => {
    try {
      setBusyAction('download');
      const res = await AssignmentApi.getMaterialDownloadUrl(assignmentId, String(material.id));
      const url = res?.data?.url || res?.url || String(material.url || '');
      if (!url) throw new Error('Không tìm thấy liên kết tải tài liệu.');
      await downloadAndShareFile({
        url,
        fileName: String(material.file_name || 'material'),
      });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handlePickAndUploadDraft = async () => {
    try {
      const asset = await pickDocumentAsset();
      if (!asset) return;
      setPickedFile(asset);
      setBusyAction('draft-file');
      await SubmissionApi.saveDraftFile(assignmentId, asset);
      await queryClient.invalidateQueries({ queryKey: ['submission', 'mine', currentTenant?.schoolId, assignmentId] });
      Alert.alert('EDUTRACK', 'Đã lưu file bản nháp.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveDraftFile = async () => {
    setBusyAction('remove-file');
    try {
      await SubmissionApi.removeDraftFile(assignmentId);
      setPickedFile(null);
      await queryClient.invalidateQueries({ queryKey: ['submission', 'mine', currentTenant?.schoolId, assignmentId] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveDeclarations = async (isSupplement = false) => {
    setBusyAction('save-decl');
    try {
      const note = serializeSubmissionNote({
        scopes,
        no_ai_used: noAiUsed,
        no_ai_note: noAiNote,
        isDraft: !isSupplement,
      });
      const payload = {
        scopes,
        ai_declarations: scopes[0].declarations,
        note,
        no_ai_used: noAiUsed,
        no_ai_note: noAiNote || null,
      };
      if (isSupplement) {
        await SubmissionApi.supplementDeclarations(assignmentId, payload);
      } else {
        await SubmissionApi.saveDraftDeclarations(assignmentId, payload);
      }
      await queryClient.invalidateQueries({ queryKey: ['submission', 'mine', currentTenant?.schoolId, assignmentId] });
      Alert.alert('EDUTRACK', 'Đã lưu khai báo AI thành công.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSanityCheck = async () => {
    setBusyAction('sanity');
    try {
      const res = await SubmissionApi.runSanityCheck(assignmentId, {
        scopes,
        ai_declarations: scopes[0].declarations,
        no_ai_used: noAiUsed,
        no_ai_note: noAiNote || null,
      });
      setSanityResult(res?.data || res);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitFinal = () => {
    Alert.alert(t.student.submitFinal, 'Xác nhận nộp bài chính thức tới giảng viên?', [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.confirm,
        onPress: async () => {
          setBusyAction('submit-final');
          try {
            const note = serializeSubmissionNote({
              scopes,
              no_ai_used: noAiUsed,
              no_ai_note: noAiNote,
              isDraft: false,
              isEdit: Boolean(submission),
            });
            await SubmissionApi.submitFinal(assignmentId, {
              file: pickedFile,
              note,
              no_ai_used: noAiUsed,
              no_ai_note: noAiNote || null,
            });
            await queryClient.invalidateQueries({ queryKey: ['submission', 'mine', currentTenant?.schoolId, assignmentId] });
            await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            Alert.alert('EDUTRACK', 'Đã nộp bài thành công!');
          } catch (err) {
            Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
          } finally {
            setBusyAction(null);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer
      refreshing={assignQuery.isRefetching || subQuery.isRefetching}
      onRefresh={() => {
        assignQuery.refetch();
        subQuery.refetch();
      }}
    >
      <AppHeader
        title={String(assignment.title || t.student.assignmentDetail)}
        subtitle={String(assignment.class_name || assignment.subject_name || '')}
        showBack
      />

      {assignQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(assignQuery.error)} onRetry={() => assignQuery.refetch()} />
      ) : null}

      {isResubmitRequested ? (
        <Card style={{ borderColor: colors.warning, backgroundColor: colors.warningSoft }}>
          <Text style={{ fontWeight: '800', color: colors.warning }}>{t.student.resubmitRequired}</Text>
          {submission?.resubmit_reason ? (
            <Text style={{ fontSize: 13, color: colors.text }}>{String(submission.resubmit_reason)}</Text>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Badge label={submission?.status ? String(submission.status) : 'Not Submitted'} tone={isGraded ? 'success' : 'primary'} />
          {assignment.deadline ? (
            <Text style={{ fontSize: 12, color: colors.textMuted }}>
              Due: {new Date(String(assignment.deadline)).toLocaleString()}
            </Text>
          ) : null}
        </View>
        {assignment.description ? (
          <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
            {String(assignment.description)}
          </Text>
        ) : null}
        {materials.map((m) => (
          <Button
            key={String(m.id)}
            label={`${t.common.download}: ${String(m.file_name || 'Attachment')}`}
            variant="outline"
            icon={<Download size={16} color={colors.primary} />}
            loading={busyAction === 'download'}
            onPress={() => handleDownloadMaterial(m)}
          />
        ))}
      </Card>

      <ChipBar
        selectedKey={tab}
        onSelect={(k) => setTab(k as typeof tab)}
        items={[
          { key: 'submit', label: t.student.submissionTab },
          { key: 'ai_audit', label: t.student.aiAuditTab },
          { key: 'result', label: t.student.resultTab },
        ]}
      />

      {tab === 'submit' ? (
        <Card>
          <View style={styles.switchRow}>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: colors.text }}>
              {t.student.noAiUsed}
            </Text>
            <Switch value={noAiUsed} onValueChange={setNoAiUsed} trackColor={{ true: colors.primary }} />
          </View>

          {noAiUsed ? (
            <InputField
              label={t.student.noAiUsed}
              placeholder={t.student.noAiNotePlaceholder}
              multiline
              value={noAiNote}
              onChangeText={setNoAiNote}
            />
          ) : null}

          {serverFiles.length > 0 ? (
            <View style={[styles.fileBox, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
              <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.text }} numberOfLines={1}>
                {String(serverFiles[0].name || serverFiles[0].filename || 'Uploaded File')}
              </Text>
              <Pressable onPress={handleRemoveDraftFile} disabled={busyAction !== null}>
                <Trash2 size={18} color={colors.error} />
              </Pressable>
            </View>
          ) : pickedFile ? (
            <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600' }}>
              Selected: {pickedFile.name}
            </Text>
          ) : null}

          <Button
            label={t.student.saveDraftFile}
            variant="outline"
            icon={<FileUp size={16} color={colors.primary} />}
            loading={busyAction === 'draft-file'}
            onPress={handlePickAndUploadDraft}
          />

          <Button
            label={t.student.runSanityCheck}
            variant="secondary"
            icon={<Sparkles size={16} color={colors.primaryDark} />}
            loading={busyAction === 'sanity'}
            onPress={handleSanityCheck}
          />

          {sanityResult ? (
            <Card highlighted>
              <Badge label="AI Sanity Check" tone="ai" />
              <Text style={{ fontSize: 13, color: colors.text }}>
                {String(
                  sanityResult.summary ||
                    sanityResult.message ||
                    sanityResult.feedback ||
                    JSON.stringify(sanityResult, null, 2)
                )}
              </Text>
            </Card>
          ) : null}

          <Button
            label={t.student.submitFinal}
            icon={<ShieldCheck size={16} color="#FFFFFF" />}
            loading={busyAction === 'submit-final'}
            onPress={handleSubmitFinal}
          />
        </Card>
      ) : null}

      {tab === 'ai_audit' ? (
        <View style={{ gap: SPACING.md }}>
          <ChipBar
            selectedKey={activeDim}
            onSelect={(k) => setActiveDim(k as ComputationalThinkingKey)}
            items={COMPUTATIONAL_THINKING_KEYS.map((k) => ({
              key: k,
              label: language === 'vi' ? RUBRIC_LABELS[k].vi.split(' (')[0] : RUBRIC_LABELS[k].en,
            }))}
          />
          <Card>
            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
              {language === 'vi' ? RUBRIC_LABELS[activeDim].vi : RUBRIC_LABELS[activeDim].en}
            </Text>

            <InputField
              label="AI Tool (ChatGPT, Claude, Copilot...)"
              placeholder="ChatGPT / Claude / Gemini"
              value={currentDimValue.tool}
              onChangeText={(v) => updateDimension('tool', v)}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
              Decision
            </Text>
            <ChipBar
              selectedKey={currentDimValue.decision || 'Partially Modified'}
              onSelect={(d) => updateDimension('decision', d)}
              items={DECISION_OPTIONS.map((d) => ({ key: d, label: d }))}
            />

            <InputField
              label="Prompt đã sử dụng"
              placeholder="Nhập prompt bạn đã gửi cho AI..."
              multiline
              value={currentDimValue.prompt}
              onChangeText={(v) => updateDimension('prompt', v)}
            />

            <InputField
              label="Tóm tắt phản hồi của AI"
              placeholder="AI đã gợi ý gì?"
              multiline
              value={currentDimValue.response}
              onChangeText={(v) => updateDimension('response', v)}
            />

            <InputField
              label="Phản tư & chỉnh sửa của sinh viên (Reflection)"
              placeholder="Bạn đã kiểm chứng và chỉnh sửa kết quả AI thế nào?"
              multiline
              value={currentDimValue.reflection}
              onChangeText={(v) => updateDimension('reflection', v)}
            />

            <Button
              label={t.common.save + ' Draft AI'}
              variant="secondary"
              loading={busyAction === 'save-decl'}
              onPress={() => handleSaveDeclarations(false)}
            />

            {submission && submission.status !== 'draft' ? (
              <Button
                label={t.student.supplementAi}
                variant="outline"
                loading={busyAction === 'save-decl'}
                onPress={() => handleSaveDeclarations(true)}
              />
            ) : null}
          </Card>
        </View>
      ) : null}

      {tab === 'result' ? (
        <Card>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
            {t.student.resultTab}
          </Text>
          {isGraded ? (
            <>
              <Text style={{ fontSize: 28, fontWeight: '900', color: colors.primary }}>
                {String(submission?.score ?? 0)} / {String(assignment.max_score ?? 10)}
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary }}>
                {String(submission?.feedback || 'Đã chấm điểm.')}
              </Text>
              <Button
                label={t.student.studyPlanner}
                variant="secondary"
                onPress={() => router.push('/(student)/learning/study-planner' as never)}
              />
            </>
          ) : (
            <Text style={{ fontSize: 13, color: colors.textMuted }}>
              {submission ? 'Bài nộp đang chờ giảng viên chấm điểm.' : 'Bạn chưa nộp bài tập này.'}
            </Text>
          )}
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  fileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
  },
});
