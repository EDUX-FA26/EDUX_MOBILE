import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus } from 'lucide-react-native';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView } from '../../../components/ui/StateViews';
import { ApiErrorView, MutationError, PageNavigator, WorkspaceScreen, useCopy } from '../../../components/ui/WorkspaceScreen';
import { FlashcardApi } from '../../../services/api/learning.service';
import { SubjectApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { SPACING } from '../../../theme/tokens';

export default function LecturerFlashcardManageScreen() {
  const router = useRouter();
  const copy = useCopy();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [page, setPage] = useState(1);
  const openDeck = (deckId: string) => router.push({ pathname: '/(lecturer)/flashcards/[deckId]', params: { deckId } });

  const decksQuery = useQuery({
    queryKey: ['lecturer', 'flashcard-decks', currentTenant?.schoolId, currentTenant?.userId, page],
    queryFn: () => FlashcardApi.getDecks({ page, limit: 20 }),
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'list', currentTenant?.schoolId],
    queryFn: () => SubjectApi.list({ limit: 100 }),
  });

  const decks: Record<string, unknown>[] =
    decksQuery.data?.data?.decks || decksQuery.data?.data || [];
  const subjects: Record<string, unknown>[] =
    subjectsQuery.data?.data?.subjects || subjectsQuery.data?.data || [];

  const sid = subjectId || String(subjects[0]?.id || '');
  const create = useMutation({
    mutationFn: () => FlashcardApi.createDeck({
        title: title.trim(),
        description: description.trim(),
        subject_id: sid,
        is_public: false,
    }),
    onSuccess: (result) => {
      setTitle('');
      setDescription('');
      setPage(1);
      void queryClient.invalidateQueries({ queryKey: ['lecturer', 'flashcard-decks'] });
      if (result.data?.id) openDeck(result.data.id);
    },
  });

  return (
    <WorkspaceScreen title={t.lecturer.manageFlashcards} query={decksQuery}>
      <Card>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>{copy('Tạo bộ thẻ', 'Create deck')}</Text>
        {subjectsQuery.isError ? <ApiErrorView error={subjectsQuery.error} onRetry={() => void subjectsQuery.refetch()} /> : null}
        {subjects.length > 0 ? (
          <ChipBar
            selectedKey={subjectId || String(subjects[0]?.id || '')}
            onSelect={setSubjectId}
            items={subjects.map((s) => ({ key: String(s.id), label: String(s.code || s.name) }))}
          />
        ) : null}
        <InputField label={copy('Tên bộ thẻ', 'Deck title')} value={title} onChangeText={setTitle} maxLength={255} />
        <InputField label={copy('Mô tả', 'Description')} value={description} onChangeText={setDescription} maxLength={2000} multiline />
        <MutationError error={create.error} />
        <Button
          label={t.common.create}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={create.isPending}
          disabled={!title.trim() || !sid}
          onPress={() => create.mutate()}
        />
      </Card>

      {decks.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {decks.map((d) => (
            <Card key={String(d.id)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                <Layers size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                    {String(d.title || '')}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {copy(`${String(d.card_count ?? d.cards_count ?? 0)} thẻ`, `${String(d.card_count ?? d.cards_count ?? 0)} cards`)}
                  </Text>
                </View>
                <Badge
                  label={d.is_public ? copy('Đã công bố', 'Published') : copy('Bản nháp', 'Draft')}
                  tone={d.is_public ? 'success' : 'warning'}
                />
              </View>
              <Button label={d.created_by === currentTenant?.userId
                ? copy('Quản lý bộ thẻ', 'Manage deck') : copy('Xem bộ thẻ', 'View deck')}
                variant="secondary" onPress={() => openDeck(String(d.id))} />
            </Card>
          ))}
        </View>
      )}
      <PageNavigator page={page} count={decksQuery.data?.pagination?.totalPages ?? 1} onChange={setPage} />
    </WorkspaceScreen>
  );
}
