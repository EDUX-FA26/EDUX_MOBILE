import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Layers } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { FlashcardApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentFlashcardsListScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['flashcards', 'decks', currentTenant?.schoolId],
    queryFn: () => FlashcardApi.getDecks({ limit: 50 }),
  });

  if (query.isLoading) return <LoadingView />;

  const raw = query.data?.data?.decks || query.data?.data || [];
  const decks = (Array.isArray(raw) ? raw : []).filter((d: Record<string, unknown>) =>
    !search.trim()
      ? true
      : String(d.title || '').toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title={t.student.flashcards} showBack />
      <View style={{ marginBottom: SPACING.md }}>
        <InputField placeholder={t.common.search} value={search} onChangeText={setSearch} />
      </View>

      {query.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : null}

      <FlatList
        data={decks}
        keyExtractor={(item: Record<string, unknown>) => String(item.id)}
        refreshing={query.isRefetching}
        onRefresh={() => query.refetch()}
        contentContainerStyle={{ gap: SPACING.sm, paddingBottom: 100 }}
        ListEmptyComponent={<EmptyView title={t.common.empty} />}
        renderItem={({ item }: { item: Record<string, unknown> }) => (
          <Pressable onPress={() => router.push(`/(student)/flashcards/${item.id}` as never)}>
            <Card>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: colors.accentAiSoft }]}>
                  <Layers size={20} color={colors.accentAi} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                    {String(item.title || 'Deck')}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {String(item.subject_name || item.description || '')}
                  </Text>
                  <Badge label={`${String(item.card_count ?? item.cards_count ?? 0)} ${language === 'vi' ? 'thẻ' : 'cards'}`} tone="ai" />
                </View>
                <ChevronRight size={18} color={colors.textMuted} />
              </View>
            </Card>
          </Pressable>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
