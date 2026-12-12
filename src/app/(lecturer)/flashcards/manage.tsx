import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Globe, Layers, Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { FlashcardApi } from '../../../services/api/learning.service';
import { SubjectApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function LecturerFlashcardManageScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [saving, setSaving] = useState(false);

  const decksQuery = useQuery({
    queryKey: ['lecturer', 'flashcard-decks', currentTenant?.schoolId],
    queryFn: () => FlashcardApi.getDecks({ limit: 50 }),
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects', 'list', currentTenant?.schoolId],
    queryFn: () => SubjectApi.list({ limit: 100 }),
  });

  if (decksQuery.isLoading) return <LoadingView />;

  const decks: Array<Record<string, unknown>> =
    decksQuery.data?.data?.decks || decksQuery.data?.data || [];
  const subjects: Array<Record<string, unknown>> =
    subjectsQuery.data?.data?.subjects || subjectsQuery.data?.data || [];

  const handleCreateDeck = async () => {
    const sid = subjectId || String(subjects[0]?.id || '');
    if (!title.trim() || !sid) {
      Alert.alert(t.common.errorGeneric, 'Nhập tiêu đề và chọn môn học.');
      return;
    }
    setSaving(true);
    try {
      await FlashcardApi.createDeck({
        title: title.trim(),
        description: description.trim(),
        subject_id: sid,
        is_public: false,
      });
      setTitle('');
      setDescription('');
      await queryClient.invalidateQueries({ queryKey: ['lecturer', 'flashcard-decks'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (deckId: string) => {
    try {
      await FlashcardApi.publishDeck(deckId);
      await queryClient.invalidateQueries({ queryKey: ['lecturer', 'flashcard-decks'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={decksQuery.isRefetching} onRefresh={() => decksQuery.refetch()}>
      <AppHeader title={t.lecturer.manageFlashcards} showBack />

      <Card>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>Create Deck</Text>
        {subjects.length > 0 ? (
          <ChipBar
            selectedKey={subjectId || String(subjects[0]?.id || '')}
            onSelect={setSubjectId}
            items={subjects.map((s) => ({ key: String(s.id), label: String(s.code || s.name) }))}
          />
        ) : null}
        <InputField label="Title" value={title} onChangeText={setTitle} />
        <InputField label="Description" value={description} onChangeText={setDescription} />
        <Button
          label={t.common.create}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleCreateDeck}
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
                    {String(d.card_count ?? d.cards_count ?? 0)} cards
                  </Text>
                </View>
                <Badge
                  label={d.is_public ? 'Published' : 'Draft'}
                  tone={d.is_public ? 'success' : 'warning'}
                />
              </View>
              {!d.is_public ? (
                <Button
                  label="Publish Deck"
                  variant="secondary"
                  icon={<Globe size={16} color={colors.primaryDark} />}
                  onPress={() => handlePublish(String(d.id))}
                />
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
