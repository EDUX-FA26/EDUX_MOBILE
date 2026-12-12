export interface ColorPalette {
  mode: 'light' | 'dark';
  primary: string;
  primaryDark: string;
  primarySoft: string;
  primaryBorder: string;
  accentAi: string;
  accentAiSoft: string;
  background: string;
  surface: string;
  surfaceMuted: string;
  card: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  info: string;
  infoSoft: string;
  tabBar: string;
  tabInactive: string;
  white: string;
}

export const LIGHT_COLORS: ColorPalette = {
  mode: 'light',
  primary: '#F27024',
  primaryDark: '#D95B14',
  primarySoft: '#FFF3EC',
  primaryBorder: '#FED7BF',
  accentAi: '#7C3AED',
  accentAiSoft: '#F3E8FF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  card: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  tabBar: '#FFFFFF',
  tabInactive: '#94A3B8',
  white: '#FFFFFF',
};

export const DARK_COLORS: ColorPalette = {
  mode: 'dark',
  primary: '#F97316',
  primaryDark: '#EA580C',
  primarySoft: '#2E1A0F',
  primaryBorder: '#7C2D12',
  accentAi: '#A78BFA',
  accentAiSoft: '#2E1065',
  background: '#0B1120',
  surface: '#111827',
  surfaceMuted: '#1E293B',
  card: '#1E293B',
  border: '#334155',
  text: '#F8FAFC',
  textSecondary: '#E2E8F0',
  textMuted: '#94A3B8',
  success: '#22C55E',
  successSoft: '#052E16',
  warning: '#F59E0B',
  warningSoft: '#451A03',
  error: '#EF4444',
  errorSoft: '#450A0A',
  info: '#60A5FA',
  infoSoft: '#172554',
  tabBar: '#0F172A',
  tabInactive: '#64748B',
  white: '#FFFFFF',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;
