import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { ApiErrorView, ItemCard, MutationError, WorkspaceScreen, useCopy } from '../../../components/ui/WorkspaceScreen';
import { ProjectsApi, type ProjectTask, type ProjectTaskPriority, type ProjectTaskStatus } from '../../../services/api/learning.service';
import { ClassApi } from '../../../services/api/studentAcademic.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';

type TaskDraft = { id?: string; title: string; description: string; priority: ProjectTaskPriority; dueDate: string };
type ClassMember = { studentId: string; fullName: string; studentCode?: string; membershipStatus: string };
const emptyTask: TaskDraft = { title: '', description: '', priority: 'medium', dueDate: '' };
const vietnamDate = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });

function dueDateInput(date?: string | null) {
  if (!date) return '';
  const parts = vietnamDate.formatToParts(new Date(date));
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value ?? '').join('-');
}

export default function ProjectKanbanScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const tenant = useSchoolStore(s => s.currentTenant);
  return <ProjectBoard key={`${tenant?.userId}:${tenant?.schoolId}:${projectId}`} projectId={projectId} />;
}

function ProjectBoard({ projectId }: { projectId: string }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const tenant = useSchoolStore(s => s.currentTenant);
  const client = useQueryClient();
  const [status, setStatus] = useState<ProjectTaskStatus>('todo');
  const [draft, edit] = useState<TaskDraft>();
  const [assignment, setAssignment] = useState<string>();
  const [showInvite, setShowInvite] = useState(false);
  const prefix = ['project-board', tenant?.schoolId, tenant?.userId, projectId];
  const project = useQuery({ queryKey: [...prefix, 'details'], queryFn: () => ProjectsApi.getProject(projectId), enabled: Boolean(tenant && projectId) });
  const tasks = useQuery({ queryKey: [...prefix, 'tasks'], queryFn: () => ProjectsApi.getTasks(projectId), enabled: Boolean(project.data?.data) });
  const detail = project.data?.data;
  const activeMember = detail?.members.find(m => m.user_id === tenant?.userId && m.status === 'active');
  const owner = tenant?.role === 'student' && activeMember?.role === 'owner' && detail?.owner_id === tenant.userId;
  const canWrite = tenant?.role === 'student' && detail?.status === 'active' && Boolean(activeMember);
  const invitations = useQuery({
    queryKey: [...prefix, 'invitations'], queryFn: () => ProjectsApi.getProjectInvitations(projectId), enabled: owner,
  });
  const candidates = useQuery({
    queryKey: [...prefix, 'class-members', detail?.class_id],
    queryFn: async () => (await ClassApi.getClassMembers(detail!.class_id)).data as ClassMember[],
    enabled: Boolean(canWrite && owner && showInvite && detail?.class_id),
  });
  const action = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => client.invalidateQueries({ queryKey: prefix }),
  });
  const columns: { key: ProjectTaskStatus; label: string }[] = [
    { key: 'todo', label: copy('Cần làm', 'To do') },
    { key: 'in_progress', label: copy('Đang làm', 'In progress') },
    { key: 'in_review', label: copy('Đang duyệt', 'In review') },
    { key: 'done', label: copy('Hoàn thành', 'Done') },
  ];
  const priorities: Record<ProjectTaskPriority, string> = {
    low: copy('Thấp', 'Low'), medium: copy('Bình thường', 'Normal'), high: copy('Cao', 'High'), critical: copy('Khẩn cấp', 'Urgent'),
  };
  const tasksList = tasks.data?.data ?? [];
  const column = tasksList.filter(task => task.status === status);
  const memberIds = new Set(detail?.members.map(member => member.user_id));
  const pendingIds = new Set(invitations.data?.data.filter(invite => invite.status === 'pending').map(invite => invite.user_id));
  const eligible = (candidates.data ?? []).filter(candidate =>
    candidate.membershipStatus === 'active' && !memberIds.has(candidate.studentId) && !pendingIds.has(candidate.studentId));
  const dateInput = draft?.dueDate.trim() ?? '';
  const day = new Date(`${dateInput}T00:00:00Z`);
  const validDate = !dateInput || (/^\d{4}-\d{2}-\d{2}$/.test(dateInput) && !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === dateInput);
  const save = () => {
    if (!draft?.title.trim() || !validDate || !canWrite) return;
    const payload = {
      title: draft.title.trim(), description: draft.description.trim(), priority: draft.priority,
      dueDate: dateInput ? `${dateInput}T23:59:59+07:00` : null,
    };
    const run = draft.id
      ? () => ProjectsApi.updateTask(projectId, draft.id!, payload)
      : () => ProjectsApi.createTask(projectId, { ...payload, ...(owner ? {} : { assigneeId: tenant?.userId }) });
    action.mutate(run, { onSuccess: () => {
      if (!draft.id) setStatus('todo');
      edit(undefined);
    } });
  };
  const move = (task: ProjectTask, next: ProjectTaskStatus, targetIndex: number) => {
    action.mutate(() => ProjectsApi.moveTask(projectId, task.id, next, targetIndex), { onSuccess: () => setStatus(next) });
  };
  const remove = (task: ProjectTask) => Alert.alert(copy('Xóa công việc?', 'Delete task?'), task.title, [
    { text: copy('Hủy', 'Cancel'), style: 'cancel' },
    { text: copy('Xóa', 'Delete'), style: 'destructive', onPress: () => action.mutate(() => ProjectsApi.deleteTask(projectId, task.id)) },
  ]);

  return <WorkspaceScreen title={detail?.name ?? copy('Dự án', 'Project')} subtitle={detail?.class_code} query={project}
    refreshing={project.isRefetching || tasks.isRefetching || invitations.isRefetching}
    onRefresh={() => { void project.refetch(); if (detail) void tasks.refetch(); if (owner) void invitations.refetch(); }}>
    {detail?.description ? <ItemCard title={copy('Mô tả dự án', 'Project description')} detail={detail.description} /> : null}
    <MutationError error={action.error} />
    <ChipBar items={columns.map(item => ({ ...item, label: item.label + ' · ' + tasksList.filter(task => task.status === item.key).length }))}
      selectedKey={status} onSelect={key => { setStatus(key as ProjectTaskStatus); setAssignment(undefined); }} />
    {canWrite && draft ? <ItemCard title={draft.id ? copy('Sửa công việc', 'Edit task') : copy('Thêm công việc', 'Create task')}>
      <InputField label={copy('Tên công việc', 'Task title')} value={draft.title} maxLength={255}
        onChangeText={title => edit({ ...draft, title })} editable={!action.isPending} />
      <InputField label={copy('Mô tả', 'Description')} value={draft.description} multiline maxLength={5000}
        onChangeText={description => edit({ ...draft, description })} editable={!action.isPending} />
      <InputField label={copy('Hạn hoàn thành (YYYY-MM-DD)', 'Due date (YYYY-MM-DD)')} placeholder="2026-12-31"
        value={draft.dueDate} onChangeText={dueDate => edit({ ...draft, dueDate })} maxLength={10}
        error={validDate ? undefined : copy('Ngày chưa hợp lệ.', 'Enter a valid date.')} editable={!action.isPending} />
      <ChipBar items={Object.entries(priorities).map(([key, label]) => ({ key, label }))}
        selectedKey={draft.priority} onSelect={key => edit({ ...draft, priority: key as ProjectTaskPriority })} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
        <Button label={copy('Hủy', 'Cancel')} variant="ghost" disabled={action.isPending} onPress={() => edit(undefined)} />
        <Button label={copy('Lưu công việc', 'Save task')} disabled={!draft.title.trim() || !validDate} loading={action.isPending} onPress={save} />
      </View>
    </ItemCard> : canWrite ? <Button label={copy('Thêm công việc', 'Create task')} disabled={action.isPending} onPress={() => edit(emptyTask)} /> : null}
    {tasks.isPending ? <LoadingView /> : tasks.isError ? <ApiErrorView error={tasks.error} onRetry={() => void tasks.refetch()} />
      : column.length ? column.map((task, index) => {
        const canEdit = canWrite && (owner || task.assignee_id === tenant?.userId);
        return <ItemCard key={task.id} title={task.title} detail={task.description ?? undefined}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm }}>
            <Badge label={priorities[task.priority] ?? task.priority} tone={task.priority === 'critical' ? 'warning' : 'info'} />
            <Text style={{ color: colors.textSecondary }}>{task.assignee_name || copy('Chưa giao', 'Unassigned')}</Text>
            {task.due_date ? <Text style={{ color: colors.textMuted }}>{copy('Hạn', 'Due')} · {dueDateInput(task.due_date)}</Text> : null}
          </View>
          {canEdit ? <ChipBar items={columns} selectedKey={task.status} onSelect={key => {
            const next = key as ProjectTaskStatus;
            if (!action.isPending && next !== task.status) move(task, next, tasksList.filter(other => other.status === next).length);
          }} /> : null}
          {canEdit || (canWrite && owner) ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs }}>
            {canEdit ? <>
              <Button label={copy('Sửa', 'Edit')} variant="ghost" disabled={action.isPending} onPress={() => {
                edit({ id: task.id, title: task.title, description: task.description ?? '', priority: task.priority, dueDate: dueDateInput(task.due_date) });
              }} />
              <Button label={copy('Lên', 'Move up')} variant="ghost" disabled={action.isPending || index === 0} onPress={() => move(task, status, index - 1)} />
              <Button label={copy('Xuống', 'Move down')} variant="ghost" disabled={action.isPending || index === column.length - 1} onPress={() => move(task, status, index + 1)} />
            </> : null}
            {canWrite && owner ? <>
              <Button label={copy('Giao việc', 'Assign')} variant="ghost" disabled={action.isPending}
                onPress={() => setAssignment(assignment === task.id ? undefined : task.id)} />
              <Button label={copy('Xóa', 'Delete')} variant="ghost" disabled={action.isPending} onPress={() => remove(task)} />
            </> : null}
          </View> : null}
          {canWrite && owner && assignment === task.id ? <ChipBar selectedKey={task.assignee_id ?? 'none'}
            items={[{ key: 'none', label: copy('Bỏ giao việc', 'Unassign') }, ...(detail?.members ?? []).map(member => ({ key: member.user_id, label: member.full_name ?? member.user_id }))]}
            onSelect={key => {
              if (!action.isPending && key !== (task.assignee_id ?? 'none')) action.mutate(
                () => ProjectsApi.assignTask(projectId, task.id, key === 'none' ? null : key), { onSuccess: () => setAssignment(undefined) },
              );
            }} /> : null}
        </ItemCard>;
      }) : <EmptyView title={copy('Cột này chưa có công việc', 'No tasks in this column')} />}
    <ItemCard title={copy('Thành viên', 'Members')}>
      {detail?.members.map(member => <View key={member.id} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
        <Text style={{ flex: 1, color: colors.text }}>{member.full_name ?? member.user_id}</Text>
        <Badge label={member.role === 'owner' ? copy('Trưởng nhóm', 'Owner') : copy('Thành viên', 'Member')} />
      </View>)}
      {canWrite && owner ? <Button label={showInvite ? copy('Đóng danh sách mời', 'Close invitation list') : copy('Mời thành viên', 'Invite a member')}
        variant="secondary" onPress={() => setShowInvite(!showInvite)} /> : null}
      {canWrite && owner && showInvite ? candidates.isPending ? <LoadingView /> : candidates.isError
        ? <ApiErrorView error={candidates.error} onRetry={() => void candidates.refetch()} />
        : eligible.length ? eligible.map(student => <View key={student.studentId} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
          <Text style={{ color: colors.text, flex: 1 }}>{student.fullName}{student.studentCode ? ` · ${student.studentCode}` : ''}</Text>
          <Button label={copy('Mời', 'Invite')} variant="outline" disabled={action.isPending || invitations.isPending}
            onPress={() => action.mutate(() => ProjectsApi.inviteMember(projectId, student.studentId))} />
        </View>) : <EmptyView title={copy('Không còn sinh viên phù hợp để mời', 'No eligible classmates to invite')} /> : null}
    </ItemCard>
    {owner ? <ItemCard title={copy('Lời mời đã gửi', 'Sent invitations')}>
      {invitations.isPending ? <LoadingView /> : invitations.isError ? <ApiErrorView error={invitations.error} onRetry={() => void invitations.refetch()} />
        : invitations.data.data.length ? invitations.data.data.map(invite => <View key={invite.invitation_id}
          style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
          <Text style={{ color: colors.text, flex: 1 }}>{invite.full_name ?? invite.email ?? invite.user_id}</Text>
          <Badge label={invite.status === 'pending' ? copy('Chờ phản hồi', 'Pending')
              : invite.status === 'active' ? copy('Đã tham gia', 'Accepted')
                : invite.status === 'left' ? copy('Đã rời nhóm', 'Left') : copy('Đã từ chối', 'Declined')} />
        </View>) : <Text style={{ color: colors.textSecondary }}>{copy('Chưa gửi lời mời.', 'No invitations sent.')}</Text>}
    </ItemCard> : null}
  </WorkspaceScreen>;
}
