import React from 'react';
import { Text, View } from 'react-native';
import type { UseQueryResult } from '@tanstack/react-query';
import { describeApiError } from '../../config/apiFeedback';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { ScreenContainer } from './ScreenContainer';
import { AppHeader } from './AppHeader';
import { EmptyView, ErrorView, LoadingView } from './StateViews';
import { Button, Card } from './Primitives';

export function useCopy() {
  const { language } = useLanguage();
  return (vi: string, en: string) => language === 'vi' ? vi : en;
}

export function WorkspaceScreen({ title, subtitle, back = true, query, onRefresh, refreshing, toolbar, children }: {
  title: string;
  subtitle?: string;
  back?: boolean;
  query?: Pick<UseQueryResult, 'data' | 'isPending' | 'isError' | 'error' | 'isRefetching' | 'refetch'>;
  onRefresh?: () => void;
  refreshing?: boolean;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <ScreenContainer onRefresh={onRefresh ?? (query ? () => void query.refetch() : undefined)} refreshing={refreshing ?? query?.isRefetching}>
      <AppHeader title={title} subtitle={subtitle} showBack={back} />
      {toolbar}
      {query?.isError ? <ApiErrorView error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query?.isPending ? <LoadingView /> : query?.isError && query.data === undefined ? null : children}
    </ScreenContainer>
  );
}

export function ItemCard({ title, detail, children }: { title: string; detail?: string; children?: React.ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <Card>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
      {detail ? <Text selectable style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>{detail}</Text> : null}
      {children}
    </Card>
  );
}

export function ItemList<T>({ records, render }: { records: readonly T[]; render: (row: T) => React.ReactNode }) {
  return records.length ? <>{records.map(render)}</> : <EmptyView />;
}

export function listRows(response?: { data?: unknown }): Record<string, unknown>[] {
  const payload = response?.data;
  if (Array.isArray(payload)) return payload;
  const items = (payload as { items?: unknown } | null | undefined)?.items;
  return Array.isArray(items) ? items : [];
}

export function PageNavigator({ page, count, onChange }: { page: number; count: number; onChange: (page: number) => void }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  if (count <= 1 && page <= 1) return null;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
    <Button label={copy('Trang trước', 'Previous')} variant="outline" disabled={page <= 1} onPress={() => onChange(page - 1)} />
    <Text accessibilityLiveRegion="polite" style={{ color: colors.textMuted }}>{page} / {count}</Text>
    <Button label={copy('Trang sau', 'Next')} variant="outline" disabled={page >= count} onPress={() => onChange(page + 1)} />
  </View>;
}

export function ApiErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const copy = useCopy();
  const feedback = describeApiError(error, copy);
  return <ErrorView title={feedback.title} message={feedback.message} onRetry={feedback.retryable ? onRetry : undefined} />;
}

export function MutationError({ error }: { error: unknown }) {
  return error ? <ApiErrorView error={error} /> : null;
}
