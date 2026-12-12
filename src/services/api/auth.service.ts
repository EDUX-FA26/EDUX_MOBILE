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
  subscription?: Record<string, unknown>;
  [key: string]: unknown;
}

export const AuthService = {
  async login(identifier: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post('/auth/login', { identifier, password });
    return data;
  },

  async googleLogin(credential: string): Promise<LoginResponse> {
    const { data } = await api.post('/auth/google', { credential });
    return data;
  },

  async logout(): Promise<{ success?: boolean }> {
    const { data } = await api.post('/auth/logout', {}, { skipAuthRefresh: true });
    return data;
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    const { data } = await api.post('/auth/reset-password', { token, new_password: newPassword });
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

  async createBillingCheckout(payload: { plan_id: string; billing_cycle: 'monthly' | 'yearly' }) {
    const { data } = await api.post('/schools/billing/checkout', payload, { schoolScoped: true });
    return data;
  },

  async checkBillingStatus(orderCode: string | number) {
    const { data } = await api.get(`/schools/billing/status/${orderCode}`, { schoolScoped: true });
    return data;
  },
};
