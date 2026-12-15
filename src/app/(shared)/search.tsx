import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Search as SearchIcon } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../components/ui/StateViews';
import { SearchApi } from '../../services/api/dashboard.service';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { extractApiErrorMessage } from '../../config/api';
import { SPACING } from '../../theme/tokens';

export default function GlobalSearchScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [keyword, setKeyword] = useState('');
  const [submittedQ, setSubmittedQ] = useState('');

  const query = useQuery({
    queryKey: ['search', currentTenant?.schoolId, submittedQ],
    queryFn: () => SearchApi.search({ q: submittedQ, page: 1, limit: 20 }),
    enabled: submittedQ.trim().length > 0,
  });

  const resultsRaw = query.data?.data || [];
  const results: Array<Record<string, unknown>> = Array.isArray(resultsRaw)
    ? (resultsRaw as unknown as Array<Record<string, unknown>>)
    : [];

  return (
    <ScreenContainer>
      <AppHeader title={t.common.globalSearch} showBack />

      <Card>
        <InputField
          placeholder={t.common.search}
          value={keyword}
          onChangeText={setKeyword}
          onSubmitEditing={() => setSubmittedQ(keyword.trim())}
        />
        <Button
          label={t.common.globalSearch}
          icon={<SearchIcon size={16} color="#FFFFFF" />}
          onPress={() => setSubmittedQ(keyword.trim())}
        />
      </Card>

      {query.isLoading ? <LoadingView /> : null}
      {query.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : null}

      {submittedQ && !query.isLoading && results.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {results.map((item, idx) => (
            <Card key={String(item.id || idx)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, flex: 1 }}>
                  {String(item.title || item.name || item.class_code || 'Result')}
                </Text>
                {item.type ? <Badge label={String(item.type)} tone="info" /> : null}
              </View>
              {item.description ? (
                <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={2}>
                  {String(item.description)}
                </Text>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
