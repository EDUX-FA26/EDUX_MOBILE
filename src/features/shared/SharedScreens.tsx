import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, ChipBar, InputField, SectionTitle } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { useSchoolStore } from '../../store/schoolStore';
import { useAuthStore } from '../../store/authStore';
import { getActiveSchoolId } from '../../store/tenantSession';
import { AuthService } from '../../services/api/auth.service';
import { NotificationApi, ForumApi, SearchApi } from '../../services/api/dashboard.service';
import { PlatformApi } from '../../services/api/platform.service';
import { ClassApi, MaterialApi } from '../../services/api/studentAcademic.service';
import { AdminApi } from '../../services/api/admin.service';
import { ProjectsApi } from '../../services/api/learning.service';
import { downloadAndShareFile, pickDocumentAsset } from '../../utils/fileHelper';

export function NotificationsScreen() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const userId = useAuthStore(s => s.user?.id);
  const role = useSchoolStore(s => s.getEffectiveRole());
  const platform = role === 'manager' || role === 'superadmin';
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const key = platform ? ['platform','notifications',userId] : ['notifications', schoolId, userId];
  const notifications = useQuery({ queryKey: [...key,page], queryFn: () => platform ? PlatformApi.getNotifications({page,limit:20}) : NotificationApi.list({page,limit:20}) });
  const mark = useMutation({ mutationFn: (id?: string) => platform ? id ? PlatformApi.markNotificationRead(id) : PlatformApi.markAllNotificationsRead() :
    id ? NotificationApi.markAsRead(id) : NotificationApi.markAllAsRead(),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
  type Notice = {id:string;title:string;message:string;is_read?:boolean};
  const payload = notifications.data?.data;
  const entries: Notice[] = Array.isArray(payload) ? payload : payload?.items ?? payload?.notifications ?? [];
  const limit = notifications.data?.pagination?.totalPages ?? payload?.pagination?.totalPages ?? Math.ceil((notifications.data?.pagination?.total ?? 0) / 20);
  return <WorkspaceScreen title={copy('Thông báo','Notifications')} query={notifications}>
    <MutationError error={mark.error} />
    <Button label={copy('Đọc tất cả','Mark all as read')} variant="secondary" disabled={mark.isPending} onPress={() => mark.mutate(undefined)} />
    <ItemList records={entries} render={notice => <ItemCard key={notice.id} title={notice.title} detail={notice.message}>
      {!notice.is_read ? <Button label={copy('Đánh dấu đã đọc','Mark as read')} variant="ghost" disabled={mark.isPending} onPress={() => mark.mutate(notice.id)} /> : null}
    </ItemCard>} />
    {page > 1 ? <Button label={copy('Trang trước','Previous page')} variant="secondary" onPress={() => setPage(page - 1)} /> : null}
    {limit > page ? <Button label={copy('Trang sau','Next page')} variant="secondary" onPress={() => setPage(page + 1)} /> : null}
  </WorkspaceScreen>;
}

export function SearchScreen() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const role = useSchoolStore(s => s.getEffectiveRole());
  const [draft, edit] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const search = useQuery({ queryKey: ['school-search', schoolId, term, page], queryFn: () => SearchApi.search({ q:term, page, limit:20 }),
    enabled:Boolean(term && schoolId) });
  type Result = { id:string;type:string;title:string;description?:string;class_id?:string };
  const rows: Result[] = search.data?.data ?? [];
  return <WorkspaceScreen title={copy('Tìm kiếm','Search')}>
    <InputField label={copy('Nội dung tìm kiếm','Search term')} value={draft} onChangeText={edit} maxLength={100} />
    <Button label={copy('Tìm','Search')} disabled={!draft.trim()} loading={search.isFetching} onPress={() => {setPage(1);setTerm(draft.trim());}} />
    <MutationError error={search.error} />
    {search.isSuccess ? <ItemList records={rows} render={row => <ItemCard key={row.type + row.id} title={row.title} detail={row.description || row.type}>
      {row.type === 'class' && role === 'student' ? <Button label={copy('Mở lớp','Open class')} onPress={() =>
        router.push(`/(student)/classes/${row.id}` as never)} /> : null}
      {row.type === 'class' && role === 'lecturer' ? <Button label={copy('Mở lớp','Open class')} onPress={() =>
        router.push(`/(lecturer)/classes/${row.id}` as never)} /> : null}
      {row.type === 'assignment' && role === 'student' ? <Button label={copy('Mở bài tập','Open assignment')} onPress={() =>
        router.push(`/(student)/assignments/${row.id}` as never)} /> : null}
      {row.type === 'flashcard' && role === 'student' ? <Button label={copy('Mở bộ thẻ','Open deck')} onPress={() =>
        router.push(`/(student)/flashcards/${row.id}` as never)} /> : null}
    </ItemCard>} /> : null}
    {page > 1 ? <Button label={copy('Trang trước','Previous page')} variant="secondary" onPress={() => setPage(page - 1)} /> : null}
    {(search.data?.pagination?.total ?? 0) > page * 20 ? <Button label={copy('Trang sau','Next page')} variant="secondary" onPress={() => setPage(page + 1)} /> : null}
  </WorkspaceScreen>;
}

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
  const { classId } = useLocalSearchParams<{classId:string}>();
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const role = useSchoolStore(s => s.getEffectiveRole());
  const materials = useQuery({ queryKey:['materials',schoolId,classId], queryFn: () => MaterialApi.getClassMaterials(classId), enabled: Boolean(classId) });
  const upload = useMutation({ mutationFn:async () => {
    const file = await pickDocumentAsset();
    if (!file) return;
    if (!schoolId || schoolId !== getActiveSchoolId()) throw Error(copy('Bạn đã đổi trường. Hãy chọn lại tệp.', 'School changed. Please select the file again.'));
    return MaterialApi.uploadClassMaterial(classId,{file});
  },onSuccess: () => materials.refetch() });
  const download = useMutation({ mutationFn:async (row:{id:string;file_name?:string}) => {
    const res = await MaterialApi.getMaterialDownloadUrl(row.id);
    const url = res.data?.download_url ?? res.data?.url ?? res.url;
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw Error(copy('Thiếu đường dẫn tải xuống.','Download URL missing.'));
    await downloadAndShareFile({url,fileName:row.file_name ?? 'edux-document'});
  }});
  type Material={ id:string; title?:string; file_name?:string; description?:string };
  const payload = materials.data?.data;
  const rows:Material[] = Array.isArray(payload) ? payload : payload?.materials ?? [];
  return <WorkspaceScreen title={copy('Tài liệu lớp','Class materials')} query={materials}>
    <MutationError error={upload.error || download.error} />
    {role === 'lecturer' || role === 'school_admin' ? <Button label={copy('Tải tài liệu lên','Upload material')} loading={upload.isPending} onPress={() => upload.mutate()} /> : null}
    <ItemList records={rows} render={row => <ItemCard key={row.id} title={row.title || row.file_name || copy('Tài liệu','Material')} detail={row.description}>
      <Button label={copy('Tải xuống','Download')} variant="secondary" disabled={download.isPending} onPress={() => download.mutate(row)} />
    </ItemCard>} />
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
