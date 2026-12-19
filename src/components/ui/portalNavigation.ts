import {
  BarChart3, Bell, BookMarked, BookOpen, Bot, Building2, CalendarDays, ClipboardCheck, CreditCard,
  FileText, Flame, FolderKanban, GraduationCap, Headphones, Layers, LayoutDashboard, Megaphone,
  MessagesSquare, ShieldCheck, Sparkles, Users, type LucideIcon,
} from 'lucide-react-native';
import type { EffectiveAppRole } from '../../store/schoolStore';
import { resolveHomeRouteByRole } from '../../utils/navigationGuard';

export type PortalItem = { href: string; vi: string; en: string; icon: LucideIcon; matches?: string[]; exact?: boolean };
const item = (href: string, vi: string, en: string, icon: LucideIcon, matches?: string[]): PortalItem =>
  ({ href, vi, en, icon, matches });
const home = (role: EffectiveAppRole, vi = 'Tổng quan', en = 'Overview'): PortalItem =>
  ({ ...item(resolveHomeRouteByRole(role), vi, en, LayoutDashboard), exact: true });
const forum = item('/(shared)/forum', 'Diễn đàn', 'Forum', MessagesSquare);
const projects = item('/(shared)/projects', 'Dự án nhóm', 'Team projects', FolderKanban);

export const portalNavigation: Record<EffectiveAppRole, { core: PortalItem[]; extra?: PortalItem[] }> = {
  student: {
    core: [
      home('student'),
      item('/(student)/(tabs)/learning', 'Góc học tập', 'Learning hub', BookOpen),
      item('/(student)/submissions', 'Bài nộp của tôi', 'My submissions', ClipboardCheck, ['/versions']),
      item('/(student)/learning/focus', 'Phòng học tập trung', 'Focus room', Headphones),
      item('/(student)/learning/study-planner', 'Học tập cá nhân', 'Personalized learning', Sparkles, ['/learning/day', '/learning/study-day', '/learning/results']),
      item('/(student)/(tabs)/classes', 'Lớp học', 'Classes', BookOpen, ['/assignments', '/materials']),
      item('/(student)/learning/streak', 'Chuỗi học tập', 'Learning streak', Flame),
      item('/(student)/flashcards', 'Flashcard', 'Flashcards', BookMarked),
      forum,
    ],
    extra: [
      item('/(student)/(tabs)/ai-chat', 'Trợ lý AI', 'AI assistant', Bot),
      item('/(student)/learning/todos', 'Việc cần làm', 'Tasks', ClipboardCheck),
      projects,
    ],
  },
  lecturer: {
    core: [
      home('lecturer'),
      item('/(lecturer)/flashcards/manage', 'Flashcard', 'Flashcards', BookMarked),
      item('/(lecturer)/(tabs)/classes', 'Lớp học', 'Classes', BookOpen, ['/materials', '/assignments']),
      forum,
    ],
    extra: [
      item('/(lecturer)/(tabs)/grading', 'Chấm điểm', 'Grading', ClipboardCheck),
      item('/(lecturer)/(tabs)/ai-insights', 'Phân tích AI', 'AI insights', Sparkles),
      projects,
    ],
  },
  school_admin: {
    core: [
      home('school_admin'),
      item('/school-admin/users', 'Người dùng', 'Users', Users),
      item('/school-admin/classes', 'Lớp học', 'Classes', GraduationCap),
      item('/school-admin/reports', 'Báo cáo', 'Reports', BarChart3),
      item('/school-admin/broadcast', 'Tạo thông báo', 'Broadcast notifications', Megaphone),
      item('/school-admin/semesters', 'Học kỳ', 'Semesters', CalendarDays),
      item('/school-admin/subjects', 'Môn học', 'Subjects', BookOpen),
      item('/school-admin/settings', 'Hồ sơ trường', 'School profile', Building2),
    ],
    extra: [
      item('/school-admin/departments', 'Khoa / Bộ môn', 'Departments', Layers),
      item('/school-admin/billing', 'Gói dịch vụ', 'Subscription plans', CreditCard),
      item('/school-admin/support', 'Hỗ trợ cơ sở', 'Campus support', Headphones),
    ],
  },
  manager: {
    core: [
      home('manager'),
      item('/manager/schools', 'Quản lý Trường học', 'School Management', Building2),
      item('/manager/subscriptions', 'Hợp đồng thuê', 'Subscriptions', FileText),
      item('/manager/payments', 'Theo dõi Giao dịch', 'Payment Monitoring', CreditCard, ['/manager/transactions', '/manager/refunds']),
      item('/manager/notifications', 'Thông báo & Vận hành', 'Broadcast & Operations', Bell, ['/manager/broadcast']),
    ],
  },
  superadmin: {
    core: [
      home('superadmin', 'Tổng quan & Doanh thu', 'Overview & Revenue'),
      item('/superadmin/managers', 'Quản lý Manager', 'Manager Accounts', Users),
      item('/superadmin/plans', 'Gói dịch vụ SaaS', 'SaaS Plans', Layers),
      item('/superadmin/refunds', 'Thanh toán & giao dịch', 'Payments & Transactions', CreditCard, ['/superadmin/transactions']),
      item('/superadmin/notifications', 'Phát sóng Thông báo', 'Broadcast', Bell, ['/superadmin/broadcast']),
      item('/superadmin/logs', 'Nhật ký hệ thống', 'System Logs', ShieldCheck, ['/superadmin/audit']),
    ],
    extra: [
      item('/superadmin/schools', 'Trường học', 'Schools', Building2),
      item('/superadmin/subscriptions', 'Hợp đồng', 'Subscriptions', FileText),
    ],
  },
};

export const portalRoleNames: Record<EffectiveAppRole, [string, string]> = {
  student: ['Sinh viên', 'Student'],
  lecturer: ['Giảng viên', 'Lecturer'],
  school_admin: ['Quản trị trường', 'School Admin'],
  manager: ['Quản lý vận hành', 'Platform Manager'],
  superadmin: ['Quản trị nền tảng', 'Superadmin'],
};

export const portalAccountRoutes: Record<EffectiveAppRole, string> = {
  student: '/(student)/(tabs)/profile',
  lecturer: '/(lecturer)/(tabs)/profile',
  school_admin: '/school-admin/profile',
  manager: '/manager/profile',
  superadmin: '/superadmin/profile',
};

type SearchCategory = { key: string; href: string; vi: string; en: string; tab?: string };

export const portalSearchCategories: Record<'manager' | 'superadmin', SearchCategory[]> = {
  manager: [
    { key: 'schools', href: '/manager/schools', vi: 'Trường học', en: 'Schools' },
    { key: 'subscriptions', href: '/manager/subscriptions', vi: 'Hợp đồng', en: 'Subscriptions' },
    { key: 'transactions', href: '/manager/payments', vi: 'Giao dịch', en: 'Transactions', tab: 'transactions' },
  ],
  superadmin: [
    { key: 'managers', href: '/superadmin/managers', vi: 'Tài khoản Manager', en: 'Managers' },
    { key: 'plans', href: '/superadmin/plans', vi: 'Gói dịch vụ', en: 'Plans' },
    { key: 'transactions', href: '/superadmin/refunds', vi: 'Giao dịch', en: 'Transactions', tab: 'transactions' },
    { key: 'refunds', href: '/superadmin/refunds', vi: 'Hoàn tiền', en: 'Refunds', tab: 'refunds' },
    { key: 'logs', href: '/superadmin/logs', vi: 'Nhật ký', en: 'Audit logs' },
  ],
};

export function matchPortalItem(pathname: string, { href, matches = [], exact }: PortalItem): boolean {
  const path = href.replace(/\/\([^/]+\)/g, '') || '/';
  if (exact) return pathname === path;
  return [path, ...matches].some(candidate => pathname === candidate ||
    (candidate !== '/' && pathname.startsWith(candidate + '/')));
}
