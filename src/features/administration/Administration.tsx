import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View, useWindowDimensions } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, ChipBar, InputField, SimpleBarChart } from '../../components/ui/Primitives';
import { EmptyView, LoadingView, QuotaProgressBar, StatTile } from '../../components/ui/StateViews';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, listRows, useCopy } from '../../components/ui/WorkspaceScreen';
import { RoleProfileView } from '../../components/ui/RoleProfileView';
import { AdminApi, ReportsApi, SemesterApi, SubjectApi } from '../../services/api/admin.service';
import { SchoolContextService } from '../../services/api/auth.service';
import { DashboardApi } from '../../services/api/dashboard.service';
import { PlatformApi } from '../../services/api/platform.service';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { AdminActions, ClassRoster, SupportRequests } from './AdminActions';
import { SchoolBilling } from './SchoolBilling';
import { shareCsvReport } from '../../utils/fileHelper';
import { NotificationsScreen } from '../shared/SharedScreens';

export type PortalRole = 'school_admin' | 'manager' | 'superadmin';
type Label = [vi: string, en: string];
export type Row = Record<string, unknown>;

const labels = {
  users: ['Người dùng', 'Users'],
  classes: ['Lớp học', 'Classes'],
  departments: ['Khoa / Bộ môn', 'Departments'],
  semesters: ['Học kỳ', 'Semesters'],
  subjects: ['Môn học', 'Subjects'],
  reports: ['Báo cáo', 'Reports'],
  settings: ['Hồ sơ trường', 'School settings'],
  billing: ['Gói dịch vụ', 'Subscription plans'],
  support: ['Hỗ trợ cơ sở', 'Campus support'],
  schools: ['Trường học', 'Schools'],
  subscriptions: ['Hợp đồng', 'Subscriptions'],
  transactions: ['Giao dịch', 'Transactions'],
  managers: ['Quản lý vận hành', 'Managers'],
  plans: ['Gói dịch vụ', 'Plans'],
  refunds: ['Yêu cầu hoàn tiền', 'Refund requests'],
  audit: ['Nhật ký hệ thống', 'Audit logs'],
  broadcast: ['Gửi thông báo', 'Broadcast notifications'],
  inbox: ['Thông báo đến', 'Inbox'],
  profile: ['Tài khoản', 'Account'],
} satisfies Record<string, Label>;
export type Section = keyof typeof labels;

const menus: Record<PortalRole, Section[]> = {
  school_admin: ['users', 'classes', 'departments', 'semesters', 'subjects', 'reports', 'settings', 'billing', 'support', 'inbox', 'broadcast', 'profile'],
  manager: ['schools', 'subscriptions', 'transactions', 'refunds', 'inbox', 'broadcast', 'profile'],
  superadmin: ['schools', 'managers', 'plans', 'subscriptions', 'transactions', 'refunds', 'broadcast', 'audit', 'inbox', 'profile'],
};

const portalTitles: Record<PortalRole, Label> = {
  school_admin: ['Bảng điều khiển quản trị', 'School administration dashboard'],
  manager: ['Tổng quan vận hành', 'Operations overview'],
  superadmin: ['Tổng quan & Doanh thu', 'Overview & Revenue'],
};

const schoolMetrics: [string, Label][] = [
  ['total_students', ['Sinh viên', 'Students']], ['total_lecturers', ['Giảng viên', 'Lecturers']],
  ['total_classes', ['Lớp học', 'Classes']], ['total_subjects', ['Môn học', 'Subjects']],
  ['total_users', ['Người dùng', 'Users']], ['totalLecturers', ['Giảng viên', 'Lecturers']],
  ['totalStudents', ['Sinh viên', 'Students']], ['totalClasses', ['Lớp học', 'Classes']],
  ['totalSubjects', ['Môn học', 'Subjects']], ['totalUsers', ['Người dùng', 'Users']],
  ['totalAssignments', ['Bài tập', 'Assignments']], ['totalSubmissions', ['Bài nộp', 'Submissions']],
  ['totalAiEvaluations', ['Lượt đánh giá AI', 'AI evaluations']],
];
const platformMetrics: [string, Label][] = [
  ['total_schools', ['Trường học', 'Schools']], ['active_schools', ['Đang hoạt động', 'Active schools']],
  ['active_memberships', ['Thành viên đang hoạt động', 'Active memberships']],
  ['active_contracts', ['Hợp đồng hiệu lực', 'Active subscriptions']],
  ['expiring_contracts', ['Hợp đồng sắp hết hạn', 'Expiring subscriptions']],
  ['total_revenue', ['Doanh thu', 'Revenue']],
];

export function AdministrationHome({ role }: { role: PortalRole }) {
  const copy = useCopy();
  const tenant = useSchoolStore(s => s.currentTenant);
  const userId = useAuthStore(s => s.user?.id);
  const school = role === 'school_admin';
  const overview = useQuery({
    queryKey: ['administration', role, school ? tenant?.schoolId : userId, 'overview'],
    queryFn: school ? DashboardApi.getDashboard : PlatformApi.getOverview,
  });
  const schoolReports = useQuery({
    queryKey: ['administration', role, tenant?.schoolId, 'reports-summary'],
    queryFn: () => ReportsApi.getSystemReports(),
    enabled: school && Boolean(tenant?.schoolId),
  });
  const revenue = useQuery({
    queryKey: ['administration', role, userId, 'revenue'],
    queryFn: PlatformApi.getRevenue,
    enabled: role === 'superadmin',
  });
  const data = overview.data?.data;
  const total = revenue.data?.data?.summary;
  const monthly = (revenue.data?.data?.by_month ?? []) as Row[];
  const semesters = (schoolReports.data?.data?.classesBySemester ?? []) as Row[];
  const plans = (role === 'manager' ? data?.plans ?? [] : []) as Row[];
  return <WorkspaceScreen title={copy(...portalTitles[role])} subtitle={school ? tenant?.schoolName : undefined} back={false} onRefresh={() => {
    void overview.refetch();
    if (school) void schoolReports.refetch();
    if (role === 'superadmin') void revenue.refetch();
  }} refreshing={overview.isRefetching}>
    {overview.isPending ? <LoadingView /> : <MutationError error={overview.error || schoolReports.error || revenue.error} />}
    {role === 'superadmin' && total ? <MetricTiles metrics={[
      ['total_gross_revenue', ['Tổng doanh thu', 'Gross revenue']],
      ['total_revenue', ['Doanh thu ròng', 'Net revenue']],
      ['total_refunded', ['Tổng tiền hoàn', 'Refunded amount']],
      ['total_successful_payments', ['Thanh toán thành công', 'Successful payments']],
    ]} data={total} /> : data && role !== 'superadmin' ? <MetricTiles metrics={school ? schoolMetrics : platformMetrics} data={data.statistics ?? data} /> : null}
    {role === 'superadmin' && total ? <ItemCard title={copy('Doanh thu ròng theo tháng', 'Monthly net revenue')}>
      {monthly.length ? <SimpleBarChart data={monthly.map(row => ({ label: String(row.month), value: Number(row.revenue) }))} /> :
        <EmptyView title={copy('Chưa có giao dịch trong kỳ', 'No transactions in this period')} />}
    </ItemCard> : null}
    {semesters.length ? <ItemCard title={copy('Số lớp theo học kỳ', 'Classes by semester')}>
      <SimpleBarChart data={semesters.map(row => ({ label: String(row.semester_code ?? row.semester_name ?? ''), value: Number(row.class_count) }))} />
    </ItemCard> : null}
    {plans.length ? <ItemCard title={copy('Hợp đồng đang hoạt động theo gói', 'Active subscriptions by plan')}>
      <SimpleBarChart data={plans.map(row => ({ label: String(row.name), value: Number(row.active_subscriptions) }))} />
    </ItemCard> : null}
  </WorkspaceScreen>;
}

function MetricTiles({ metrics, data }: { metrics: [string, Label][]; data?: Row }) {
  const copy = useCopy();
  const { width, fontScale } = useWindowDimensions();
  const fourColumns = width >= 1080 && fontScale < 1.2;
  const currencyKeys = ['total_gross_revenue', 'total_revenue', 'total_refunded'];
  const entries = metrics.filter(([key]) => data?.[key] != null);
  if (!entries.length) return <EmptyView />;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
    {entries.map(([key, label]) =>
      <View key={key} style={{ flexGrow: 1, flexBasis: fourColumns ? '23%' : '45%' }}>
        <StatTile label={copy(...label)} value={currencyKeys.includes(key) ? money(data?.[key]) : String(data?.[key])} />
      </View>)}
  </View>;
}

function money(value: unknown) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'VND' }).format(Number(value));
}

const pageSize = 20;
const sources: Partial<Record<Section, (params: { page: number; limit: number; search?: string; action?: string }) => Promise<any>>> = {
  users: () => AdminApi.getUsers(), classes: AdminApi.getClasses, departments: AdminApi.getDepartments,
  semesters: SemesterApi.list, subjects: params => SubjectApi.list({ ...params, include_inactive: 'true' }),
  reports: () => ReportsApi.getSystemReports(),
  settings: SchoolContextService.getSchoolSettings,
  schools: PlatformApi.getSchools, subscriptions: PlatformApi.getSubscriptions, transactions: PlatformApi.getTransactions,
  managers: PlatformApi.getManagers, plans: () => PlatformApi.getPlans(), refunds: PlatformApi.getRefunds,
  audit: PlatformApi.getAuditLogs,
};

function rowTitle(row: Row, section: Section) {
  if (section === 'classes') return String(row.class_code ?? row.name ?? '');
  if (section === 'transactions' || section === 'refunds') return String(row.order_reference ?? row.school_name ?? row.id);
  return String(row.full_name ?? row.name ?? row.school_name ?? row.action ?? row.title ?? row.email ?? row.id ?? '');
}

function rowDetail(row: Row, section: Section) {
  const date = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleDateString() : undefined;
  const details = section === 'classes'
    ? [row.subject_name, row.semester_name, row.lecturer_name, row.schedule_text]
    : section === 'audit'
      ? [row.actor_email, row.target_type, date(row.created_at)]
      : [row.code, row.email, row.role, row.plan_name, row.status ?? row.membership_status,
        row.amount != null ? money(row.amount) : undefined,
        row.price_monthly != null ? money(row.price_monthly) : undefined,
        date(row.start_date), date(row.end_date), date(row.paid_at ?? row.created_at)];
  return details.filter(Boolean).join(' · ');
}

export function AdministrationSection({ role, section }: { role: PortalRole; section?: string }) {
  const copy = useCopy();
  const params = useLocalSearchParams<{ search?: string; tab?: string }>();
  const keyword = typeof params.search === 'string' ? params.search.slice(0, 100) : '';
  if ((role === 'manager' && section === 'payments') || (role === 'superadmin' && section === 'refunds')) {
    return <PaymentsSection role={role} tab={params.tab === 'refunds' ? 'refunds' : 'transactions'} keyword={keyword} />;
  }
  const alias = role !== 'school_admin' && section === 'notifications' ? 'broadcast' :
    role === 'superadmin' && section === 'logs' ? 'audit' : section;
  if (!menus[role].includes(alias as Section)) {
    return <WorkspaceScreen title={copy('Quản trị', 'Administration')}><EmptyView /></WorkspaceScreen>;
  }
  const active = alias as Section;
  if (active === 'profile') return <RoleProfileView showBack isSchoolScoped={role === 'school_admin'} />;
  if (active === 'billing') return <SchoolBilling />;
  if (active === 'inbox') return <NotificationsScreen />;
  if (active === 'support') return <WorkspaceScreen title={copy(...labels.support)}><SupportRequests /></WorkspaceScreen>;
  return <SectionContent key={active + ':' + keyword} role={role} section={active} initialSearch={keyword} />;
}

function PaymentsSection({ role, tab, keyword }: { role: 'manager' | 'superadmin'; tab: 'transactions' | 'refunds'; keyword: string }) {
  const copy = useCopy();
  const title = role === 'manager' ? copy('Theo dõi Giao dịch', 'Payment Monitoring') :
    copy('Thanh toán & giao dịch', 'Payments & Transactions');
  return <SectionContent key={tab + ':' + keyword} role={role} section={tab} initialSearch={keyword} title={title}
    toolbar={<ChipBar items={[
      { key: 'transactions', label: copy('Giao dịch', 'Transactions') },
      { key: 'refunds', label: copy('Hoàn tiền', 'Refunds') },
    ]} selectedKey={tab} onSelect={key => {
      if (tab !== key) router.setParams({ tab: key, search: '' });
    }} />} />;
}

function SectionContent({ role, section, initialSearch, title, toolbar }: {
  role: PortalRole; section: Section; initialSearch: string; title?: string; toolbar?: React.ReactNode;
}) {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const userId = useAuthStore(s => s.user?.id);
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState(initialSearch);
  const [serverSearch, setServerSearch] = useState(initialSearch);
  const [classRow, setClassRow] = useState<Row>();
  const prefix = ['administration', role, role === 'school_admin' ? schoolId : userId];
  const source = sources[section];
  const serverFiltered = ['schools', 'subscriptions', 'transactions', 'refunds', 'managers', 'audit'].includes(section);
  const queryFilter = serverFiltered && serverSearch ? { [section === 'audit' ? 'action' : 'search']: serverSearch } : {};
  const query = useQuery({
    queryKey: [...prefix, section, page, queryFilter],
    queryFn: () => source!({ page, limit: pageSize, ...queryFilter }),
    enabled: Boolean(source),
  });
  if (classRow) return <ClassRoster row={classRow} close={() => setClassRow(undefined)} />;
  const rows = listRows(query.data);
  const filtered = serverFiltered ? rows : rows.filter(row => [rowTitle(row, section), rowDetail(row, section), row.id]
    .join(' ').toLocaleLowerCase().includes(draft.trim().toLocaleLowerCase()));
  const pagination = query.data?.pagination ?? query.data?.data?.pagination;
  const lastPage = pagination?.totalPages ?? Math.ceil(Number(pagination?.total ?? 0) / pageSize);
  const isReport = section === 'reports';
  const isSettings = section === 'settings';
  const quota = section === 'users' ? query.data?.quota : undefined;
  const runSearch = () => {
    setPage(1);
    setServerSearch(draft.trim());
  };
  return <WorkspaceScreen title={title ?? copy(...labels[section])} back={false} query={source ? query : undefined}
    toolbar={<>
      {toolbar}
      {source && !isReport && !isSettings ? <View style={{ gap: 8 }}>
        <InputField label={serverFiltered ? copy('Tìm kiếm', 'Search') : copy('Lọc danh sách', 'Filter list')}
          value={draft} onChangeText={setDraft} maxLength={100} returnKeyType={serverFiltered ? 'search' : 'done'}
          onSubmitEditing={serverFiltered ? runSearch : undefined} />
        {serverFiltered ? <Button label={copy('Tìm', 'Search')} variant="outline" onPress={runSearch} /> : null}
      </View> : null}
    </>}>
    {quota?.student_limit != null ? <ItemCard title={copy('Hạn mức sinh viên', 'Student quota')}>
      <QuotaProgressBar activeStudents={Number(quota.active_students)} studentLimit={Number(quota.student_limit)} label={quota.plan_name} />
    </ItemCard> : null}
    <AdminActions role={role} section={section} prefix={prefix} settings={isSettings ? query.data?.data : undefined} />
    {isReport ? <>
      <MetricTiles metrics={schoolMetrics} data={query.data?.data} />
      <ReportExports />
    </> : null}
    {source && !isReport && !isSettings ? <>
      <ItemList records={filtered} render={(row) => <ItemCard key={String(row.id ?? row.user_id ?? row.code)}
        title={rowTitle(row, section)} detail={rowDetail(row, section)}>
        {section === 'classes' ? <Button label={copy('Danh sách lớp', 'Class roster')} variant="secondary" onPress={() => setClassRow(row)} /> : null}
        <AdminActions role={role} section={section} prefix={prefix} row={row} />
      </ItemCard>} />
      {lastPage > 1 ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <Button label={copy('Trước', 'Previous')} variant="outline" disabled={page <= 1} onPress={() => setPage(page - 1)} />
        <Text style={{ color: colors.text }}>{page} / {lastPage}</Text>
        <Button label={copy('Sau', 'Next')} variant="outline" disabled={page >= lastPage} onPress={() => setPage(page + 1)} />
      </View> : null}
    </> : null}
  </WorkspaceScreen>;
}

function ReportExports() {
  const copy = useCopy();
  const operation = useMutation({
    mutationFn: async (kind: 'learning' | 'ai') => {
      const response = kind === 'learning' ? await ReportsApi.exportLearningActivity() : await ReportsApi.exportAiTransparency();
      if (!Array.isArray(response?.data)) throw new Error(copy('Dữ liệu báo cáo không hợp lệ', 'Invalid report data'));
      return shareCsvReport(kind === 'learning' ? 'edux-learning-activity.csv' : 'edux-ai-transparency.csv', response.data);
    },
  });
  return <>
    <Button label={copy('Chia sẻ CSV hoạt động học tập', 'Share learning activity CSV')} variant="outline" multilineLabel
      disabled={operation.isPending} onPress={() => operation.mutate('learning')} />
    <Button label={copy('Chia sẻ CSV minh bạch AI', 'Share AI transparency CSV')} variant="outline" multilineLabel
      disabled={operation.isPending} onPress={() => operation.mutate('ai')} />
    {operation.data === false ? <EmptyView title={copy('Báo cáo chưa có dữ liệu', 'The report is empty')} /> : null}
    <MutationError error={operation.error} />
  </>;
}
