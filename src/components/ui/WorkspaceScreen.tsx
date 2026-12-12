import React from 'react';
import { Text } from 'react-native';
import type { UseQueryResult } from '@tanstack/react-query';
import { extractApiErrorMessage } from '../../config/api';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { ScreenContainer } from './ScreenContainer';
import { AppHeader } from './AppHeader';
import { EmptyView, ErrorView, LoadingView } from './StateViews';
import { Card } from './Primitives';

export function useCopy() {
  const { language } = useLanguage();
  return (vi: string, en: string) => language === 'vi' ? vi : en;
}

export function WorkspaceScreen({ title, subtitle, back = true, query, onRefresh, refreshing, toolbar, children }: {
  title: string;
  subtitle?: string;
  back?: boolean;
  query?: Pick<UseQueryResult, 'isPending' | 'isError' | 'error' | 'isRefetching' | 'refetch'>;
  onRefresh?: () => void;
  refreshing?: boolean;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <ScreenContainer onRefresh={onRefresh ?? (query ? () => void query.refetch() : undefined)} refreshing={refreshing ?? query?.isRefetching}>
      <AppHeader title={title} subtitle={subtitle} showBack={back} />
      {toolbar}
      {query?.isPending ? <LoadingView /> : query?.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error, t.common.errorGeneric)} onRetry={() => void query.refetch()} />
      ) : children}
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

export function MutationError({ error }: { error: unknown }) {
  const { t } = useLanguage();
  return error ? <ErrorView message={extractApiErrorMessage(error, t.common.errorGeneric)} /> : null;
}
