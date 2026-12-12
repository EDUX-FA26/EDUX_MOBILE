import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, ChipBar, InputField } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, listRows, useCopy } from '../../components/ui/WorkspaceScreen';
import { AdminApi, SemesterApi, SubjectApi } from '../../services/api/admin.service';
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
      value={values[field.key] ?? ''} secureTextEntry={field.secret}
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
    return <RecordForm prefix={prefix} title={copy('Đối tượng nhận thông báo', 'Notification recipients')}
      fields={[{ ...field('target', 'Người nhận', 'Recipients', true), choices: broadcasts },
        field('title', 'Tiêu đề', 'Title', true), field('message', 'Nội dung', 'Message', true)]}
      submit={copy('Gửi thông báo', 'Send notification')} initial={{ target: 'all' }}
      save={v => role === 'school_admin'
        ? AdminApi.broadcastNotification({ title: text(v, 'title'), message: text(v, 'message'), target: v.target as 'all' | 'student' | 'lecturer' | 'school_admin' })
        : PlatformApi.broadcastNotification({ title: text(v, 'title'), message: text(v, 'message'), target: v.target as 'all' | 'student' | 'lecturer' | 'school_admin' | 'manager' })} />;
  }
  if (!allowed.includes(section)) return null;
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
    {open && section === 'schools' ? <ItemCard title={copy('Khởi tạo trường', 'Provision school')}
      detail={copy('Hệ thống cấp mã trường. Sau khi tạo, mở trường trong danh sách để gửi lời mời School Admin.', 'The system assigns a school code. After creation, open the school in the list to invite a School Admin.')}>
      <Button label={copy('Tạo trường', 'Create school')} loading={operation.isPending}
        onPress={() => confirm(copy('Tạo trường mới?', 'Create a school?'), '', copy, () => operation.mutate(() => PlatformApi.createSchool({})))} />
      <Button label={copy('Đóng', 'Close')} variant="ghost" onPress={props.close} />
      <Feedback operation={operation} copy={copy} />
    </ItemCard> : null}
    {open && section === 'plans' ? <PlanForm prefix={prefix} close={props.close} /> : null}
    {open && section === 'settings' && settings ? <RecordForm {...props} title={copy('Hồ sơ trường', 'School profile')}
      fields={settingsFields} initial={Object.fromEntries(settingsFields.map(f => [f.key, String(settings[f.key] ?? '')]))}
      save={v => settings.setup_completed ? SchoolContextService.updateSchoolSettings(v) : SchoolContextService.completeSchoolSetup(v)} /> : null}
    {open && section === 'settings' && !settings ? <Text style={{ color: colors.textSecondary }}>{copy('Không tìm thấy hồ sơ trường.', 'School profile unavailable.')}</Text> : null}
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

function ClassForm({ prefix, close }: { prefix: readonly unknown[]; close: () => void }) {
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
  if (!catalogs.data) return null;
  const { semesters, subjects, lecturers } = catalogs.data;
  return <RecordForm prefix={prefix} title={copy('Tạo lớp học', 'Create class')} close={close} fields={[
    field('class_code', 'Mã lớp', 'Class code', true),
    { ...field('semester_id', 'Học kỳ', 'Semester', true), choices: choices(semesters) },
    { ...field('subject_id', 'Môn học', 'Subject', true), choices: choices(subjects) },
    { ...field('lecturer_id', 'Giảng viên', 'Lecturer', true), choices: choices(lecturers) },
    field('schedule_text', 'Lịch học', 'Schedule'),
  ]} save={v => AdminApi.createClass({ ...v, class_code: text(v, 'class_code') })} />;
}

function RowActions({ role, section, prefix, row }: {
  role: PortalRole; section: Section; prefix: readonly unknown[]; row: Row;
}) {
  const copy = useCopy();
  const operation = useSave(prefix);
  const [edit, setEdit] = useState(false);
  const id = String(row.id ?? row.user_id ?? '');
  const close = () => setEdit(false);
  const action = (label: string, job: Job) => <Button label={label} variant="outline" disabled={operation.isPending}
    onPress={() => confirm(label, String(row.name ?? row.school_name ?? row.email ?? ''), copy, () => operation.mutate(job))} />;
  if (!id) return null;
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
    {section === 'managers' ? action(active ? copy('Tạm khóa', 'Deactivate') : copy('Kích hoạt', 'Activate'),
      () => PlatformApi.setManagerStatus(String(row.user_id ?? id), !active)) : null}
    {section === 'semesters' && !row.is_locked ? <>
      {row.is_active === false ? action(copy('Mở lại học kỳ', 'Reopen semester'), () => SemesterApi.reopen(id)) :
        action(copy('Đóng học kỳ', 'Close semester'), () => SemesterApi.close(id))}
      {row.is_active && !row.is_current ? action(copy('Chọn làm kỳ hiện tại', 'Set as current semester'), () => SemesterApi.activate(id)) : null}
      {row.is_active === false ? action(copy('Khóa học kỳ', 'Lock semester'), () => SemesterApi.lock(id)) : null}
    </> : null}
    {section === 'subjects' ? action(active ? copy('Ngừng sử dụng môn', 'Archive subject') : copy('Khôi phục môn', 'Restore subject'),
      () => active ? SubjectApi.remove(id) : SubjectApi.restore(id)) : null}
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
    {section === 'schools' && row.status !== 'deleted' ? <>
      {!edit ? <Button label={copy('Mời quản trị trường', 'Invite school admin')} variant="outline" onPress={() => setEdit(true)} /> :
        <RecordForm prefix={prefix} close={close} title={copy('Gửi lời mời', 'Send invitation')} fields={[email]}
          save={v => PlatformApi.inviteSchoolAdmin(id, text(v, 'email'))} />}
      {row.status === 'locked' ? action(copy('Mở khóa trường', 'Unlock school'), () => PlatformApi.unlockSchool(id)) : null}
      {row.status === 'suspended' ? action(copy('Khôi phục trường', 'Restore school'), () => PlatformApi.restoreSchool(id)) : null}
    </> : null}
    {section === 'plans' ? (edit ? <PlanForm prefix={prefix} close={close} row={row} /> :
      <Button label={copy('Chỉnh sửa gói', 'Edit plan')} variant="ghost" onPress={() => setEdit(true)} />) : null}
    <Feedback operation={operation} copy={copy} />
  </>;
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
