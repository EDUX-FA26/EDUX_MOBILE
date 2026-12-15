import api from '../../config/api';
import type { ApiPage, Notice, SchoolSearchResult } from './contracts';

export const DashboardApi = {
  async getDashboard() {
    const { data } = await api.get('/dashboards', { schoolScoped: true });
    return data;
  },

  async getDashboardNotifications() {
    const { data } = await api.get('/dashboards/notifications', { schoolScoped: true });
    return data;
  },
};

export const NotificationApi = {
  async list(params: Record<string, unknown> = {}) {
    const { data } = await api.get<ApiPage<Notice>>('/notifications', { params, schoolScoped: true });
    return data;
  },

  async listUnread(params: Record<string, unknown> = {}) {
    const { data } = await api.get<ApiPage<Notice> & { unread_count: number }>('/notifications/unread', { params, schoolScoped: true });
    return data;
  },

  async markAsRead(id: string) {
    const { data } = await api.put(`/notifications/${id}/read`, null, { schoolScoped: true });
    return data;
  },

  async markAllAsRead() {
    const { data } = await api.put('/notifications/read-all', null, { schoolScoped: true });
    return data;
  },
};

export const SearchApi = {
  async search(params: { q: string; page: number; limit: number; type?: SchoolSearchResult['type'] }) {
    const { data } = await api.get<ApiPage<SchoolSearchResult>>('/search', { params, schoolScoped: true });
    return data;
  },
};

export const ForumApi = {
  async listSchools() {
    const { data } = await api.get('/forum/schools', { schoolScoped: true });
    return data;
  },

  async getMyStats() {
    const { data } = await api.get('/forum/stats/me', { schoolScoped: true });
    return data;
  },

  async listPosts(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/forum/posts', { params, schoolScoped: true });
    return data;
  },

  async getPost(id: string) {
    const { data } = await api.get(`/forum/posts/${id}`, { schoolScoped: true });
    return data;
  },

  async createPost(payload: Record<string, unknown>) {
    const { data } = await api.post('/forum/posts', payload, { schoolScoped: true });
    return data;
  },

  async updatePost(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/forum/posts/${id}`, payload, { schoolScoped: true });
    return data;
  },

  async deletePost(id: string) {
    const { data } = await api.delete(`/forum/posts/${id}`, { schoolScoped: true });
    return data;
  },

  async toggleLike(id: string) {
    const { data } = await api.post(`/forum/posts/${id}/like`, undefined, { schoolScoped: true });
    return data;
  },

  async addComment(postId: string, payload: { content: string; parent_id?: string | null }) {
    const { data } = await api.post(`/forum/posts/${postId}/comments`, payload, { schoolScoped: true });
    return data;
  },

  async deleteComment(commentId: string) {
    const { data } = await api.delete(`/forum/comments/${commentId}`, { schoolScoped: true });
    return data;
  },
};

export const CommunicationsApi = {
  async sendAssignmentDeadline(payload: Record<string, unknown>) {
    const { data } = await api.post('/communications/assignment-deadline', payload, { schoolScoped: true });
    return data;
  },

  async sendSubmissionConfirmation(payload: Record<string, unknown>) {
    const { data } = await api.post('/communications/submission-confirmation', payload, { schoolScoped: true });
    return data;
  },
};
