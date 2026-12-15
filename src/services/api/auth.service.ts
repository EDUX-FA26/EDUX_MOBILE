import api from '../../config/api';
import type { StoredUser } from '../storage/secureStorage';

export interface LoginResponse {
  success: boolean;
  data: {
    user: StoredUser;
    accessToken: string;
    refreshToken?: string;
  };
}

export interface SchoolMembershipItem {
  id: string;
  name: string;
  code?: string;
  slug?: string;
  role: 'student' | 'lecturer' | 'school_admin' | string;
  status?: string;
  logo_url?: string;
}

export interface TenantContext {
  schoolId: string;
  userId: string;
  role: 'student' | 'lecturer' | 'school_admin' | string;
  schoolName?: string;
  schoolCode?: string;
  schoolStatus?: string;
  approvedCampus?: boolean;
  requiresActivation?: boolean;
  setupCompleted?: boolean;
  academicAccess?: boolean;
  subscription?: Record<string, unknown>;
  [key: string]: unknown;
}

export const AuthService = {
  async login(identifier: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post('/auth/login', { identifier, password }, { anonymous: true });
    return data;
  },

  async googleLogin(credential: string): Promise<LoginResponse> {
    const { data } = await api.post('/auth/google', { credential }, { anonymous: true });
    return data;
  },

  async logout(): Promise<{ success?: boolean }> {
    const { data } = await api.post('/auth/logout', {}, { skipAuthRefresh: true, timeout: 5000 });
    return data;
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.post('/auth/forgot-password', { email }, { anonymous: true });
    return data;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.post('/auth/reset-password', { token, new_password: newPassword }, { anonymous: true });
    return data;
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.patch('/auth/change-password', {
      old_password: oldPassword,
      new_password: newPassword,
    });
    return data;
  },

  async changeAccountPassword(oldPassword: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.patch('/users/me/password', {
      old_password: oldPassword,
      new_password: newPassword,
    });
    return data;
  },

  async firstLoginChangePassword(params: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.post('/auth/first-login-change-password', params);
    return data;
  },

  async getMyProfile() {
    const { data } = await api.get('/users/me', { schoolScoped: true });
    return data;
  },

  async updateMyProfile(payload: Record<string, unknown>) {
    const { data } = await api.patch('/users/me', payload, { schoolScoped: true });
    return data;
  },
};

export type BillingOffer = {
  id: string;
  name: string;
  description?: string;
  price_monthly: number | string;
  price_yearly: number | string;
  student_limit: number | null;
  terms_id: string | null;
  terms_version: number | null;
  terms_content: string | null;
};
export type BillingCheckoutPayload = {
  plan_id: string;
  billing_cycle: 'monthly' | 'yearly';
  terms_id: string;
  accepted: true;
  reviewed_price: number;
  reviewed_student_limit: number | null;
};
export const SchoolContextService = {
  async getMySchools(): Promise<{ success?: boolean; schools: SchoolMembershipItem[] }> {
    const { data } = await api.get('/schools/mine');
    return data;
  },

  async verifySchoolContext(schoolId: string): Promise<{ success?: boolean; tenant: TenantContext }> {
    const { data } = await api.get('/schools/context', {
      headers: { 'X-School-Id': schoolId },
    });
    return data;
  },

  async acceptInvitation(token: string) {
    const { data } = await api.post('/schools/invitations/accept', { token });
    return data;
  },
  async getSupport() {
    const { data } = await api.get('/schools/support', { schoolScoped: true });
    return data;
  },
  async requestSupport(payload: { category: 'support' | 'plan_upgrade'; subject?: string; message: string }) {
    const { data } = await api.post('/schools/support', payload, { schoolScoped: true });
    return data;
  },
  async getSchoolSettings() {
    const { data } = await api.get('/schools/settings', { schoolScoped: true });
    return data;
  },

  async completeSchoolSetup(payload: Record<string, unknown>) {
    const { data } = await api.put('/schools/setup', payload, { schoolScoped: true });
    return data;
  },

  async updateSchoolSettings(payload: Record<string, unknown>) {
    const { data } = await api.patch('/schools/settings', payload, { schoolScoped: true });
    return data;
  },

  async getBillingPlans() {
    const { data } = await api.get('/schools/billing/plans', { schoolScoped: true });
    return data;
  },

  async createBillingCheckout(payload: BillingCheckoutPayload) {
    const { data } = await api.post('/schools/billing/checkout', payload, { schoolScoped: true });
    return data;
  },

  async checkBillingStatus(orderCode: string | number) {
    const { data } = await api.get(`/schools/billing/status/${orderCode}`, { schoolScoped: true });
    return data;
  },
};
