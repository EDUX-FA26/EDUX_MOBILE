import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Bell, Search } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, ChipBar, InputField, SectionTitle } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, PageNavigator, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { useSchoolStore, type EffectiveAppRole } from '../../store/schoolStore';
import { useAuthStore } from '../../store/authStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { getPageCount, type SchoolSearchResult } from '../../services/api/contracts';
import { EmptyView } from '../../components/ui/StateViews';
import { getActiveSchoolId } from '../../store/tenantSession';
import { AuthService } from '../../services/api/auth.service';
import { NotificationApi, ForumApi, SearchApi } from '../../services/api/dashboard.service';
import { PlatformApi } from '../../services/api/platform.service';
import { ClassApi, MaterialApi, type ClassMaterial } from '../../services/api/studentAcademic.service';
import { AdminApi } from '../../services/api/admin.service';
import { ProjectsApi } from '../../services/api/learning.service';
import { downloadAndShareFile, pickDocumentAsset } from '../../utils/fileHelper';

export function NotificationsScreen() {
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const userId = useAuthStore(s => s.user?.id);
  const role = useSchoolStore(s => s.getEffectiveRole());
  const platform = role === 'manager' || role === 'superadmin';
  return <Inbox key={`${userId}:${schoolId}:${role}`} schoolId={schoolId} userId={userId} platform={platform} />;
}

function Inbox({ schoolId, userId, platform }: { schoolId?: string; userId?: string; platform: boolean }) {
  const copy = useCopy();
  const { language } = useLanguage();
  const { colors } = useAppTheme();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const key = platform ? ['platform', 'notifications', userId] : ['notifications', schoolId, userId];
  const inbox = useQuery({
    queryKey: [...key, page],
    queryFn: () => platform ? PlatformApi.getNotifications({ page, limit: 20 }) : NotificationApi.list({ page, limit: 20 }),
    enabled: Boolean(userId && (platform || schoolId)),
  });
  const unread = useQuery({
    queryKey: [...key, 'unread-count'],
    queryFn: () => platform ? PlatformApi.getNotifications({ limit: 1 }) : NotificationApi.listUnread({ limit: 1 }),
    enabled: Boolean(userId && (platform || schoolId)),
    refetchInterval: 60_000,
  });
  const mark = useMutation({
    mutationFn: (id?: string) => platform
      ? (id ? PlatformApi.markNotificationRead(id) : PlatformApi.markAllNotificationsRead())
      : (id ? NotificationApi.markAsRead(id) : NotificationApi.markAllAsRead()),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  const entries = inbox.data?.data ?? [];
  const unreadCount = unread.data?.unread_count;
  const total = inbox.data?.pagination.total;
  return <WorkspaceScreen title={copy('Thông báo', 'Notifications')}
    subtitle={platform ? copy('Hộp thư nền tảng', 'Platform inbox') : copy('Hộp thư của cơ sở đang chọn', 'Inbox for the selected campus')}
    query={inbox} refreshing={inbox.isRefetching || unread.isRefetching}
    onRefresh={() => { void inbox.refetch(); void unread.refetch(); }}>
    {total !== undefined && total > 0 ? <Card highlighted>
      <View style={sharedStyles.row}>
        <View style={[sharedStyles.icon, { backgroundColor: colors.card }]}><Bell size={20} color={colors.primary} /></View>
        <View style={sharedStyles.grow}>
          <Text style={[sharedStyles.title, { color: colors.text }]}>
            {unreadCount != null ? copy(`${unreadCount} thông báo chưa đọc`, `${unreadCount} unread`) : copy('Thông báo gần đây', 'Recent notifications')}
          </Text>
          <Text style={[sharedStyles.meta, { color: colors.textSecondary }]}>{copy(`${total} thông báo`, `${total} notifications`)}</Text>
        </View>
      </View>
      <Button label={copy('Đánh dấu tất cả đã đọc', 'Mark all as read')} variant="outline" multilineLabel
        disabled={mark.isPending || !(unreadCount ? unreadCount > 0 : entries.some(notice => !notice.is_read))}
        loading={mark.isPending && mark.variables === undefined} onPress={() => mark.mutate(undefined)} />
    </Card> : null}
    <MutationError error={mark.error} />
    {entries.length ? entries.map(notice => <Card key={notice.id}
      style={!notice.is_read ? { borderColor: colors.primaryBorder, borderLeftWidth: 3 } : undefined}>
      <View style={sharedStyles.row}>
        <Text style={[sharedStyles.title, sharedStyles.grow, { color: colors.text }]}>{notice.title}</Text>
        {!notice.is_read ? <Badge tone="primary" label={copy('Chưa đọc', 'Unread')} /> : null}
      </View>
      {notice.message ? <Text selectable style={[sharedStyles.body, { color: colors.textSecondary }]}>{notice.message}</Text> : null}
      {notice.created_at ? <Text style={[sharedStyles.meta, { color: colors.textMuted }]}>
        {new Date(notice.created_at).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })}
      </Text> : null}
      {!notice.is_read ? <Button label={copy('Đánh dấu đã đọc', 'Mark as read')} variant="ghost"
        loading={mark.isPending && mark.variables === notice.id} disabled={mark.isPending}
        onPress={() => mark.mutate(notice.id)} /> : null}
    </Card>) : <EmptyView title={copy('Chưa có thông báo', 'No notifications yet')}
      subtitle={copy('Thông báo mới sẽ xuất hiện tại đây.', 'New notifications will appear here.')} />}
    <PageNavigator page={page} count={getPageCount(inbox.data?.pagination)} onChange={setPage} />
  </WorkspaceScreen>;
}

export function SearchScreen() {
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const role = useSchoolStore(s => s.getEffectiveRole());
  return <SchoolSearch key={schoolId} schoolId={schoolId} role={role} />;
}

function SchoolSearch({ schoolId, role }: { schoolId?: string; role: EffectiveAppRole | null }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const [draft, edit] = useState('');
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<SchoolSearchResult['type'] | 'all'>('all');
  const [page, setPage] = useState(1);
  const search = useQuery({
    queryKey: ['school-search', schoolId, term, page, filter],
    queryFn: () => SearchApi.search({ q: term, page, limit: 20, type: filter === 'all' ? undefined : filter }),
    enabled: Boolean(term && schoolId),
  });
  const names = {
    all: copy('Tất cả', 'All'), class: copy('Lớp học', 'Classes'), assignment: copy('Bài tập', 'Assignments'),
    material: copy('Tài liệu', 'Materials'), flashcard: copy('Thẻ ghi nhớ', 'Flashcards'),
  };
  const submit = () => {
    const next = draft.trim();
    if (!next) return;
    setPage(1);
    setTerm(next);
    if (next === term && page === 1) void search.refetch();
  };
  const openResult = (item: SchoolSearchResult) => {
    if (item.type === 'material' && item.class_id) router.push(`/(shared)/materials/${item.class_id}` as never);
    if (item.type === 'class' && (role === 'student' || role === 'lecturer')) router.push(`/(${role})/classes/${item.id}` as never);
    if (item.type === 'class' && role === 'school_admin') router.push({ pathname: '/school-admin/classes', params: { search: item.title } } as never);
    if (item.type === 'assignment' && role === 'student') router.push(`/(student)/assignments/${item.id}` as never);
    if (item.type === 'assignment' && role === 'lecturer') router.push({ pathname: '/(lecturer)/assignments/manage', params: { assignmentId: item.id } } as never);
    if (item.type === 'flashcard' && role === 'student') router.push(`/(student)/flashcards/${item.id}` as never);
  };
  return <WorkspaceScreen title={copy('Tìm kiếm', 'Search')} query={term && schoolId ? search : undefined} toolbar={<Card>
    <InputField label={copy('Tìm trong cơ sở', 'Search this campus')} placeholder={copy('Lớp, bài tập hoặc tên tài liệu', 'Class, assignment or file name')}
      value={draft} onChangeText={edit} maxLength={100} returnKeyType="search" onSubmitEditing={submit} />
    <ChipBar selectedKey={filter} items={Object.entries(names).map(([key, label]) => ({ key, label }))}
      onSelect={key => { setPage(1); setFilter(key as typeof filter); }} />
    <Button label={copy('Tìm kiếm', 'Search')} icon={<Search size={17} color="#FFFFFF" />}
      disabled={!schoolId || !draft.trim()} loading={Boolean(term && search.isFetching)} onPress={submit} />
  </Card>}>
    {!term ? <EmptyView title={copy('Nhập từ khóa để bắt đầu', 'Enter a search term')} /> : null}
    {search.data ? <>
      <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary }}>
        {copy(`${search.data.pagination.total} kết quả cho “${term}”`, `${search.data.pagination.total} results for “${term}”`)}
      </Text>
      {search.data.data.length ? search.data.data.map(item => {
        const canOpen = item.type === 'class' || (item.type === 'material' && item.class_id) ||
          (item.type === 'assignment' && role !== 'school_admin') || (item.type === 'flashcard' && role === 'student');
        return <Card key={item.type + item.id}>
          <View style={sharedStyles.row}>
            <Text style={[sharedStyles.title, sharedStyles.grow, { color: colors.text }]}>{item.title}</Text>
            <Badge tone="info" label={names[item.type]} />
          </View>
          {item.subtitle ? <Text style={[sharedStyles.meta, { color: colors.textMuted }]}>{item.subtitle}</Text> : null}
          {item.description ? <Text numberOfLines={3} style={[sharedStyles.body, { color: colors.textSecondary }]}>{item.description}</Text> : null}
          {canOpen ? <Button label={item.type === 'material' ? copy('Mở tài liệu lớp', 'Open class materials') : copy('Mở kết quả', 'Open result')}
            variant="secondary" onPress={() => openResult(item)} /> : null}
        </Card>;
      }) : <EmptyView title={copy('Không tìm thấy kết quả', 'No results found')}
        subtitle={copy('Thử từ khóa khác hoặc chọn Tất cả.', 'Try a different term or select All.')} />}
      <PageNavigator page={page} count={getPageCount(search.data.pagination)} onChange={setPage} />
    </> : null}
  </WorkspaceScreen>;
}

const sharedStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', lineHeight: 22 },
  meta: { fontSize: 12, lineHeight: 18 },
  body: { fontSize: 14, lineHeight: 21 },
});

export function ProfileEdit() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const [fullName, setFullName] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const profile = useQuery({ queryKey:['profile',schoolId], queryFn:AuthService.getMyProfile, enabled:Boolean(schoolId) });
  const update = useMutation({ mutationFn: () => AuthService.updateMyProfile({ full_name:fullName.trim() }),
    onSuccess:() => { setFullName(''); void profile.refetch(); } });
  const password = useMutation({ mutationFn: () => AuthService.changePassword(oldPassword,newPassword),
    onSuccess:() => {setOldPassword('');setNewPassword('');} });
  return <WorkspaceScreen title={copy('Tài khoản','Account')} query={schoolId ? profile : undefined}>
    <MutationError error={update.error || password.error} />
    {schoolId ? <ItemCard title={copy('Hồ sơ của tôi','My profile')} detail={profile.data?.data?.email}>
      <InputField label={copy('Họ và tên','Full name')} value={fullName} placeholder={profile.data?.data?.full_name} onChangeText={setFullName} maxLength={100} />
      <Button label={copy('Lưu hồ sơ','Save profile')} disabled={!fullName.trim()} loading={update.isPending} onPress={() => update.mutate()} />
      {update.isSuccess ? <ItemCard title={copy('Đã lưu hồ sơ','Profile saved')} /> : null}
    </ItemCard> : null}
    <ItemCard title={copy('Đổi mật khẩu','Change password')}>
      <InputField label={copy('Mật khẩu hiện tại','Current password')} secureTextEntry value={oldPassword} onChangeText={setOldPassword} />
      <InputField label={copy('Mật khẩu mới','New password')} secureTextEntry value={newPassword} onChangeText={setNewPassword} />
      <Button label={copy('Đổi mật khẩu','Change password')} disabled={!oldPassword || newPassword.length < 6}
        loading={password.isPending} onPress={() => password.mutate()} />
      {password.isSuccess ? <ItemCard title={copy('Đã đổi mật khẩu','Password changed')} /> : null}
    </ItemCard>
  </WorkspaceScreen>;
}

export function MaterialsScreen() {
  const { classId, slotId, slotLabel } = useLocalSearchParams<{ classId: string; slotId?: string; slotLabel?: string }>();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  return <MaterialsList key={`${schoolId}:${classId}:${slotId}`} schoolId={schoolId} classId={classId}
    slotId={slotId} slotLabel={slotLabel} />;
}

function MaterialsList({ schoolId, classId, slotId, slotLabel }: { schoolId?: string; classId: string; slotId?: string; slotLabel?: string }) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const role = useSchoolStore(s => s.getEffectiveRole());
  const canUpload = role === 'lecturer' || role === 'school_admin';
  const [page, setPage] = useState(1);
  const [title, setTitle] = useState('');
  const materials = useQuery({
    queryKey: ['materials', schoolId, classId, slotId, page],
    queryFn: async () => {
      if (slotId) return { ...(await MaterialApi.getSlotMaterials(slotId, classId)), pagination: undefined };
      return MaterialApi.getClassMaterials(classId, { page, limit: 20 });
    },
    enabled: Boolean(schoolId && classId),
  });
  const upload = useMutation({
    mutationFn: async () => {
      const file = await pickDocumentAsset();
      if (!file) return false;
      if (!schoolId || schoolId !== getActiveSchoolId()) throw new Error(copy('Bạn đã đổi trường. Hãy chọn lại tệp.', 'School changed. Please select the file again.'));
      if (slotId) await MaterialApi.uploadSlotMaterial(slotId, file, title.trim() || undefined);
      else await MaterialApi.uploadClassMaterial(classId, { file, title });
      return true;
    },
    onSuccess: saved => {
      if (!saved) return;
      setTitle('');
      if (page === 1) void materials.refetch();
      else setPage(1);
    },
  });
  const download = useMutation({
    mutationFn: async (row: ClassMaterial) => {
      const response = await MaterialApi.getMaterialDownloadUrl(row.id);
      const url = response.data?.download_url ?? response.data?.url;
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw new Error(copy('Thiếu đường dẫn tải xuống.', 'Download link missing.'));
      await downloadAndShareFile({ url, fileName: response.data?.file_name ?? row.file_name ?? 'edux-document' });
    },
  });
  const rows = materials.data?.data ?? [];
  return <WorkspaceScreen title={slotId ? copy('Tài liệu buổi học', 'Session materials') : copy('Tài liệu lớp', 'Class materials')}
    subtitle={slotLabel} query={materials}>
    <MutationError error={upload.error || download.error} />
    {canUpload ? <Card>
      <InputField label={copy('Tên tài liệu', 'Material title')} placeholder={copy('Để trống để dùng tên tệp', 'Uses the file name if left empty')}
        value={title} onChangeText={setTitle} maxLength={255} editable={!upload.isPending} />
      <Button label={copy('Chọn và tải tệp lên', 'Choose and upload file')} loading={upload.isPending}
        onPress={() => upload.mutate()} />
      {upload.data === true ? <Text accessibilityLiveRegion="polite" style={{ color: colors.success }}>
        {copy('Đã tải tài liệu lên.', 'Material uploaded.')}
      </Text> : null}
    </Card> : null}
    {rows.length ? rows.map(row => <Card key={row.id}>
      <Text style={[sharedStyles.title, { color: colors.text }]}>{row.title || row.file_name}</Text>
      {row.description ? <Text selectable style={[sharedStyles.body, { color: colors.textSecondary }]}>{row.description}</Text> : null}
      {row.file_name && row.file_name !== row.title ? <Text style={[sharedStyles.meta, { color: colors.textMuted }]}>{row.file_name}</Text> : null}
      <Button label={copy('Tải xuống', 'Download')} variant="secondary" disabled={download.isPending}
        loading={download.isPending && download.variables?.id === row.id} onPress={() => download.mutate(row)} />
    </Card>) : <EmptyView title={copy('Chưa có tài liệu', 'No materials yet')} />}
    <PageNavigator page={page} count={getPageCount(materials.data?.pagination)} onChange={setPage} />
  </WorkspaceScreen>;
}

type ForumPost={ id:string; title:string; content:string; comments?:{id:string;content:string}[] };
export function ForumScreen() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s=>s.currentTenant?.schoolId);
  const [title,setTitle]=useState('');
  const [content,setContent]=useState('');
  const feed=useQuery({queryKey:['forum',schoolId],queryFn:()=>ForumApi.listPosts({limit:30})});
  const create=useMutation({mutationFn:()=>ForumApi.createPost({title:title.trim(),content:content.trim()}),
    onSuccess:()=>{setTitle('');setContent('');void feed.refetch();}});
  const payload=feed.data?.data;
  const posts:ForumPost[]=Array.isArray(payload)?payload:payload?.posts??payload?.items??[];
  return <WorkspaceScreen title={copy('Diễn đàn','Forum')} query={feed}>
    <InputField label={copy('Tiêu đề','Title')} value={title} onChangeText={setTitle} maxLength={200} />
    <InputField label={copy('Nội dung','Content')} multiline value={content} onChangeText={setContent} />
    <Button label={copy('Đăng bài','Post')} disabled={!title.trim()||!content.trim()} loading={create.isPending} onPress={()=>create.mutate()} />
    <MutationError error={create.error} />
    <ItemList records={posts} render={post=><ItemCard key={post.id} title={post.title} detail={post.content}>
      <Button label={copy('Mở thảo luận','Open discussion')} onPress={()=>router.push(`/forum/${post.id}` as never)} />
    </ItemCard>} />
  </WorkspaceScreen>;
}

export function ForumPostScreen() {
  const {postId}=useLocalSearchParams<{postId:string}>();
  const schoolId=useSchoolStore(s=>s.currentTenant?.schoolId);
  const copy=useCopy();
  const [content,setContent]=useState('');
  const post=useQuery({queryKey:['forum-post',schoolId,postId],queryFn:async()=>(await ForumApi.getPost(postId)).data as ForumPost});
  const change=useMutation({mutationFn:(action:'like'|'comment')=>action==='like'?ForumApi.toggleLike(postId):ForumApi.addComment(postId,{content:content.trim()}),
    onSuccess:(_res,action)=>{if(action==='comment')setContent('');void post.refetch();}});
  return <WorkspaceScreen title={post.data?.title||copy('Thảo luận','Discussion')} query={post}>
    {post.data ? <ItemCard title={post.data.title} detail={post.data.content}><Button label={copy('Đổi trạng thái thích','Toggle like')} variant="secondary"
      disabled={change.isPending} onPress={()=>change.mutate('like')} /></ItemCard> : null}
    {(post.data?.comments??[]).map(c=><ItemCard key={c.id} title={copy('Bình luận','Comment')} detail={c.content} />)}
    <InputField label={copy('Bình luận','Comment')} value={content} onChangeText={setContent} multiline />
    <Button label={copy('Gửi bình luận','Send comment')} disabled={!content.trim()||change.isPending} onPress={()=>change.mutate('comment')} />
    <MutationError error={change.error} />
  </WorkspaceScreen>;
}

export function ProjectsScreen() {
  const copy=useCopy();
  const schoolId=useSchoolStore(s=>s.currentTenant?.schoolId);
  const role=useSchoolStore(s=>s.getEffectiveRole());
  const student = role === 'student';
  const [chosenClass, chooseClass] = useState('');
  const [projectName, setProjectName] = useState('');
  const classes = useQuery({
    queryKey: ['project-classes', role, schoolId],
    queryFn: () => role === 'school_admin' ? AdminApi.getClasses() : ClassApi.getMyClasses(),
    enabled: Boolean(schoolId),
  });
  const groups: { id: string; class_code?: string; subject_name?: string }[] =
    classes.data?.data?.classes ?? classes.data?.data ?? [];
  const classId = groups.some(row => row.id === chosenClass) ? chosenClass : groups[0]?.id;
  const query=useQuery({
    queryKey:['projects',schoolId,role,student ? 'mine' : classId],
    queryFn: () => student ? ProjectsApi.getMyProjects() : ProjectsApi.getClassProjects(classId),
    enabled: Boolean(schoolId && (student || classId)),
  });
  const invitations=useQuery({queryKey:['project-invitations',schoolId],queryFn:ProjectsApi.getMyInvitations, enabled: student});
  const create = useMutation({
    mutationFn: () => ProjectsApi.createProject({ classId, name: projectName.trim() }),
    onSuccess: () => { setProjectName(''); void query.refetch(); },
  });
  const respond=useMutation({mutationFn:({id,accept}:{id:string;accept:boolean})=>accept?ProjectsApi.acceptInvitation(id):ProjectsApi.rejectInvitation(id),
    onSuccess:()=>{void invitations.refetch();void query.refetch();}});
  type Project={id:string;title?:string;name?:string;description?:string};
  type Invitation={id:string;project_name?:string;status?:string};
  const rows:Project[]=query.data?.data??[];
  const invites:Invitation[]=invitations.data?.data??[];
  return <WorkspaceScreen title={copy('Dự án nhóm','Team projects')} query={student || classId ? query : undefined}>
    <MutationError error={classes.error || create.error || invitations.error || respond.error} />
    <ChipBar items={groups.map(row => ({ key:row.id, label:row.class_code || row.subject_name || row.id }))}
      selectedKey={classId ?? ''} onSelect={chooseClass} />
    {student && classId ? <ItemCard title={copy('Tạo dự án trong lớp', 'Create a project in this class')}>
      <InputField label={copy('Tên dự án', 'Project name')} value={projectName} onChangeText={setProjectName} maxLength={200} />
      <Button label={copy('Tạo dự án', 'Create project')} disabled={!projectName.trim()} loading={create.isPending} onPress={() => create.mutate()} />
    </ItemCard> : null}
    {invites.filter(row=>!row.status||row.status.toLowerCase()==='pending').map(invite=><ItemCard key={invite.id}
      title={invite.project_name||copy('Lời mời dự án','Project invitation')}>
      <Button label={copy('Chấp nhận','Accept')} disabled={respond.isPending} onPress={()=>respond.mutate({id:invite.id,accept:true})} />
      <Button label={copy('Từ chối','Decline')} disabled={respond.isPending} variant="secondary" onPress={()=>respond.mutate({id:invite.id,accept:false})} />
    </ItemCard>)}
    <ItemList records={rows} render={row=><ItemCard key={row.id} title={row.name||row.title||copy('Dự án','Project')} detail={row.description}>
      <Button label={copy('Xem việc trong nhóm','View project tasks')} onPress={()=>router.push(`/projects/${row.id}` as never)} />
    </ItemCard>} />
  </WorkspaceScreen>;
}

export function ProjectTasksScreen() {
  const {projectId}=useLocalSearchParams<{projectId:string}>();
  const copy=useCopy();
  const schoolId=useSchoolStore(s=>s.currentTenant?.schoolId);
  const role=useSchoolStore(s=>s.getEffectiveRole());
  const userId=useAuthStore(s=>s.user?.id);
  const [title, setTitle] = useState('');
  const project=useQuery({queryKey:['project',schoolId,projectId],queryFn:()=>ProjectsApi.getProject(projectId)});
  const list=useQuery({queryKey:['project-tasks',schoolId,projectId],queryFn:()=>ProjectsApi.getTasks(projectId)});
  const create=useMutation({mutationFn:()=>ProjectsApi.createTask(projectId,{title:title.trim()}),
    onSuccess:()=>{setTitle('');void list.refetch();}});
  const move=useMutation({mutationFn:({id,status}:{id:string;status:string})=>ProjectsApi.updateTaskStatus(projectId,id,status),
    onSuccess:()=>list.refetch()});
  const payload=list.data?.data;
  const tasks:{id:string;title:string;status?:string;description?:string;assignee_id?:string;created_by?:string}[]=
    Array.isArray(payload)?payload:payload?.tasks??[];
  const statuses = [
    { key:'todo',label:copy('Cần làm','To do') }, { key:'in_progress',label:copy('Đang làm','In progress') },
    { key:'in_review',label:copy('Đang duyệt','In review') }, { key:'done',label:copy('Hoàn thành','Done') },
  ];
  const writable = role === 'student' && project.data?.data?.status === 'active';
  const owner = project.data?.data?.owner_id === userId;
  return <WorkspaceScreen title={project.data?.data?.name ?? copy('Công việc dự án','Project tasks')} query={list}>
    <MutationError error={project.error || create.error || move.error} />
    {writable ? <ItemCard title={copy('Thêm công việc', 'Add task')}>
      <InputField label={copy('Tên công việc','Task title')} value={title} onChangeText={setTitle} maxLength={255} />
      <Button label={copy('Thêm','Add')} loading={create.isPending} disabled={!title.trim()} onPress={()=>create.mutate()} />
    </ItemCard> : null}
    {statuses.map(status => <React.Fragment key={status.key}>
      <SectionTitle title={status.label} />
      <ItemList records={tasks.filter(task => task.status === status.key)} render={task=><ItemCard key={task.id} title={task.title} detail={task.description}>
        {writable && (owner || userId === task.assignee_id || userId === task.created_by) && !move.isPending ?
          <ChipBar items={statuses} selectedKey={status.key} onSelect={key=>{
            if (key !== status.key) move.mutate({ id:task.id,status:key });
          }} /> : null}
      </ItemCard>} />
    </React.Fragment>)}
  </WorkspaceScreen>;
}
