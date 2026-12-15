import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Text } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, ChipBar, InputField } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, listRows, useCopy } from '../../components/ui/WorkspaceScreen';
import { AdminApi, SemesterApi, SubjectApi, TopicApi } from '../../services/api/admin.service';
import { PlatformApi } from '../../services/api/platform.service';
import { SchoolContextService } from '../../services/api/auth.service';
import { pickDocumentAsset } from '../../utils/fileHelper';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import type { PortalRole, Row, Section } from './Administration';
import { getActiveSchoolId } from '../../store/tenantSession';

type Copy = ReturnType<typeof useCopy>;
type Values = Record<string, string>;
type Job = () => Promise<any>;
type Field = {
  key: string;
  label: [string, string];
  required?: boolean;
  secret?: boolean;
  multiline?: boolean;
  choices?: { key: string; label: string }[];
};

function useSave(prefix: readonly unknown[]) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (job: Job) => {
      const result = await job();
      if (result?.success === false) throw new Error(result.message);
      return result;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: prefix });
      void client.invalidateQueries({ queryKey: ['notifications'] });
      if (prefix[1] === 'school_admin') void client.invalidateQueries({ queryKey: ['school-calendar', prefix[2]] });
    },
  });
}

function Feedback({ operation, copy }: { operation: ReturnType<typeof useSave>; copy: Copy }) {
  const result = operation.data?.data;
  const failed: { row: number; reason: string; status: string }[] = Array.isArray(result?.results)
    ? result.results.filter((row: { status: string }) => row.status === 'skipped') : [];
  const credentials: { email: string; password: string }[] = result?.credentials ?? [];
  const [reveal, setReveal] = useState(false);
  if (operation.error) return <MutationError error={operation.error} />;
  if (!operation.isSuccess || !operation.data) return null;
  return <ItemCard title={failed.length ? copy('Có dòng bị bỏ qua', 'Some rows were skipped') : copy('Đã lưu thay đổi', 'Changes saved')}
    detail={[
      operation.data.message,
      (result?.verification?.emailSent ?? result?.emailSent) === false ? copy('Email chưa gửi được. Hãy gửi lại từ chi tiết cơ sở.', 'Email delivery failed. Resend from campus details.') : null,
      result?.managerNotified === false ? copy('Đã lưu yêu cầu. Chưa có Manager để nhận thông báo.', 'Request saved. No Manager is available to notify.') : null,
      result?.importedClasses == null ? null : copy('Lớp ', 'Classes ') + result.importedClasses + ' · ' +
        copy('Ghi danh ', 'Enrollments ') + result.importedMembers,
      failed.length ? copy('Số dòng bị bỏ qua ', 'Skipped rows ') + failed.length : null,
      ...failed.map(row => row.row + '. ' + row.reason),
    ].filter(Boolean).join('\n') || undefined}>
    {credentials.length ? <Button label={reveal ? copy('Ẩn mật khẩu tạm', 'Hide temporary passwords') :
      copy('Xem mật khẩu tạm', 'Show temporary passwords')} variant="outline" onPress={() => setReveal(value => !value)} /> : null}
    {reveal && credentials.length ? <ItemCard title={copy('Tài khoản mới', 'New accounts')}
      detail={credentials.map(item => item.email + ' · ' + item.password).join('\n')} /> : null}
  </ItemCard>;
}

function RecordForm({ title, fields, save, prefix, initial = {}, close, submit }: {
  title: string; fields: Field[]; initial?: Values; save: (values: Values) => Promise<any>;
  prefix: readonly unknown[]; close?: () => void; submit?: string;
}) {
  const copy = useCopy();
  const [values, setValues] = useState(initial);
  const operation = useSave(prefix);
  const valid = fields.every(field => !field.required || Boolean(values[field.key]?.trim()));
  return <ItemCard title={title}>
    {fields.map(field => field.choices ? <ItemCard key={field.key} title={copy(...field.label)}>
      <ChipBar items={field.choices} selectedKey={values[field.key] ?? ''}
        onSelect={key => setValues(previous => ({ ...previous, [field.key]: key }))} />
    </ItemCard> : <InputField key={field.key} label={copy(...field.label) + (field.required ? ' *' : '')}
      value={values[field.key] ?? ''} secureTextEntry={field.secret} multiline={field.multiline}
      autoCapitalize={field.secret || field.key.includes('email') ? 'none' : 'sentences'}
      autoCorrect={!field.secret && !field.key.includes('email')}
      onChangeText={value => setValues(previous => ({ ...previous, [field.key]: value }))} />)}
    <Button label={submit || copy('Lưu', 'Save')} loading={operation.isPending} disabled={!valid}
      onPress={() => operation.mutate(() => save(values), { onSuccess: () => {
        if (!close) setValues(initial);
        else setValues(previous => Object.fromEntries(Object.entries(previous).map(([key, value]) =>
          [key, fields.some(field => field.key === key && field.secret) ? '' : value])));
      } })} />
    {close ? <Button label={copy('Đóng', 'Close')} variant="ghost" disabled={operation.isPending} onPress={close} /> : null}
    <Feedback operation={operation} copy={copy} />
  </ItemCard>;
}

const field = (key: string, vi: string, en: string, required = false): Field => ({ key, label: [vi, en], required });
const code = field('code', 'Mã', 'Code', true);
const name = field('name', 'Tên', 'Name', true);
const email = field('email', 'Email', 'Email', true);
const reason = field('reason', 'Lý do', 'Reason', true);
const fullName = field('full_name', 'Họ và tên', 'Full name', true);
const password = { ...field('password', 'Mật khẩu khởi tạo', 'Initial password'), secret: true };
const text = (values: Values, key: string) => values[key]?.trim() ?? '';
const makeDate = (value: string, end = false) => {
  const date = new Date(value + (end ? 'T23:59:59+07:00' : 'T00:00:00+07:00'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) ||
    new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10) !== value) {
    throw new Error('YYYY-MM-DD');
  }
  return date.toISOString();
};
const semesterFields = [code, name, field('academic_year', 'Năm học', 'Academic year', true),
  field('start_date', 'Bắt đầu (YYYY-MM-DD)', 'Starts (YYYY-MM-DD)', true),
  field('end_date', 'Kết thúc (YYYY-MM-DD)', 'Ends (YYYY-MM-DD)', true)];
const semesterPayload = (v: Values) => ({ code: text(v, 'code'), name: text(v, 'name'), academic_year: text(v, 'academic_year'),
  start_date: makeDate(text(v, 'start_date')), end_date: makeDate(text(v, 'end_date'), true) });

function confirm(title: string, description: string, copy: Copy, accept: () => void) {
  Alert.alert(title, description, [{ text: copy('Hủy', 'Cancel'), style: 'cancel' }, { text: copy('Xác nhận', 'Confirm'), onPress: accept }]);
}

export function AdminActions({ role, section, prefix, row, settings }: {
  role: PortalRole; section: Section; prefix: readonly unknown[]; row?: Row; settings?: Row;
}) {
  if (row) return <RowActions role={role} section={section} prefix={prefix} row={row} />;
  return <SectionActions role={role} section={section} prefix={prefix} settings={settings} />;
}

function SectionActions({ role, section, prefix, settings }: {
  role: PortalRole; section: Section; prefix: readonly unknown[]; settings?: Row;
}) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const operation = useSave(prefix);
  const refreshTenant = useSchoolStore(state => state.refreshTenant);
  const props = { prefix, title: copy('Tạo mới', 'Create new'), close: () => setOpen(false) };
  const labels = [{ key: 'student', label: copy('Sinh viên', 'Student') }, { key: 'lecturer', label: copy('Giảng viên', 'Lecturer') }];
  const broadcasts = [{ key: 'all', label: copy('Tất cả', 'Everyone') }, ...labels,
    { key: 'school_admin', label: copy('Quản trị trường', 'School admins') },
    ...(role === 'superadmin' ? [{ key: 'manager', label: 'Manager' }] : [])];
  const allowed = ['users', 'classes', 'departments', 'semesters', 'subjects', 'broadcast', 'managers', 'schools', 'plans', 'settings'];
  const isFile = section === 'users' || section === 'classes';
  const importFile = () => operation.mutate(async () => {
    const originalSchoolId = getActiveSchoolId();
    const file = await pickDocumentAsset();
    if (!file) return null;
    if (!originalSchoolId || originalSchoolId !== getActiveSchoolId()) {
      throw Error(copy('Bạn đã đổi trường. Hãy chọn lại tệp.', 'School changed. Please select the file again.'));
    }
    const allowedExtension = section === 'users' ? /\.(xlsx|csv)$/i : /\.xlsx$/i;
    if (!allowedExtension.test(file.name)) throw new Error(copy('Định dạng tệp không được hỗ trợ.', 'Unsupported file format.'));
    return section === 'users' ? AdminApi.importUsersList(file) : AdminApi.importClassesExcel(file);
  });

  if (section === 'broadcast') {
    if (role === 'manager') return <ManagerBroadcast prefix={prefix} />;
    return <RecordForm prefix={prefix} title={copy('Đối tượng nhận thông báo', 'Notification recipients')}
      fields={[{ ...field('target', 'Người nhận', 'Recipients', true), choices: broadcasts },
        field('title', 'Tiêu đề', 'Title', true), field('message', 'Nội dung', 'Message', true)]}
      submit={copy('Gửi thông báo', 'Send notification')} initial={{ target: 'all' }}
      save={v => role === 'school_admin'
        ? AdminApi.broadcastNotification({ title: text(v, 'title'), message: text(v, 'message'), target: v.target as 'all' | 'student' | 'lecturer' | 'school_admin' })
        : PlatformApi.broadcastNotification({ title: text(v, 'title'), message: text(v, 'message'), target: v.target as 'all' | 'student' | 'lecturer' | 'school_admin' | 'manager' })} />;
  }
  if (!allowed.includes(section) || (section === 'schools' && role !== 'superadmin')) return null;
  const settingsFields = [name, field('display_name', 'Tên hiển thị', 'Display name'), field('logo_url', 'URL logo', 'Logo URL'),
    field('address', 'Địa chỉ', 'Address'), field('contact_email', 'Email liên hệ', 'Contact email'),
    field('contact_phone', 'Điện thoại', 'Phone'), field('description', 'Mô tả', 'Description'), field('website', 'Website', 'Website')];
  return <>
    {isFile ? <>
      <Button label={section === 'users' ? copy('Nhập danh sách người dùng', 'Import users') : copy('Nhập khung đào tạo', 'Import curriculum')}
        variant="secondary" loading={operation.isPending} onPress={importFile} multilineLabel />
      <Feedback operation={operation} copy={copy} />
    </> : null}
    {section === 'settings' && settings ? <ItemCard title={String(settings.name)} detail={String(settings.code ?? '')} /> : null}
    {!open ? <Button label={section === 'settings' ? copy('Cập nhật hồ sơ', 'Update school profile') : copy('Tạo mới', 'Create new')}
      onPress={() => setOpen(true)} /> : null}
    {open && section === 'users' ? <RecordForm {...props} initial={{ role: 'student' }}
      fields={[fullName, email, password, { ...field('role', 'Vai trò', 'Role', true), choices: labels },
        field('student_code', 'Mã sinh viên', 'Student code'), field('staff_code', 'Mã giảng viên', 'Staff code')]}
      save={v => AdminApi.createUser({ full_name: text(v, 'full_name'), email: text(v, 'email'), role: v.role,
        password: v.password || undefined, student_code: text(v, 'student_code') || undefined, staff_code: text(v, 'staff_code') || undefined })} /> : null}
    {open && section === 'classes' ? <ClassForm prefix={prefix} close={props.close} /> : null}
    {open && section === 'departments' ? <RecordForm {...props} fields={[code, name]} save={v => AdminApi.createDepartment({ code: text(v, 'code'), name: text(v, 'name') })} /> : null}
    {open && section === 'semesters' ? <RecordForm {...props} fields={semesterFields} save={v => SemesterApi.create(semesterPayload(v))} /> : null}
    {open && section === 'subjects' ? <RecordForm {...props} fields={[code, name]} save={v => SubjectApi.create({ code: text(v, 'code'), name: text(v, 'name') })} /> : null}
    {open && section === 'managers' ? <RecordForm {...props}
      fields={[fullName, email, field('username', 'Tên đăng nhập', 'Username', true), { ...password, required: true }]}
      save={v => PlatformApi.createManager({ fullName: text(v, 'full_name'), email: text(v, 'email'), username: text(v, 'username'), password: v.password })} /> : null}
    {open && section === 'schools' ? <RecordForm {...props} title={copy('Tạo cơ sở FPT', 'Create FPT campus')}
      fields={[code, name, field('address', 'Địa chỉ', 'Address', true), field('representativeEmail', 'Email đại diện / School Admin', 'Representative / School Admin email', true),
        field('projectedStudentCount', 'Số sinh viên dự kiến', 'Projected students', true)]}
      save={v => {
        const count = Number(v.projectedStudentCount);
        if (!Number.isInteger(count) || count < 1 || count > 10_000_000) throw new Error(copy('Số sinh viên dự kiến không hợp lệ.', 'Projected student count is invalid.'));
        return PlatformApi.createSchool({ code: text(v, 'code').toUpperCase(), name: text(v, 'name'), address: text(v, 'address'),
          representativeEmail: text(v, 'representativeEmail'), projectedStudentCount: count });
      }} /> : null}
    {open && section === 'plans' ? <PlanForm prefix={prefix} close={props.close} /> : null}
    {open && section === 'settings' && settings ? <RecordForm {...props} title={copy('Hồ sơ trường', 'School profile')}
      fields={settingsFields} initial={Object.fromEntries(settingsFields.map(f => [f.key, String(settings[f.key] ?? '')]))}
      save={async v => {
        if (settings.setup_completed) return SchoolContextService.updateSchoolSettings(v);
        const id = getActiveSchoolId();
        const result = await SchoolContextService.completeSchoolSetup(v);
        const tenant = await refreshTenant();
        if (tenant?.schoolId === id && tenant.setupCompleted && !tenant.academicAccess) router.replace('/school-admin/billing' as never);
        return result;
      }} /> : null}
    {open && section === 'settings' && !settings ? <Text style={{ color: colors.textSecondary }}>{copy('Không tìm thấy hồ sơ trường.', 'School profile unavailable.')}</Text> : null}
  </>;
}

function CampusOperations({ role, row, prefix }: { role: PortalRole; row: Row; prefix: readonly unknown[] }) {
  const copy = useCopy();
  const superadmin = role === 'superadmin';
  const id = String(row.id);
  const primary = String(row.deployment_representative_email ?? '');
  const verified = Boolean(row.deployment_verified_at);
  const openStatus = row.status === 'active' || row.status === 'pending_setup';
  const [panel, select] = useState<'edit' | 'assign' | 'history' | 'contact' | 'proposal' | 'invite' | 'support' | 'lock' | 'suspend'>();
  const operation = useSave(prefix);
  const managers = useQuery({
    queryKey: [...prefix, 'assignment-choices'],
    queryFn: () => PlatformApi.getManagers({ limit: 100, status: 'true' }),
    enabled: superadmin && panel === 'assign',
  });
  const history = useQuery({
    queryKey: [...prefix, 'assignments', id], queryFn: () => PlatformApi.getAssignments(id),
    enabled: superadmin && panel === 'history',
  });
  const plans = useQuery({
    queryKey: [...prefix, 'proposals'], queryFn: () => PlatformApi.getPlans(false),
    enabled: role === 'manager' && panel === 'proposal',
  });
  const close = () => select(undefined);
  const show = (label: string, key: NonNullable<typeof panel>) =>
    <Button key={key} label={label} variant="outline" onPress={() => select(panel === key ? undefined : key)} />;
  const action = (label: string, run: Job) => <Button label={label} variant="outline" disabled={operation.isPending}
    onPress={() => confirm(label, String(row.name ?? ''), copy, () => operation.mutate(run))} />;
  const contactFields = [
    field('address', 'Địa chỉ', 'Address', true),
    field('contactEmail', 'Email liên hệ', 'Contact email', true),
    field('contactPhone', 'Điện thoại', 'Phone'),
  ];
  const canInvite = openStatus && (primary ? role === 'manager' && verified && row.invitation_status !== 'accepted'
    : role === 'manager' ? Boolean(row.fpt_approved_at) : Boolean(row.campus_initialized_at));
  const status = {
    confirmed: copy('Đã xác nhận', 'Confirmed'),
    pending: copy('Chờ đại diện xác nhận', 'Awaiting representative'),
    expired: copy('Liên kết đã hết hạn', 'Link expired'),
    revoked: copy('Liên kết đã thu hồi', 'Link revoked'),
    not_sent: copy('Chưa gửi xác minh', 'Verification not sent'),
    not_required: copy('Cơ sở có trước luồng xác nhận', 'Campus predates verification'),
  }[String(row.deployment_verification_status)];
  return <>
    <ItemCard title={copy('Triển khai cơ sở', 'Campus deployment')} detail={[
      status, primary, row.manager_email, row.proposed_plan_name,
    ].filter(Boolean).join('\n')} />
    {superadmin && row.status !== 'deleted' ? <>
      {show(copy('Sửa hồ sơ cơ sở', 'Edit campus'), 'edit')}
      {(verified || !primary) && row.status !== 'archived' ? show(copy('Phân công Manager', 'Assign Manager'), 'assign') : null}
      {show(copy('Lịch sử phân công', 'Assignment history'), 'history')}
      {primary && !verified && row.status === 'pending_setup'
        ? action(copy('Gửi lại xác minh', 'Resend verification'), () => PlatformApi.resendVerification(id)) : null}
      {primary && verified && openStatus ? action(copy('Gửi lại email xác nhận', 'Resend confirmation email'), () => PlatformApi.resendConfirmationEmail(id)) : null}
      {openStatus ? show(copy('Khóa cơ sở', 'Lock campus'), 'lock') : null}
      {row.status === 'active' ? show(copy('Đình chỉ cơ sở', 'Suspend campus'), 'suspend') : null}
      {row.status === 'locked' ? action(copy('Mở khóa', 'Unlock'), () => PlatformApi.unlockSchool(id)) : null}
      {row.status === 'suspended' ? action(copy('Khôi phục', 'Restore'), () => PlatformApi.restoreSchool(id)) : null}
      {row.status !== 'archived' ? action(copy('Xóa mềm cơ sở', 'Soft delete campus'), () => PlatformApi.deleteSchool(id)) : null}
    </> : null}
    {canInvite ? show(copy('Gửi lời mời School Admin', 'Send School Admin invitation'), 'invite') : null}
    {role === 'manager' && openStatus && Boolean(row.fpt_approved_at) && (!primary || verified) ? <>
      {show(copy('Cập nhật liên hệ', 'Update contact'), 'contact')}
      {show(copy('Đề xuất gói', 'Propose plan'), 'proposal')}
    </> : null}
    {row.status !== 'deleted' ? show(copy('Yêu cầu hỗ trợ', 'Support requests'), 'support') : null}
    {panel === 'support' ? <SupportRequests campusId={id} allowReply={role === 'manager'} /> : null}
    {panel === 'edit' ? <RecordForm prefix={prefix} title={copy('Sửa cơ sở', 'Edit campus')} close={close}
      fields={[code, name, contactFields[0]]} initial={{ code: String(row.code ?? ''), name: String(row.name ?? ''), address: String(row.address ?? '') }}
      save={v => PlatformApi.updateCampus(id, { code: text(v, 'code'), name: text(v, 'name'), address: text(v, 'address') })} /> : null}
    {panel === 'contact' ? <RecordForm prefix={prefix} title={copy('Cập nhật liên hệ', 'Update contact')} close={close}
      fields={contactFields} initial={{ address: String(row.address ?? ''), contactEmail: String(row.contact_email ?? ''), contactPhone: String(row.contact_phone ?? '') }}
      save={v => PlatformApi.updateCampusContact(id, { address: text(v, 'address'), contactEmail: text(v, 'contactEmail'), contactPhone: text(v, 'contactPhone') })} /> : null}
    {panel === 'invite' && primary ? action(copy('Gửi lời mời tới ', 'Invite ') + primary, () => PlatformApi.inviteSchoolAdmin(id, primary)) : null}
    {panel === 'invite' && !primary ? <RecordForm prefix={prefix} title={copy('Gửi lời mời', 'Send invitation')} close={close}
      fields={[email]} initial={{ email: String(row.onboarding_admin_email ?? '') }} save={v => PlatformApi.inviteSchoolAdmin(id, text(v, 'email'))} /> : null}
    {panel === 'assign' ? <>
      <MutationError error={managers.error} />
      {managers.isPending ? <ItemCard title={copy('Đang tải Manager', 'Loading Managers')} /> : null}
      {managers.isSuccess ? <ItemList records={listRows(managers.data).filter(item => item.is_active === true)}
        render={item => <ItemCard key={String(item.user_id ?? item.id)} title={String(item.full_name ?? item.email)}>
          {action(row.fpt_approved_at ? copy('Phân công', 'Assign') : copy('Xác nhận đủ điều kiện FPT và phân công', 'Approve FPT campus and assign'),
            () => PlatformApi.assignCampusManager(id, String(item.user_id ?? item.id), !row.fpt_approved_at))}
        </ItemCard>} /> : null}
    </> : null}
    {panel === 'history' ? <>
      <MutationError error={history.error} />
      {history.isPending ? <ItemCard title={copy('Đang tải lịch sử', 'Loading history')} /> : null}
      {history.isSuccess ? <ItemList records={listRows(history.data)} render={item => <ItemCard key={String(item.id)}
        title={String(item.email ?? '')} detail={String(item.assigned_at ?? '') + ' · ' + (item.ended_at || copy('Đang phụ trách', 'Current'))} />} /> : null}
    </> : null}
    {panel === 'proposal' ? <>
      <MutationError error={plans.error} />
      {plans.isPending ? <ItemCard title={copy('Đang tải gói', 'Loading plans')} /> : null}
      {plans.isSuccess ? <ItemList records={listRows(plans.data)}
        render={item => <ItemCard key={String(item.id)} title={String(item.name)}>
          {action(copy('Đề xuất gói này', 'Propose this plan'), () => PlatformApi.proposePlan(id, String(item.id)))}
        </ItemCard>} /> : null}
    </> : null}
    {panel === 'lock' || panel === 'suspend' ? <RecordForm key={panel} prefix={prefix} close={close}
      title={panel === 'lock' ? copy('Khóa cơ sở', 'Lock campus') : copy('Đình chỉ cơ sở', 'Suspend campus')} fields={[reason]}
      submit={copy('Xác nhận', 'Confirm')} save={v => panel === 'lock' ? PlatformApi.lockSchool(id, text(v, 'reason')) : PlatformApi.suspendSchool(id, text(v, 'reason'))} /> : null}
    <Feedback operation={operation} copy={copy} />
  </>;
}

function PlanTerms({ id, prefix }: { id: string; prefix: readonly unknown[] }) {
  const copy = useCopy();
  const query = useQuery({ queryKey: [...prefix, 'plan-terms', id], queryFn: () => PlatformApi.getPlanTerms(id) });
  return <ItemCard title={copy('Điều khoản dịch vụ', 'Service terms')}>
    <MutationError error={query.error} />
    {query.isPending ? <ItemCard title={copy('Đang tải điều khoản', 'Loading terms')} /> : null}
    {query.isSuccess ? <ItemList records={listRows(query.data)} render={row => <ItemCard key={String(row.id)}
      title={copy('Phiên bản ', 'Version ') + row.version} detail={String(row.content)} />} /> : null}
    <RecordForm prefix={prefix} title={copy('Công bố điều khoản mới', 'Publish new terms')}
      fields={[{ ...field('content', 'Nội dung', 'Content', true), multiline: true }]} submit={copy('Công bố', 'Publish')}
      save={v => PlatformApi.publishPlanTerms(id, text(v, 'content'))} />
  </ItemCard>;
}

export function SupportRequests({ campusId, allowReply = false }: { campusId?: string; allowReply?: boolean }) {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const prefix = ['campus-support', campusId ?? schoolId];
  const query = useQuery({ queryKey: prefix, queryFn: () => campusId ? PlatformApi.getSupport(campusId) : SchoolContextService.getSupport() });
  const [category, setCategory] = useState<'support' | 'plan_upgrade'>('support');
  return <ItemCard title={copy('Hỗ trợ cơ sở', 'Campus support')}>
    <MutationError error={query.error} />
    {query.isPending ? <ItemCard title={copy('Đang tải yêu cầu', 'Loading requests')} /> : null}
    {query.isSuccess ? <ItemList records={listRows(query.data)} render={item => <ItemCard key={String(item.id)}
      title={String(item.subject)} detail={[item.status, item.message, item.resolution].filter(Boolean).join('\n')}>
      {allowReply && campusId && item.status !== 'resolved' ? <RecordForm prefix={prefix} title={copy('Phản hồi yêu cầu', 'Reply to request')}
        initial={{ status: 'in_progress' }} fields={[
          { ...field('status', 'Trạng thái', 'Status', true), choices: [
            { key: 'in_progress', label: copy('Đang xử lý', 'In progress') }, { key: 'resolved', label: copy('Đã xử lý', 'Resolved') },
          ] },
          { ...field('resolution', 'Phản hồi', 'Reply', true), multiline: true },
        ]} save={v => PlatformApi.answerSupport(campusId, String(item.id), {
          status: v.status === 'resolved' ? 'resolved' : 'in_progress', resolution: text(v, 'resolution'),
        })} /> : null}
    </ItemCard>} /> : null}
    {!campusId ? <>
      <ChipBar items={[{ key: 'support', label: copy('Hỗ trợ', 'Support') }, { key: 'plan_upgrade', label: copy('Nâng cấp gói', 'Plan upgrade') }]}
        selectedKey={category} onSelect={value => setCategory(value === 'plan_upgrade' ? value : 'support')} />
      <RecordForm key={category} prefix={prefix} title={copy('Gửi yêu cầu mới', 'Send a request')}
        fields={[...(category === 'support' ? [field('subject', 'Tiêu đề', 'Subject', true)] : []),
          { ...field('message', 'Nội dung', 'Message', true), multiline: true }]}
        save={v => SchoolContextService.requestSupport({ category, subject: text(v, 'subject') || undefined, message: text(v, 'message') })} />
    </> : null}
  </ItemCard>;
}

function ManagerBroadcast({ prefix }: { prefix: readonly unknown[] }) {
  const copy = useCopy();
  const schools = useQuery({ queryKey: [...prefix, 'notification-campuses'], queryFn: () => PlatformApi.getSchools({ limit: 100 }) });
  return <>
    <MutationError error={schools.error} />
    {schools.isPending ? <ItemCard title={copy('Đang tải các cơ sở', 'Loading campuses')} /> : null}
    {schools.isSuccess ? <RecordForm prefix={prefix} title={copy('Thông báo cho School Admin', 'Notify School Admins')}
      fields={[
        { ...field('schoolId', 'Cơ sở được phân công', 'Assigned campus', true), choices: listRows(schools.data).map(row => ({ key: String(row.id), label: String(row.name) })) },
        field('title', 'Tiêu đề', 'Title', true), { ...field('message', 'Nội dung', 'Message', true), multiline: true },
      ]} save={v => PlatformApi.broadcastNotification({ target: 'school_admin', schoolId: text(v, 'schoolId'), title: text(v, 'title'), message: text(v, 'message') })} /> : null}
  </>;
}

function PlanForm({ prefix, close, row }: { prefix: readonly unknown[]; close: () => void; row?: Row }) {
  const copy = useCopy();
  const planFields = [...(row ? [] : [field('id', 'Mã gói', 'Plan ID', true)]), name, field('description', 'Mô tả', 'Description'),
    field('price_monthly', 'Giá tháng (VND)', 'Monthly price (VND)', true),
    field('price_yearly', 'Giá năm (VND)', 'Yearly price (VND)', true), field('student_limit', 'Hạn mức sinh viên', 'Student limit', true)];
  return <RecordForm prefix={prefix} close={close} title={copy('Gói dịch vụ', 'Subscription plan')}
    fields={planFields} initial={row ? Object.fromEntries(planFields.map(f => [f.key, String(row[f.key] ?? '')])) : {}}
    save={v => {
      const payload = { name: text(v, 'name'), description: text(v, 'description'),
        price_monthly: Number(v.price_monthly), price_yearly: Number(v.price_yearly),
        student_limit: Number(v.student_limit) };
      if (!Number.isFinite(payload.price_monthly) || payload.price_monthly < 0 ||
        !Number.isFinite(payload.price_yearly) || payload.price_yearly < 0 ||
        !Number.isInteger(payload.student_limit) || payload.student_limit < 1) {
        throw Error(copy('Nhập giá hợp lệ và hạn mức sinh viên lớn hơn 0.', 'Enter valid prices and a student limit greater than zero.'));
      }
      return row ? PlatformApi.updatePlan(String(row.id), payload) : PlatformApi.createPlan({ id: text(v, 'id'), ...payload });
    }} />;
}

function ClassForm({ prefix, close, row }: { prefix: readonly unknown[]; close: () => void; row?: Row }) {
  const copy = useCopy();
  const catalogs = useQuery({
    queryKey: [...prefix, 'class-catalogs'],
    queryFn: async () => {
      const [semesters, subjects, lecturers] = await Promise.all([SemesterApi.list({ limit: 100 }), SubjectApi.list({ limit: 100 }), AdminApi.getLecturers()]);
      return { semesters: listRows(semesters), subjects: listRows(subjects), lecturers: listRows(lecturers) };
    },
  });
  const choices = (items: Row[]) => items.map(row => ({
    key: String(row.id ?? row.user_id), label: String(row.code ?? row.name ?? row.full_name ?? row.email),
  }));
  if (catalogs.error) return <MutationError error={catalogs.error} />;
  if (!catalogs.data) return <ItemCard title={copy('Đang tải danh mục lớp', 'Loading class catalogs')} />;
  const { semesters, subjects, lecturers } = catalogs.data;
  return <RecordForm prefix={prefix} title={row ? copy('Chỉnh sửa lớp', 'Edit class') : copy('Tạo lớp học', 'Create class')}
    close={close} initial={row ? Object.fromEntries(['class_code', 'semester_id', 'subject_id', 'lecturer_id', 'schedule_text'].map(key => [key, String(row[key] ?? '')])) : undefined} fields={[
    field('class_code', 'Mã lớp', 'Class code', true),
    { ...field('semester_id', 'Học kỳ', 'Semester', true), choices: choices(semesters) },
    { ...field('subject_id', 'Môn học', 'Subject', true), choices: choices(subjects) },
    { ...field('lecturer_id', 'Giảng viên', 'Lecturer', true), choices: choices(lecturers) },
    field('schedule_text', 'Lịch học', 'Schedule'),
  ]} save={v => {
    const payload = { ...v, class_code: text(v, 'class_code'), schedule_text: text(v, 'schedule_text') || undefined };
    return row ? AdminApi.updateClass(String(row.id), payload) : AdminApi.createClass(payload);
  }} />;
}

function RowActions({ role, section, prefix, row }: {
  role: PortalRole; section: Section; prefix: readonly unknown[]; row: Row;
}) {
  const copy = useCopy();
  const operation = useSave(prefix);
  const [edit, setEdit] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showTopics, setShowTopics] = useState(false);
  const id = String(row.id ?? row.user_id ?? '');
  const close = () => setEdit(false);
  const action = (label: string, job: Job) => <Button label={label} variant="outline" disabled={operation.isPending}
    onPress={() => confirm(label, String(row.name ?? row.school_name ?? row.email ?? ''), copy, () => operation.mutate(job))} />;
  if (!id) return null;
  if (section === 'schools') return <CampusOperations role={role} row={row} prefix={prefix} />;
  const active = row.is_active === true || (row.is_active == null && row.status === 'active');
  return <>
    {section === 'users' && ['student', 'lecturer'].includes(String(row.role)) ? <>
      {action(active ? copy('Tạm khóa', 'Suspend') : copy('Kích hoạt', 'Activate'), () => active ? AdminApi.suspendUser(id) : AdminApi.activateUser(id))}
      {!edit ? <Button label={copy('Sửa mã thành viên', 'Edit member code')} variant="ghost" onPress={() => setEdit(true)} /> : null}
      {edit ? <RecordForm prefix={prefix} close={close} title={copy('Thông tin trong trường', 'School membership')}
        fields={[row.role === 'student' ? field('student_code', 'Mã sinh viên', 'Student code') : field('staff_code', 'Mã giảng viên', 'Staff code')]}
        initial={{ student_code: String(row.student_code ?? ''), staff_code: String(row.staff_code ?? '') }}
        save={v => AdminApi.updateUser(id, row.role === 'student' ? { student_code: text(v, 'student_code') } : { staff_code: text(v, 'staff_code') })} /> : null}
    </> : null}
    {section === 'managers' ? <>
      {action(active ? copy('Tạm khóa', 'Deactivate') : copy('Kích hoạt', 'Activate'),
        () => PlatformApi.setManagerStatus(String(row.user_id ?? id), !active))}
      {edit ? <RecordForm prefix={prefix} close={close} title={copy('Chỉnh sửa Manager', 'Edit Manager')}
        fields={[field('username', 'Tên đăng nhập', 'Username', true), fullName]}
        initial={{ username: String(row.username ?? ''), full_name: String(row.full_name ?? '') }}
        save={v => PlatformApi.updateManager(String(row.user_id ?? id), { username: text(v, 'username'), fullName: text(v, 'full_name') })} />
        : <Button label={copy('Chỉnh sửa Manager', 'Edit Manager')} variant="secondary" onPress={() => setEdit(true)} />}
    </> : null}
    {section === 'departments' ? <>
      {active ? action(copy('Ngừng hoạt động khoa', 'Deactivate department'), () => AdminApi.deleteDepartment(id))
        : action(copy('Kích hoạt khoa', 'Activate department'), () => AdminApi.updateDepartment(id, { is_active: true }))}
      {edit ? <RecordForm prefix={prefix} close={close} title={copy('Chỉnh sửa khoa', 'Edit department')} fields={[code, name]}
        initial={{ code: String(row.code ?? ''), name: String(row.name ?? '') }}
        save={v => AdminApi.updateDepartment(id, { code: text(v, 'code'), name: text(v, 'name') })} />
        : <Button label={copy('Chỉnh sửa khoa', 'Edit department')} variant="secondary" onPress={() => setEdit(true)} />}
    </> : null}
    {section === 'classes' ? <>
      {edit ? <ClassForm prefix={prefix} close={close} row={row} />
        : <Button label={copy('Chỉnh sửa lớp', 'Edit class')} variant="secondary" onPress={() => setEdit(true)} />}
      {action(copy('Xóa lớp học', 'Delete class'), () => AdminApi.deleteClass(id))}
    </> : null}
    {section === 'semesters' && !row.is_locked ? <>
      {row.is_active === false ? action(copy('Mở lại học kỳ', 'Reopen semester'), () => SemesterApi.reopen(id)) :
        action(copy('Đóng học kỳ', 'Close semester'), () => SemesterApi.close(id))}
      {row.is_active && !row.is_current ? action(copy('Chọn làm kỳ hiện tại', 'Set as current semester'), () => SemesterApi.activate(id)) : null}
      {row.is_active === false ? action(copy('Khóa học kỳ', 'Lock semester'), () => SemesterApi.lock(id)) : null}
    </> : null}
    {section === 'subjects' ? <>
      {action(active ? copy('Ngừng sử dụng môn', 'Archive subject') : copy('Khôi phục môn', 'Restore subject'),
        () => active ? SubjectApi.remove(id) : SubjectApi.restore(id))}
      <Button label={copy('Chủ đề môn học', 'Subject topics')} variant="secondary" onPress={() => setShowTopics(!showTopics)} />
      {showTopics ? <TopicPanel subjectId={id} /> : null}
    </> : null}
    {section === 'subscriptions' && row.status === 'active' ? action(copy('Nhắc gia hạn', 'Send renewal reminder'),
      () => PlatformApi.remindSubscriptionRenewal(id)) : null}
    {section === 'refunds' && role === 'superadmin' && row.status === 'requested' ? <>
      {action(copy('Duyệt yêu cầu', 'Approve request'), () => PlatformApi.approveRefund(id))}
      {!edit ? <Button label={copy('Từ chối', 'Reject')} variant="ghost" onPress={() => setEdit(true)} /> :
        <RecordForm prefix={prefix} close={close} title={copy('Từ chối yêu cầu', 'Reject request')} fields={[reason]} save={v => PlatformApi.rejectRefund(id, text(v, 'reason'))} />}
    </> : null}
    {section === 'refunds' && role === 'superadmin' && row.status === 'approved' ? (!edit
      ? <Button label={copy('Ghi nhận đã chuyển tiền', 'Record completed payout')} variant="outline" onPress={() => setEdit(true)} />
      : <RecordForm prefix={prefix} close={close} title={copy('Ghi nhận khoản hoàn đã chuyển', 'Record a refund already paid')}
        fields={[field('payoutReference', 'Mã giao dịch ngân hàng', 'Bank transaction reference', true), field('notes', 'Ghi chú', 'Notes')]}
        submit={copy('Ghi nhận', 'Record payout')}
        save={v => PlatformApi.executeRefund(id, { payoutReference: text(v, 'payoutReference'), notes: text(v, 'notes') || undefined })} />) : null}
    {section === 'plans' ? <>
      {edit ? <PlanForm prefix={prefix} close={close} row={row} /> :
        <Button label={copy('Chỉnh sửa gói', 'Edit plan')} variant="ghost" onPress={() => setEdit(true)} />}
      {action(copy('Ngừng gói', 'Deactivate plan'), () => PlatformApi.deletePlan(id))}
      <Button label={copy(showTerms ? 'Đóng điều khoản' : 'Điều khoản', showTerms ? 'Close terms' : 'Terms')} variant="outline" onPress={() => setShowTerms(!showTerms)} />
      {showTerms ? <PlanTerms id={id} prefix={prefix} /> : null}
    </> : null}
    <Feedback operation={operation} copy={copy} />
  </>;
}

export function TopicPanel({ subjectId, lecturer = false }: { subjectId: string; lecturer?: boolean }) {
  const copy = useCopy();
  const schoolId = useSchoolStore(state => state.currentTenant?.schoolId);
  const [page, setPage] = useState(1);
  const prefix = ['administration', 'topics', schoolId, subjectId];
  const query = useQuery({
    queryKey: [...prefix, page, lecturer],
    queryFn: () => TopicApi.list(subjectId, lecturer ? {} : { includeAll: true, page, limit: 20 }),
    enabled: Boolean(subjectId && schoolId),
  });
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState('');
  const operation = useSave(prefix);
  const description = { ...field('description', 'Mô tả', 'Description'), multiline: true };
  const topicCode = field('code', 'Mã chủ đề', 'Topic code');
  const pages = Number(query.data?.data?.totalPages ?? 1);
  return <ItemCard title={copy('Chủ đề môn học', 'Subject topics')}>
    <MutationError error={query.error} />
    {query.isPending ? <ItemCard title={copy('Đang tải chủ đề', 'Loading topics')} /> : null}
    <Button variant="secondary" label={lecturer ? copy('Đề xuất chủ đề', 'Propose topic') : copy('Tạo chủ đề', 'Create topic')}
      onPress={() => setShowForm(!showForm)} />
    {showForm ? <RecordForm prefix={prefix} close={() => setShowForm(false)}
      title={lecturer ? copy('Đề xuất chủ đề', 'Propose topic') : copy('Tạo chủ đề', 'Create topic')}
      fields={lecturer ? [name, description, field('reason', 'Lý do đề xuất', 'Reason')] : [name, topicCode, description]}
      save={values => {
        const payload = { subjectId, name: text(values, 'name'), description: text(values, 'description') };
        return lecturer ? TopicApi.createProposal({ ...payload, reason: text(values, 'reason') })
          : TopicApi.create({ ...payload, code: text(values, 'code') || undefined });
      }} /> : null}
    {query.isSuccess ? <ItemList records={listRows(query.data)} render={row => {
      const id = String(row.id);
      const pending = row.status === 'pending_approval';
      const legacy = row.review_required === true && row.status === 'approved';
      const toggle = !row.is_active;
      const formTitle = pending ? copy('Duyệt chủ đề đề xuất', 'Approve proposed topic')
        : legacy ? copy('Xác nhận chủ đề cũ', 'Confirm legacy topic') : copy('Sửa chủ đề', 'Edit topic');
      return <ItemCard key={id} title={String(row.name)} detail={[row.code, row.description, row.status].filter(Boolean).join(' · ')}>
        {!lecturer ? <>
          <Button variant="ghost" label={formTitle} onPress={() => setSelected(selected === id ? '' : id)} />
          {selected === id ? <RecordForm prefix={prefix} title={formTitle} close={() => setSelected('')}
            fields={[name, { ...topicCode, required: pending || legacy }, description]}
            initial={{ name: String(row.name ?? ''), code: String(row.code ?? ''), description: String(row.description ?? '') }}
            save={values => {
              const payload = { name: text(values, 'name'), code: text(values, 'code') || null, description: text(values, 'description') };
              if (pending) return TopicApi.reviewProposal(id, { ...payload, status: 'approved' });
              if (legacy) return TopicApi.confirmLegacy(id, payload);
              return TopicApi.update(id, payload);
            }} /> : null}
          {pending ? <Button variant="ghost" label={copy('Từ chối đề xuất', 'Reject proposal')} disabled={operation.isPending}
            onPress={() => confirm(copy('Từ chối đề xuất?', 'Reject proposal?'), String(row.name), copy,
              () => operation.mutate(() => TopicApi.reviewProposal(id, { status: 'rejected' })))} /> : null}
          {row.status === 'approved' ? <Button variant="ghost" label={toggle ? copy('Kích hoạt', 'Activate') : copy('Ngừng dùng', 'Deactivate')}
            disabled={operation.isPending} onPress={() => confirm(copy('Đổi trạng thái chủ đề?', 'Change topic status?'), String(row.name), copy,
              () => operation.mutate(() => TopicApi.toggleStatus(id, toggle)))} /> : null}
        </> : null}
      </ItemCard>;
    }} /> : null}
    {page > 1 ? <Button label={copy('Trang trước', 'Previous page')} variant="ghost" onPress={() => setPage(page - 1)} /> : null}
    {page < pages ? <Button label={copy('Trang sau', 'Next page')} variant="ghost" onPress={() => setPage(page + 1)} /> : null}
    <Feedback operation={operation} copy={copy} />
  </ItemCard>;
}

export function ClassRoster({ row, close }: { row: Row; close: () => void }) {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const id = String(row.id);
  const prefix = ['administration', 'school_admin', schoolId];
  const roster = useQuery({ queryKey: [...prefix, 'roster', id], queryFn: () => AdminApi.getClassStudents(id) });
  const slots = useQuery({ queryKey: [...prefix, 'slots', id], queryFn: () => AdminApi.getClassSlots(id) });
  const operation = useSave(prefix);
  const [identifier, setIdentifier] = useState('');
  return <WorkspaceScreen title={String(row.class_code ?? '')} back={false} query={roster}>
    <Button label={copy('Về danh sách lớp', 'Back to classes')} variant="ghost" onPress={close} />
    <InputField label={copy('Mã sinh viên hoặc email', 'Student code or email')} value={identifier} onChangeText={setIdentifier} autoCapitalize="none" />
    <Button label={copy('Thêm sinh viên', 'Add student')} loading={operation.isPending} disabled={!identifier.trim()}
      onPress={() => operation.mutate(() => AdminApi.addClassStudent(id, { identifier: identifier.trim() }), { onSuccess: () => setIdentifier('') })} />
    <ItemList records={listRows(roster.data)} render={student => {
      const studentId = String(student.id ?? student.user_id ?? student.student_id ?? '');
      return <ItemCard key={studentId} title={String(student.full_name ?? student.email)} detail={String(student.student_code ?? '')}>
        <Button label={copy('Xóa khỏi lớp', 'Remove from class')} variant="ghost" disabled={!studentId || operation.isPending}
          onPress={() => confirm(copy('Xóa khỏi lớp?', 'Remove from class?'), String(student.full_name ?? ''), copy,
            () => operation.mutate(() => AdminApi.removeClassStudent(id, studentId)))} />
      </ItemCard>;
    }} />
    <Feedback operation={operation} copy={copy} />
    {slots.error ? <MutationError error={slots.error} /> : listRows(slots.data).map(slot =>
      <ItemCard key={String(slot.id ?? slot.slot_number)} title={String(slot.title || copy('Buổi ', 'Session ') + slot.slot_number)}
        detail={[slot.date, slot.time, slot.content].filter(Boolean).join(' · ')} />)}
  </WorkspaceScreen>;
}
