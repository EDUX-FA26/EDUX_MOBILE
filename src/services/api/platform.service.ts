import api from '../../config/api';
import type { ApiPage, Notice } from './contracts';

export const PlatformApi = {
  async verifyMe() {
    const { data } = await api.get('/platform/me');
    return data;
  },

  async getOverview() {
    const { data } = await api.get('/platform/overview');
    return data;
  },

  async getRevenue() {
    const { data } = await api.get('/platform/revenue');
    return data;
  },

  async getTransactions(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/transactions', { params });
    return data;
  },

  async getAuditLogs(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/audit-logs', { params });
    return data;
  },

  async getManagers(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/managers', { params });
    return data;
  },

  async createManager(payload: Record<string, unknown>) {
    const { data } = await api.post('/platform/managers', payload);
    return data;
  },

  async updateManager(userId: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/platform/managers/${userId}`, payload);
    return data;
  },

  async setManagerStatus(userId: string, isActive: boolean) {
    const { data } = await api.patch(`/platform/managers/${userId}/status`, { is_active: isActive });
    return data;
  },

  async deleteManager(userId: string) {
    const { data } = await api.delete(`/platform/managers/${userId}`);
    return data;
  },

  async getPlans(includeInactive = true) {
    const { data } = await api.get('/platform/plans', { params: { include_inactive: includeInactive } });
    return data;
  },

  async createPlan(payload: Record<string, unknown>) {
    const { data } = await api.post('/platform/plans', payload);
    return data;
  },

  async updatePlan(planId: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/platform/plans/${planId}`, payload);
    return data;
  },

  async deletePlan(planId: string) {
    const { data } = await api.delete(`/platform/plans/${planId}`);
    return data;
  },

  async getSchools(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/schools', { params });
    return data;
  },

  async createSchool(payload: Record<string, unknown>) {
    const { data } = await api.post('/platform/schools', payload);
    return data;
  },

  async updateCampus(schoolId: string, payload: { code: string; name: string; address: string }) {
    const { data } = await api.patch(`/platform/schools/${schoolId}`, payload);
    return data;
  },
  async assignCampusManager(schoolId: string, managerId: string, approveExisting = false) {
    const { data } = await api.put(`/platform/schools/${schoolId}/manager`, { managerId, approveExisting });
    return data;
  },
  async getAssignments(schoolId: string) {
    const { data } = await api.get(`/platform/schools/${schoolId}/assignments`);
    return data;
  },
  async resendVerification(schoolId: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/deployment-verification`);
    return data;
  },
  async resendConfirmationEmail(schoolId: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/deployment-verification/confirmation-email`);
    return data;
  },
  async updateCampusContact(schoolId: string, payload: { address: string; contactEmail: string; contactPhone?: string }) {
    const { data } = await api.patch(`/platform/schools/${schoolId}/contact`, payload);
    return data;
  },
  async proposePlan(schoolId: string, planId: string) {
    const { data } = await api.patch(`/platform/schools/${schoolId}/proposal`, { planId });
    return data;
  },
  async getSupport(schoolId: string) {
    const { data } = await api.get(`/platform/schools/${schoolId}/support`);
    return data;
  },
  async answerSupport(schoolId: string, requestId: string, payload: { status: 'in_progress' | 'resolved'; resolution: string }) {
    const { data } = await api.patch(`/platform/schools/${schoolId}/support/${requestId}`, payload);
    return data;
  },
  async getPlanTerms(planId: string) {
    const { data } = await api.get(`/platform/plans/${encodeURIComponent(planId)}/terms`);
    return data;
  },
  async publishPlanTerms(planId: string, content: string) {
    const { data } = await api.post(`/platform/plans/${encodeURIComponent(planId)}/terms`, { content });
    return data;
  },
  async inviteSchoolAdmin(schoolId: string, email: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/invitations`, { email });
    return data;
  },

  async lockSchool(schoolId: string, reason: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/lock`, { reason });
    return data;
  },

  async unlockSchool(schoolId: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/unlock`);
    return data;
  },

  async suspendSchool(schoolId: string, reason: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/suspend`, { reason });
    return data;
  },

  async restoreSchool(schoolId: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/restore`);
    return data;
  },

  async deleteSchool(schoolId: string) {
    const { data } = await api.post(`/platform/schools/${schoolId}/delete`);
    return data;
  },

  async getSubscriptions(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/subscriptions', { params });
    return data;
  },

  async remindSubscriptionRenewal(subscriptionId: string) {
    const { data } = await api.post(`/platform/subscriptions/${subscriptionId}/remind`);
    return data;
  },

  async getRefunds(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/platform/refunds', { params });
    return data;
  },

  async approveRefund(id: string) {
    const { data } = await api.post(`/platform/refunds/${id}/approve`);
    return data;
  },

  async rejectRefund(id: string, reason: string) {
    const { data } = await api.post(`/platform/refunds/${id}/reject`, { reason });
    return data;
  },

  async executeRefund(id: string, payload: Record<string, unknown> = {}) {
    const { data } = await api.post(`/platform/refunds/${id}/execute`, payload);
    return data;
  },

  async getNotifications(params: Record<string, unknown> = {}) {
    const { data } = await api.get<ApiPage<Notice> & { unread_count: number }>('/platform/notifications', { params });
    return data;
  },

  async markNotificationRead(id: string) {
    const { data } = await api.put(`/platform/notifications/${encodeURIComponent(id)}/read`);
    return data;
  },

  async markAllNotificationsRead() {
    const { data } = await api.put('/platform/notifications/read-all');
    return data;
  },

  async broadcastNotification(payload: {
    title: string;
    message: string;
    target: 'all' | 'student' | 'lecturer' | 'school_admin' | 'manager';
    schoolId?: string;
  }) {
    const { data } = await api.post('/platform/notifications/broadcast', payload);
    return data;
  },
};

export type CampusVerification = {
  status: 'pending' | 'confirmed';
  campus: { name: string; code: string; address: string | null; representativeEmail: string; projectedStudentCount: number | null };
  agreement: { version: string; vi: string[]; en: string[] };
  confirmedAt: string | null;
  expiresAt: string;
};
export const PublicRegistrationApi = {
  async previewCampusVerification(token: string): Promise<{ data: CampusVerification }> {
    const { data } = await api.post('/public/campus-verification/preview', { token });
    return data;
  },
  async confirmCampusVerification(token: string, agreementVersion: string): Promise<{ data: CampusVerification }> {
    const { data } = await api.post('/public/campus-verification/confirm', { token, agreementVersion, detailsConfirmed: true, deploymentAccepted: true });
    return data;
  },
  async getCampusInvitation(token: string): Promise<{ data: { schoolName: string; schoolCode: string; accountExists: boolean } }> {
    const { data } = await api.get('/public/campus-invitations', { params: { token } });
    return data;
  },
  async acceptNewCampusInvitation(token: string, fullName: string, password: string) {
    const { data } = await api.post('/public/campus-invitations', { token, fullName, password });
    return data;
  },
  async getPublicPlans() {
    const { data } = await api.get('/public/plans');
    return data;
  },

  async createRegistration(payload: {
    school_name: string;
    admin_email: string;
    plan_id: string;
    billing_cycle: 'monthly' | 'yearly';
    terms_accepted: boolean;
  }) {
    const { data } = await api.post('/public/registrations', payload);
    return data;
  },

  async getRegistrationStatus(id: string, trackingToken: string) {
    const { data } = await api.get(`/public/registrations/${id}`, {
      headers: { 'X-Registration-Token': trackingToken },
    });
    return data;
  },

  async resendVerificationEmail(id: string, trackingToken: string) {
    const { data } = await api.post(
      `/public/registrations/${id}/resend-email-verification`,
      {},
      { headers: { 'X-Registration-Token': trackingToken } }
    );
    return data;
  },

  async createPayosCheckout(id: string, trackingToken: string) {
    const { data } = await api.post(
      `/public/registrations/${id}/checkout`,
      {},
      { headers: { 'X-Registration-Token': trackingToken } }
    );
    return data;
  },

  async resendActivationEmail(id: string, trackingToken: string) {
    const { data } = await api.post(
      `/public/registrations/${id}/resend-activation`,
      {},
      { headers: { 'X-Registration-Token': trackingToken } }
    );
    return data;
  },

  async verifySchoolEmail(token: string) {
    const { data } = await api.post('/public/verify-school-email', { token });
    return data;
  },

  async getSchoolAdminActivation(token: string) {
    const { data } = await api.get('/public/school-admin-activation', { params: { token } });
    return data;
  },

  async completeSchoolAdminActivation(token: string, password: string) {
    const { data } = await api.post('/public/school-admin-activation', { token, password });
    return data;
  },
};
