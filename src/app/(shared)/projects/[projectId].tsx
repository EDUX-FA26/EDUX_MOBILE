import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { ProjectsApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

const COLUMNS = ['TODO', 'IN_PROGRESS', 'DONE'];

export default function ProjectKanbanScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant, getEffectiveRole } = useSchoolStore();
  const { colors } = useAppTheme();
  const isStudent = getEffectiveRole() === 'student';

  const [statusTab, setStatusTab] = useState('TODO');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const projectQuery = useQuery({
    queryKey: ['project', 'detail', currentTenant?.schoolId, projectId],
    queryFn: () => ProjectsApi.getProject(projectId),
    enabled: Boolean(projectId),
  });

  const tasksQuery = useQuery({
    queryKey: ['project', 'tasks', currentTenant?.schoolId, projectId],
    queryFn: () => ProjectsApi.getTasks(projectId),
    enabled: Boolean(projectId),
  });

  if (projectQuery.isLoading || tasksQuery.isLoading) return <LoadingView />;

  const project = projectQuery.data?.data || projectQuery.data || {};
  const tasks: Array<Record<string, unknown>> =
    tasksQuery.data?.data?.tasks || tasksQuery.data?.data || [];

  const columnTasks = tasks.filter(
    (tk) => String(tk.status || 'TODO').toUpperCase() === statusTab
  );

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim()) return;
    setSaving(true);
    try {
      await ProjectsApi.createTask(projectId, { title: newTaskTitle.trim(), status: statusTab });
      setNewTaskTitle('');
      await queryClient.invalidateQueries({ queryKey: ['project', 'tasks'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMoveNext = async (taskId: string, nextStatus: string) => {
    try {
      await ProjectsApi.updateTaskStatus(projectId, taskId, nextStatus);
      await queryClient.invalidateQueries({ queryKey: ['project', 'tasks'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={tasksQuery.isRefetching} onRefresh={() => tasksQuery.refetch()}>
      <AppHeader title={String(project.name || project.title || 'Project Kanban')} showBack />

      <ChipBar
        selectedKey={statusTab}
        onSelect={setStatusTab}
        items={COLUMNS.map((c) => ({ key: c, label: c }))}
      />

      {isStudent ? (
        <Card>
          <InputField
            placeholder="New task title..."
            value={newTaskTitle}
            onChangeText={setNewTaskTitle}
          />
          <Button
            label="Add Task"
            icon={<Plus size={16} color="#FFFFFF" />}
            loading={saving}
            onPress={handleCreateTask}
          />
        </Card>
      ) : null}

      {columnTasks.length === 0 ? (
        <EmptyView title="No tasks in this column" />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {columnTasks.map((tk) => (
            <Card key={String(tk.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text, flex: 1 }}>
                  {String(tk.title || '')}
                </Text>
                <Badge label={String(tk.status || statusTab)} tone="info" />
              </View>
              {isStudent && statusTab !== 'DONE' ? (
                <Button
                  label={`Move to ${statusTab === 'TODO' ? 'IN_PROGRESS' : 'DONE'}`}
                  variant="secondary"
                  onPress={() =>
                    handleMoveNext(
                      String(tk.id),
                      statusTab === 'TODO' ? 'IN_PROGRESS' : 'DONE'
                    )
                  }
                />
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
