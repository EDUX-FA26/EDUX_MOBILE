import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Inbox } from 'lucide-react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { Button, Card } from './Primitives';
import { RADIUS, SPACING } from '../../theme/tokens';
import type { StudentQuotaErrorDetails } from '../../utils/aiAuditHelper';

export function LoadingView({ message }: { message?: string }) {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <View accessibilityRole="progressbar" accessibilityLiveRegion="polite" style={[styles.centerWrap, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.centerText, { color: colors.textMuted }]}>
        {message || t.common.loading}
      </Text>
    </View>
  );
}

export function ErrorView({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.iconCircle, { backgroundColor: colors.errorSoft }]}>
        <AlertTriangle size={24} color={colors.error} />
      </View>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.stateTitle, { color: colors.text }]}>{title || t.common.errorGeneric}</Text>
      {message ? <Text style={[styles.stateMsg, { color: colors.textMuted }]}>{message}</Text> : null}
      {onRetry ? <Button label={t.common.retry} onPress={onRetry} variant="secondary" /> : null}
    </Card>
  );
}

export function EmptyView({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title?: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.iconCircle, { backgroundColor: colors.surfaceMuted }]}>
        <Inbox size={24} color={colors.textMuted} />
      </View>
      <Text style={[styles.stateTitle, { color: colors.text }]}>{title || t.common.empty}</Text>
      {subtitle ? <Text style={[styles.stateMsg, { color: colors.textMuted }]}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </Card>
  );
}

export function StatTile({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.statTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.statValue, { color: accent || colors.primary }]} numberOfLines={2}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={2}>
        {label}
      </Text>
      {hint ? (
        <Text style={[styles.statHint, { color: colors.textMuted }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function QuotaProgressBar({
  activeStudents,
  studentLimit,
  label,
}: {
  activeStudents: number;
  studentLimit: number;
  label?: string;
}) {
  const { colors } = useAppTheme();
  const limit = Math.max(1, studentLimit || 0);
  const pct = Math.min(100, Math.round((activeStudents / limit) * 100));
  const barColor = pct >= 95 ? colors.error : pct >= 80 ? colors.warning : colors.success;

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>
          {label || 'Student Quota'}
        </Text>
        <Text style={{ fontSize: 13, fontWeight: '800', color: barColor }}>
          {activeStudents} / {studentLimit} ({pct}%)
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

export function QuotaErrorBanner({
  quota,
  onUpgrade,
}: {
  quota: StudentQuotaErrorDetails;
  onUpgrade?: () => void;
}) {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  return (
    <Card style={{ borderColor: colors.error, backgroundColor: colors.errorSoft }}>
      <Text style={{ fontSize: 14, fontWeight: '800', color: colors.error }}>
        {t.schoolAdmin.quotaExceededTitle}
      </Text>
      <Text style={{ fontSize: 13, color: colors.textSecondary }}>{quota.message}</Text>
      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
        Limit: {quota.studentLimit} • Active: {quota.activeStudents} • Requested: {quota.requested} • Remaining:{' '}
        {quota.remainingSlots}
      </Text>
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{t.schoolAdmin.quotaExceededHint}</Text>
      {onUpgrade ? <Button label={t.schoolAdmin.billingAndPlans} onPress={onUpgrade} variant="primary" /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  centerText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  stateCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: SPACING.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateMsg: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 440,
  },
  statTile: {
    flex: 1,
    minWidth: '45%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statHint: {
    fontSize: 11,
  },
  track: {
    height: 10,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: {
    height: 10,
    borderRadius: 99,
  },
});
