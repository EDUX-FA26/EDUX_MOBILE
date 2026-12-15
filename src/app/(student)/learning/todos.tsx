import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Plus, Sparkles, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { TodoApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function StudentSmartTodoScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const todosQuery = useQuery({
    queryKey: ['todos', 'list', currentTenant?.schoolId],
    queryFn: () => TodoApi.list({ limit: 50 }),
  });

  const suggestionsQuery = useQuery({
    queryKey: ['todos', 'suggestions', currentTenant?.schoolId],
    queryFn: () => TodoApi.getStudyPlanSuggestions(),
  });

  if (todosQuery.isLoading) return <LoadingView />;

  const todos: Array<Record<string, unknown>> =
    todosQuery.data?.data?.items || todosQuery.data?.data || [];
  const suggestions: Array<Record<string, unknown>> =
    suggestionsQuery.data?.data || [];

  const handleCreate = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await TodoApi.create({ title: title.trim(), priority: 'MEDIUM' });
      setTitle('');
      await queryClient.invalidateQueries({ queryKey: ['todos'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: Record<string, unknown>) => {
    const next = item.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    try {
      await TodoApi.changeStatus(String(item.id), next);
      await queryClient.invalidateQueries({ queryKey: ['todos'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await TodoApi.remove(id);
      await queryClient.invalidateQueries({ queryKey: ['todos'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  const handleImportSuggestion = async (planDayId: string) => {
    try {
      await TodoApi.createFromStudyPlan(planDayId);
      await queryClient.invalidateQueries({ queryKey: ['todos'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={todosQuery.isRefetching} onRefresh={() => todosQuery.refetch()}>
      <AppHeader title={t.student.smartTodo} showBack />

      <Card>
        <InputField
          label="New Task"
          placeholder="Ôn tập chương 3..."
          value={title}
          onChangeText={setTitle}
        />
        <Button
          label={t.common.create}
          icon={<Plus size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleCreate}
        />
      </Card>

      {Array.isArray(suggestions) && suggestions.length > 0 ? (
        <Card highlighted>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Sparkles size={16} color={colors.primary} />
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
              AI Study Plan Suggestions
            </Text>
          </View>
          {suggestions.slice(0, 3).map((s, idx) => (
            <Button
              key={String(s.planDayId || s.id || idx)}
              label={`+ ${String(s.title || s.topic_name || 'Study Day')}`}
              variant="secondary"
              onPress={() => handleImportSuggestion(String(s.planDayId || s.id))}
            />
          ))}
        </Card>
      ) : null}

      {todos.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {todos.map((item) => {
            const done = item.status === 'COMPLETED';
            return (
              <Card key={String(item.id)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <Pressable onPress={() => handleToggle(item)} hitSlop={8}>
                    <CheckSquare size={22} color={done ? colors.success : colors.textMuted} />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '700',
                        color: done ? colors.textMuted : colors.text,
                        textDecorationLine: done ? 'line-through' : 'none',
                      }}
                    >
                      {String(item.title || '')}
                    </Text>
                    <Badge label={String(item.priority || 'MEDIUM')} tone={done ? 'success' : 'primary'} />
                  </View>
                  <Pressable onPress={() => handleDelete(String(item.id))} hitSlop={8}>
                    <Trash2 size={18} color={colors.error} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
