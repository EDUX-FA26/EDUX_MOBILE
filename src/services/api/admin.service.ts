import api from '../../config/api';
import { appendMobileFile, MobileFileAsset } from './studentAcademic.service';

export const AdminApi = {
  async getUsers(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/admin/users', { params, schoolScoped: true });
    return data;
  },

  async createUser(payload: Record<string, unknown>) {
    const { data } = await api.post('/admin/users', payload, { schoolScoped: true });
    return data;
  },

  async updateUser(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/admin/users/${id}`, payload, { schoolScoped: true });
    return data;
  },

  async suspendUser(id: string) {
    const { data } = await api.patch(`/admin/users/${id}/suspend`, {}, { schoolScoped: true });
    return data;
  },

  async activateUser(id: string) {
    const { data } = await api.patch(`/admin/users/${id}/activate`, {}, { schoolScoped: true });
    return data;
  },

  async importUsersList(file: MobileFileAsset) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    const { data } = await api.post('/admin/users/import-list', formData, { schoolScoped: true });
    return data;
  },

  async getDepartments() {
    const { data } = await api.get('/admin/departments', { schoolScoped: true });
    return data;
  },

  async createDepartment(payload: { code: string; name: string; is_active?: boolean }) {
    const { data } = await api.post('/admin/departments', payload, { schoolScoped: true });
    return data;
  },

  async updateDepartment(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/admin/departments/${id}`, payload, { schoolScoped: true });
    return data;
  },

  async deleteDepartment(id: string) {
    const { data } = await api.delete(`/admin/departments/${id}`, { schoolScoped: true });
    return data;
  },

  async getLecturers() {
    const { data } = await api.get('/admin/lecturers', { schoolScoped: true });
    return data;
  },

  async getClasses() {
    const { data } = await api.get('/admin/classes', { schoolScoped: true });
    return data;
  },

  async createClass(payload: Record<string, unknown>) {
    const { data } = await api.post('/admin/classes', payload, { schoolScoped: true });
    return data;
  },

  async updateClass(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/admin/classes/${id}`, payload, { schoolScoped: true });
    return data;
  },

  async deleteClass(id: string) {
    const { data } = await api.delete(`/admin/classes/${id}`, { schoolScoped: true });
    return data;
  },

  async getClassStudents(id: string) {
    const { data } = await api.get(`/admin/classes/${id}/students`, { schoolScoped: true });
    return data;
  },

  async addClassStudent(classId: string, payload: { student_id?: string; identifier?: string }) {
    const { data } = await api.post(`/admin/classes/${classId}/students`, payload, { schoolScoped: true });
    return data;
  },

  async removeClassStudent(classId: string, studentId: string) {
    const { data } = await api.delete(`/admin/classes/${classId}/students/${studentId}`, {
      schoolScoped: true,
    });
    return data;
  },

  async getClassSlots(id: string) {
    const { data } = await api.get(`/admin/classes/${id}/slots`, { schoolScoped: true });
    return data;
  },

  async updateClassSlots(id: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/admin/classes/${id}/slots`, payload, { schoolScoped: true });
    return data;
  },

  async importClassesExcel(file: MobileFileAsset) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    const { data } = await api.post('/admin/classes/import', formData, { schoolScoped: true });
    return data;
  },

  async importAutoAssignClasses(file: MobileFileAsset) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    const { data } = await api.post('/admin/classes/auto-assign', formData, { schoolScoped: true });
    return data;
  },

  async getNotifications() {
    const { data } = await api.get('/admin/notifications', { schoolScoped: true });
    return data;
  },

  async broadcastNotification(payload: {
    title: string;
    message: string;
    target: 'all' | 'student' | 'lecturer' | 'school_admin';
  }) {
    const { data } = await api.post('/admin/notifications/broadcast', payload, { schoolScoped: true });
    return data;
  },
};

export const SemesterApi = {
  async list(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/semesters', { params, schoolScoped: true });
    return data;
  },
  async getCurrentCalendar() {
    const { data } = await api.get('/semesters/current', { schoolScoped: true });
    return data;
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post('/semesters', payload, { schoolScoped: true });
    return data;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/semesters/${id}`, payload, { schoolScoped: true });
    return data;
  },
  async activate(id: string) {
    const { data } = await api.post(`/semesters/${id}/activate`, undefined, { schoolScoped: true });
    return data;
  },
  async close(id: string) {
    const { data } = await api.post(`/semesters/${id}/close`, undefined, { schoolScoped: true });
    return data;
  },
  async reopen(id: string) {
    const { data } = await api.post(`/semesters/${id}/reopen`, undefined, { schoolScoped: true });
    return data;
  },
  async lock(id: string) {
    const { data } = await api.post(`/semesters/${id}/lock`, undefined, { schoolScoped: true });
    return data;
  },
};

export const SubjectApi = {
  async list(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/subjects', { params, schoolScoped: true });
    return data;
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post('/subjects', payload, { schoolScoped: true });
    return data;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/subjects/${id}`, payload, { schoolScoped: true });
    return data;
  },
  async remove(id: string) {
    const { data } = await api.delete(`/subjects/${id}`, { schoolScoped: true });
    return data;
  },
  async restore(id: string) {
    const { data } = await api.post(`/subjects/${id}/restore`, undefined, { schoolScoped: true });
    return data;
  },
};

export const TopicApi = {
  async list(subjectId: string, params: Record<string, unknown> = {}) {
    const { data } = await api.get('/topics', {
      params: { subjectId, ...params },
      schoolScoped: true,
    });
    return data;
  },
  async getDetail(topicId: string) {
    const { data } = await api.get(`/topics/${topicId}`, { schoolScoped: true });
    return data;
  },
  async create(payload: { subjectId: string; name: string; code?: string; description?: string }) {
    const { data } = await api.post('/topics', payload, { schoolScoped: true });
    return data;
  },
  async update(topicId: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/topics/${topicId}`, payload, { schoolScoped: true });
    return data;
  },
  async createProposal(payload: { subjectId: string; name: string; description?: string; reason?: string }) {
    const { data } = await api.post('/topics/proposals', payload, { schoolScoped: true });
    return data;
  },
  async reviewProposal(topicId: string, payload: { status: 'approved' | 'rejected'; name?: string; code?: string | null; description?: string; reviewNote?: string }) {
    const { data } = await api.put(`/topics/${topicId}/review`, payload, { schoolScoped: true });
    return data;
  },
  async toggleStatus(topicId: string, isActive: boolean) {
    const { data } = await api.patch(`/topics/${topicId}/status`, { isActive }, { schoolScoped: true });
    return data;
  },
  async confirmLegacy(topicId: string, payload: Record<string, unknown> = {}) {
    const { data } = await api.post(`/topics/${topicId}/confirm-legacy`, payload, { schoolScoped: true });
    return data;
  },
};

export const ReportsApi = {
  async exportLearningActivity() {
    const { data } = await api.get('/reports/learning-activity/export', { schoolScoped: true });
    return data;
  },
  async exportAiTransparency() {
    const { data } = await api.get('/reports/ai-transparency/export', { schoolScoped: true });
    return data;
  },
  async getSystemReports(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/reports/system', { params, schoolScoped: true });
    return data;
  },
  async getAiUsageStats(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/reports/ai-usage', { params, schoolScoped: true });
    return data;
  },
  async getAuditLogs(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/reports/audit-logs', { params, schoolScoped: true });
    return data;
  },
};
