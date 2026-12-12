import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, RotateCcw, Send, Sparkles } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { SubmissionApi } from '../../../services/api/studentAcademic.service';
import { GradingApi } from '../../../services/api/grading.service';
import {
  COMPUTATIONAL_THINKING_KEYS,
  ComputationalThinkingKey,
  normalizeAuditData,
  RUBRIC_LABELS,
} from '../../../utils/aiAuditHelper';
import { downloadAndShareFile } from '../../../utils/fileHelper';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerGradingDetailScreen() {
  const { submissionId } = useLocalSearchParams<{ submissionId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();

  const [scoreEdits, setScores] = useState<Partial<Record<ComputationalThinkingKey, number>>>({});
  const [feedbackEdit, setFeedback] = useState<string>();
  const [savedGradeId, setExistingGradeId] = useState<string>();
  const [aiAuditResult, setAiAuditResult] = useState<Record<string, unknown> | null>(null);
  const [resubmitReason, setResubmitReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const subQuery = useQuery({
    queryKey: ['lecturer', 'submission-detail', currentTenant?.schoolId, submissionId],
    queryFn: () => SubmissionApi.getSubmissionById(submissionId, true),
    enabled: Boolean(submissionId),
  });

  const reviewTopicsQuery = useQuery({
    queryKey: ['lecturer', 'review-topics', currentTenant?.schoolId, submissionId],
    queryFn: () => GradingApi.getSubmissionReviewTopics(submissionId),
    enabled: Boolean(submissionId),
  });

  const sub = subQuery.data?.data || subQuery.data || {};
  const latestVer =
    sub?.versions?.find((v: { is_latest?: boolean }) => v.is_latest) || sub?.versions?.[0];

  const existingGradeId = savedGradeId ?? sub.grade_id ?? sub.grade?.id;
  const feedback = feedbackEdit ?? String(sub.feedback ?? sub.grade?.feedback ?? '');
  const rubric = sub.rubrics ?? sub.grade?.rubrics;
  const scores = {
    decomposition: Number(rubric?.decomposition ?? rubric?.DECOMPOSITION ?? 0),
    pattern_recognition: Number(rubric?.pattern_recognition ?? rubric?.pattern ?? 0),
    abstraction: Number(rubric?.abstraction ?? 0),
    algorithmic_thinking: Number(rubric?.algorithmic_thinking ?? rubric?.algorithmic ?? 0),
    reflection: Number(rubric?.reflection ?? 0),
    ...scoreEdits,
  };

  if (subQuery.isLoading) return <LoadingView />;

  const auditData = normalizeAuditData(latestVer?.note || sub.latest_note || sub.note);
  const totalScore = Number(
    COMPUTATIONAL_THINKING_KEYS.reduce((sum, key) => sum + (Number(scores[key]) || 0), 0).toFixed(2)
  );

  let files: Array<Record<string, unknown>> = [];
  const rawFiles = latestVer?.files || sub.latest_files;
  if (typeof rawFiles === 'string') {
    try {
      files = JSON.parse(rawFiles);
    } catch {
      files = [];
    }
  } else if (Array.isArray(rawFiles)) {
    files = rawFiles;
  }

  const handleDownloadFile = async (f: Record<string, unknown>) => {
    setBusy('download');
    try {
      const fileRes = await SubmissionApi.getSubmissionFile(submissionId, String(f.id));
      const url = fileRes?.data?.url || fileRes?.url || String(f.url || '');
      if (!url) throw new Error('Không tìm thấy file URL.');
      await downloadAndShareFile({ url, fileName: String(f.name || f.filename || 'submission') });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleRunAiRubric = async () => {
    setBusy('ai-rubric');
    try {
      const res = await GradingApi.runAiRubricAudit(submissionId, {});
      setAiAuditResult(res?.data || res);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleSaveOrPublish = async (isDraft: boolean) => {
    setBusy(isDraft ? 'draft' : 'publish');
    try {
      const safeScore = Math.min(10, Math.max(0, totalScore));
      const payload = {
        submissionId,
        submission_id: submissionId,
        score: safeScore,
        maxScore: 10,
        max_score: 10,
        feedback,
        rubrics: {
          ...scores,
          pattern: scores.pattern_recognition,
          algorithmic: scores.algorithmic_thinking,
        },
        isDraft,
      };
      if (existingGradeId) {
        await GradingApi.updateGrade(existingGradeId, payload);
      } else {
        const res = await GradingApi.createGrade(payload);
        if (res?.data?.id) setExistingGradeId(String(res.data.id));
      }
      await queryClient.invalidateQueries({ queryKey: ['lecturer'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      Alert.alert('EDUTRACK', isDraft ? 'Đã lưu nháp điểm.' : 'Đã công bố điểm chính thức!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleRequestResubmit = async () => {
    if (!resubmitReason.trim()) {
      Alert.alert('Resubmission', 'Vui lòng nhập lý do yêu cầu sinh viên nộp lại.');
      return;
    }
    setBusy('resubmit');
    try {
      await GradingApi.reviewSubmission(submissionId, {
        status: 'resubmission_requested',
        resubmit_reason: resubmitReason.trim(),
        note: resubmitReason.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['lecturer'] });
      Alert.alert('EDUTRACK', 'Đã gửi yêu cầu nộp lại cho sinh viên.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const reviewTopics =
    reviewTopicsQuery.data?.data?.topics || reviewTopicsQuery.data?.data || [];

  return (
    <ScreenContainer>
      <AppHeader
        title={String(sub.student_name || sub.full_name || 'Submission Review')}
        subtitle={String(sub.assignment_title || '')}
        showBack
      />

      {subQuery.isError ? (
        <ErrorView message={extractApiErrorMessage(subQuery.error)} onRetry={() => subQuery.refetch()} />
      ) : null}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Badge label={String(sub.status || 'submitted')} tone="warning" />
          <Badge
            label={auditData.no_ai_used ? 'No AI Used' : 'AI Declared'}
            tone={auditData.no_ai_used ? 'info' : 'ai'}
          />
        </View>
        {files.map((f, idx) => (
          <Button
            key={String(f.id || idx)}
            label={`${t.common.download}: ${String(f.name || f.filename || 'Submission File')}`}
            variant="outline"
            icon={<Download size={16} color={colors.primary} />}
            loading={busy === 'download'}
            onPress={() => handleDownloadFile(f)}
          />
        ))}
      </Card>

      <Card highlighted>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          AI Declaration Overview
        </Text>
        {auditData.no_ai_used ? (
          <Text style={{ fontSize: 13, color: colors.textSecondary }}>
            {auditData.no_ai_note || 'Sinh viên xác nhận tự thực hiện không sử dụng AI.'}
          </Text>
        ) : (
          COMPUTATIONAL_THINKING_KEYS.map((key) => {
            const dim = auditData.declarations[key];
            return (
              <View key={key} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primaryDark }}>
                  {language === 'vi' ? RUBRIC_LABELS[key].vi : RUBRIC_LABELS[key].en} ({dim.tool || 'N/A'})
                </Text>
                {dim.prompt ? (
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>Prompt: {dim.prompt}</Text>
                ) : null}
                {dim.reflection ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>Reflection: {dim.reflection}</Text>
                ) : null}
              </View>
            );
          })
        )}

        <Button
          label={t.lecturer.runAiRubric}
          variant="secondary"
          icon={<Sparkles size={16} color={colors.primaryDark} />}
          loading={busy === 'ai-rubric'}
          onPress={handleRunAiRubric}
        />
        <Text style={{ fontSize: 11, color: colors.textMuted }}>{t.lecturer.aiRubricNote}</Text>
        {aiAuditResult ? (
          <Card>
            <Badge label="AI Suggestion" tone="ai" />
            <Text style={{ fontSize: 12, color: colors.text }}>
              {String(
                aiAuditResult.summary ||
                  aiAuditResult.overall_feedback ||
                  JSON.stringify(aiAuditResult, null, 2)
              )}
            </Text>
          </Card>
        ) : null}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>Rubric (0 - 2.0)</Text>
          <Text style={{ fontSize: 22, fontWeight: '900', color: colors.primary }}>{totalScore} / 10</Text>
        </View>

        {COMPUTATIONAL_THINKING_KEYS.map((key) => (
          <InputField
            key={key}
            label={language === 'vi' ? RUBRIC_LABELS[key].vi : RUBRIC_LABELS[key].en}
            keyboardType="decimal-pad"
            value={String(scores[key])}
            onChangeText={(txt) => {
              const parsed = Math.min(2, Math.max(0, Number(txt) || 0));
              setScores((prev) => ({ ...prev, [key]: parsed }));
            }}
          />
        ))}

        <InputField
          label="Feedback"
          multiline
          placeholder="Nhận xét chi tiết cho sinh viên..."
          value={feedback}
          onChangeText={setFeedback}
        />

        {Array.isArray(reviewTopics) && reviewTopics.length > 0 ? (
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
              {t.lecturer.reviewTopics}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {reviewTopics.map((tp: { name?: string; title?: string }, i: number) => (
                <Badge key={i} label={String(tp.name || tp.title || tp)} tone="info" />
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <Button
            label={t.lecturer.saveDraftGrade}
            variant="outline"
            style={{ flex: 1 }}
            loading={busy === 'draft'}
            onPress={() => handleSaveOrPublish(true)}
          />
          <Button
            label={t.lecturer.publishGrade}
            style={{ flex: 1 }}
            icon={<Send size={16} color="#FFFFFF" />}
            loading={busy === 'publish'}
            onPress={() => handleSaveOrPublish(false)}
          />
        </View>
      </Card>

      <Card>
        <InputField
          label={t.lecturer.requestResubmit}
          placeholder="Lý do yêu cầu sinh viên nộp lại..."
          value={resubmitReason}
          onChangeText={setResubmitReason}
        />
        <Button
          label={t.lecturer.requestResubmit}
          variant="danger"
          icon={<RotateCcw size={16} color="#FFFFFF" />}
          loading={busy === 'resubmit'}
          onPress={handleRequestResubmit}
        />
      </Card>
    </ScreenContainer>
  );
}
