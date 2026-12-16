import api, { AI_TIMEOUT_MS } from '../../config/api';
import { appendMobileFile, MobileFileAsset } from './studentAcademic.service';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export const FlashcardApi = {
  async getDecks(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/flashcards/decks', { params, schoolScoped: true });
    return data;
  },

  async getDeckById(deckId: string) {
    const { data } = await api.get(`/flashcards/decks/${deckId}`, { schoolScoped: true });
    return data;
  },

  async createDeck(payload: {
    title: string;
    description?: string;
    subject_id: string;
    class_id?: string | null;
    is_public?: boolean;
  }) {
    const { data } = await api.post('/flashcards/decks', payload, { schoolScoped: true });
    return data;
  },

  async updateDeck(deckId: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/flashcards/decks/${deckId}`, payload, { schoolScoped: true });
    return data;
  },

  async publishDeck(deckId: string) {
    const { data } = await api.put(`/flashcards/decks/${deckId}/publish`, {}, { schoolScoped: true });
    return data;
  },

  async deleteDeck(deckId: string) {
    const { data } = await api.delete(`/flashcards/decks/${deckId}`, { schoolScoped: true });
    return data;
  },

  async getClassAccess(deckId: string) {
    const { data } = await api.get(`/flashcards/decks/${deckId}/class-access`, { schoolScoped: true });
    return data;
  },

  async setClassAccess(deckId: string, classIds: string[]) {
    const { data } = await api.put(
      `/flashcards/decks/${deckId}/class-access`,
      { class_ids: classIds },
      { schoolScoped: true }
    );
    return data;
  },

  async getCards(deckId: string) {
    const { data } = await api.get(`/flashcards/decks/${deckId}/cards`, { schoolScoped: true });
    return data;
  },

  async createCard(deckId: string, payload: Record<string, unknown>) {
    const { data } = await api.post(`/flashcards/decks/${deckId}/cards`, payload, { schoolScoped: true });
    return data;
  },

  async updateCard(deckId: string, cardId: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/flashcards/decks/${deckId}/cards/${cardId}`, payload, {
      schoolScoped: true,
    });
    return data;
  },

  async deleteCard(deckId: string, cardId: string) {
    const { data } = await api.delete(`/flashcards/decks/${deckId}/cards/${cardId}`, {
      schoolScoped: true,
    });
    return data;
  },

  async getStudyQueue(deckId: string) {
    const { data } = await api.get(`/flashcards/decks/${deckId}/study`, { schoolScoped: true });
    return data;
  },

  async submitReview(cardId: string, result: ReviewRating) {
    const { data } = await api.post(`/flashcards/cards/${cardId}/reviews`, { result }, { schoolScoped: true });
    return data;
  },

  async getReviewStats(deckId: string) {
    const { data } = await api.get(`/flashcards/decks/${deckId}/reviews/stats`, { schoolScoped: true });
    return data;
  },

  async completeDeck(deckId: string) {
    const { data } = await api.post(`/flashcards/decks/${deckId}/complete`, {}, { schoolScoped: true });
    return data;
  },

  async previewImportCards(deckId: string, file: MobileFileAsset) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    const { data } = await api.post(`/flashcards/decks/${deckId}/import/preview`, formData, {
      schoolScoped: true,
    });
    return data;
  },

  async downloadImportTemplate(deckId: string) {
    const { data } = await api.get<ArrayBuffer>(`/flashcards/decks/${deckId}/import/template`, {
      schoolScoped: true,
      responseType: 'arraybuffer',
    });
    return new Uint8Array(data);
  },

  async confirmImportCards(deckId: string, payload: Record<string, unknown>) {
    const { data } = await api.post(`/flashcards/decks/${deckId}/import/confirm`, payload, {
      schoolScoped: true,
    });
    return data;
  },

  async createTest(deckId: string) {
    const { data } = await api.post(`/flashcards/decks/${deckId}/tests`, {}, { schoolScoped: true });
    return data;
  },

  async getTest(testId: string) {
    const { data } = await api.get(`/flashcards/tests/${testId}`, { schoolScoped: true });
    return data;
  },

  async submitTest(testId: string, answers: Array<{ flashcard_id: string; answer: string }>) {
    const { data } = await api.post(`/flashcards/tests/${testId}/submit`, { answers }, { schoolScoped: true });
    return data;
  },

  async getTestResult(testId: string) {
    const { data } = await api.get(`/flashcards/tests/${testId}/result`, { schoolScoped: true });
    return data;
  },
};

export const LearningApi = {
  async getProfile(subjectId?: string) {
    const { data } = await api.get('/learning/profile', {
      params: subjectId ? { subjectId } : {},
      schoolScoped: true,
    });
    return data;
  },

  async getTopicPerformance(subjectId?: string) {
    const { data } = await api.get('/learning/topics/performance', {
      params: subjectId ? { subjectId } : {},
      schoolScoped: true,
    });
    return data;
  },

  async getReviewTopics(subjectId?: string) {
    const { data } = await api.get('/learning/review-topics', {
      params: subjectId ? { subjectId } : {},
      schoolScoped: true,
    });
    return data;
  },

  async getActiveStudyPlan(subjectId?: string) {
    const { data } = await api.get('/learning/study-plan', {
      params: subjectId ? { subjectId } : {},
      schoolScoped: true,
    });
    return data;
  },

  async getStudyPlanPreview(subjectId: string) {
    const { data } = await api.get('/learning/study-plan/preview', {
      params: { subjectId },
      schoolScoped: true,
    });
    return data;
  },

  async getStudyPlanMistakes(subjectId: string) {
    const { data } = await api.get('/learning/study-plan/mistakes', {
      params: { subjectId },
      schoolScoped: true,
    });
    return data;
  },

  async generateStudyPlan(subjectId: string, force = false) {
    const { data } = await api.post(
      '/learning/study-plan/generate',
      {},
      {
        params: { subjectId, ...(force ? { force: 'true' } : {}) },
        schoolScoped: true,
        timeout: AI_TIMEOUT_MS,
      }
    );
    return data;
  },

  async getStudyPlanDay(planDayId: string) {
    const { data } = await api.get(`/learning/study-plan/days/${planDayId}`, { schoolScoped: true });
    return data;
  },

  async generateStudyPlanDay(planDayId: string) {
    const { data } = await api.post(
      `/learning/study-plan/days/${planDayId}/generate`,
      {},
      { schoolScoped: true, timeout: AI_TIMEOUT_MS }
    );
    return data;
  },

  async submitStudyPlanDay(
    planDayId: string,
    answers: Array<{ questionId: string; selectedAnswer: 'A' | 'B' | 'C' | 'D' | 'NONE' | '' }>
  ) {
    const { data } = await api.post(
      `/learning/study-plan/days/${planDayId}/submit`,
      { answers },
      { schoolScoped: true }
    );
    return data;
  },

  async getStudyPlanDayResult(planDayId: string) {
    const { data } = await api.get(`/learning/study-plan/days/${planDayId}/result`, {
      schoolScoped: true,
    });
    return data;
  },

  async getStudyPlanAiInsights(planId: string) {
    const { data } = await api.get('/learning/study-plan/ai-insights', {
      params: { planId },
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async getStudyPlanDayAiFeedback(planDayId: string) {
    const { data } = await api.get(`/learning/study-plan/days/${planDayId}/ai-feedback`, {
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async getAllStreaks() {
    const { data } = await api.get('/learning/streak', { schoolScoped: true });
    return data;
  },

  async getSubjectStreak(subjectId: string) {
    const { data } = await api.get(`/learning/streak/${subjectId}`, { schoolScoped: true });
    return data;
  },

  async recoverStreak(subjectId: string) {
    const { data } = await api.post(`/learning/streak/${subjectId}/recover`, {}, { schoolScoped: true });
    return data;
  },

  async getActivityHistory(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/learning/activity', { params, schoolScoped: true });
    return data;
  },

  async getHeatmap(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/learning/heatmap', { params, schoolScoped: true });
    return data;
  },
};

export type FocusTimeframe = 'today' | 'last_7_days' | 'last_30_days' | 'this_semester' | 'all_time';

export type FocusActivity = {
  id: string;
  status: 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
  timerMode: 'pomodoro' | 'stopwatch';
  phase: 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';
  phaseElapsedMs: number;
  phaseRemainingMs: number;
  focusSeconds: number;
  startedAt: string;
  endedAt: string | null;
  note: string;
};
type FocusOverview = {
  metrics: { totalFocusSeconds: number; completedSessions: number; currentStreak: number; longestStreak: number };
  comparison: { diffPercent: number };
};
type FocusPayload<T> = { success: boolean; data: T };

export const FocusApi = {
  // Note: /focus endpoints are NOT schoolScoped in Backend yet.
  async startSession(payload: Record<string, unknown> = {}) {
    const { data } = await api.post('/focus/sessions', payload);
    return data;
  },
  async getCurrentSession() {
    const { data } = await api.get<FocusPayload<FocusActivity | null>>('/focus/sessions/current');
    return data;
  },
  async listSessions(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/focus/sessions', { params });
    return data;
  },
  async getHistory(params: Record<string, unknown> = {}) {
    const { data } = await api.get<FocusPayload<{ items: FocusActivity[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>>('/focus/sessions/history', { params });
    return data;
  },
  async pauseSession(id: string) {
    const { data } = await api.post(`/focus/sessions/${id}/pause`, {});
    return data;
  },
  async resumeSession(id: string) {
    const { data } = await api.post(`/focus/sessions/${id}/resume`, {});
    return data;
  },
  async adjustSession(id: string, deltaMinutes: number) {
    const { data } = await api.post(`/focus/sessions/${id}/adjust`, { deltaMinutes });
    return data;
  },
  async finishSession(id: string, note?: string) {
    const { data } = await api.post(`/focus/sessions/${id}/finish`, note ? { note } : {});
    return data;
  },
  async cancelSession(id: string) {
    const { data } = await api.patch(`/focus/sessions/${id}`, { status: 'CANCELLED' });
    return data;
  },
  async getOverview(timeframe: FocusTimeframe = 'last_7_days') {
    const { data } = await api.get<FocusPayload<FocusOverview>>('/focus/stats/overview', { params: { timeframe } });
    return data;
  },
  async getDailyStats(timeframe: FocusTimeframe) {
    const { data } = await api.get<FocusPayload<{ date: string; focusSeconds: number; sessions: number }[]>>('/focus/stats/daily', { params: { timeframe } });
    return data;
  },
  async getDistribution(timeframe: FocusTimeframe) {
    const { data } = await api.get<FocusPayload<{ timeSlots: { slot: string; label: string; focusSeconds: number; percentage: number }[] }>>('/focus/stats/distribution', { params: { timeframe } });
    return data;
  },
  async getTodoStats(timeframe: FocusTimeframe, limit = 5) {
    const { data } = await api.get<FocusPayload<{ topTasks: { id: string; title: string; focusSeconds: number; status: string }[] }>>('/focus/stats/todos', { params: { timeframe, limit } });
    return data;
  },
  async getInsights(timeframe: FocusTimeframe) {
    const { data } = await api.get<FocusPayload<{ headline: string; highlights: string[]; recommendation: string; isAiGenerated: boolean }>>('/focus/stats/insights', { params: { timeframe }, timeout: AI_TIMEOUT_MS });
    return data;
  },
  async getPreferences() {
    const { data } = await api.get<FocusPayload<{ preferences: { focusMinutes: number } }>>('/focus/preferences');
    return data;
  },
  async savePreferences(payload: Record<string, unknown>) {
    const { data } = await api.put('/focus/preferences', payload);
    return data;
  },
};

export const TodoApi = {
  async list(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/todos', { params, schoolScoped: true });
    return data;
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post('/todos', payload, { schoolScoped: true });
    return data;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/todos/${id}`, payload, { schoolScoped: true });
    return data;
  },
  async changeStatus(id: string, status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') {
    const { data } = await api.patch(`/todos/${id}/status`, { status }, { schoolScoped: true });
    return data;
  },
  async remove(id: string) {
    const { data } = await api.delete(`/todos/${id}`, { schoolScoped: true });
    return data;
  },
  async getStats() {
    const { data } = await api.get('/todos/stats', { schoolScoped: true });
    return data;
  },
  async getStudyPlanSuggestions(subjectId?: string) {
    const { data } = await api.get('/todos/study-plan-suggestions', {
      params: subjectId ? { subjectId } : {},
      schoolScoped: true,
    });
    return data;
  },
  async createFromStudyPlan(planDayId: string) {
    const { data } = await api.post('/todos/from-study-plan', { planDayId }, { schoolScoped: true });
    return data;
  },
};

export type ProjectTaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type ProjectTaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface ProjectMember {
  id: string;
  user_id: string;
  full_name?: string;
  role: string;
  status: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  description: string | null;
  priority: ProjectTaskPriority;
  status: ProjectTaskStatus;
  due_date: string | null;
  assignee_id: string | null;
  assignee_name?: string;
}

interface ProjectDetails {
  id: string;
  name: string;
  description: string | null;
  status: string;
  owner_id: string;
  class_id: string;
  class_code?: string;
  members: ProjectMember[];
}

interface ProjectInvite {
  invitation_id: string;
  user_id: string;
  full_name?: string;
  email?: string;
  status: string;
}

export const ProjectsApi = {
  async getMyProjects() {
    const { data } = await api.get('/projects/my', { schoolScoped: true });
    return data;
  },
  async getClassProjects(classId: string) {
    const { data } = await api.get(`/projects/class/${classId}`, { schoolScoped: true });
    return data;
  },
  async getProject(projectId: string) {
    const { data } = await api.get<{ data: ProjectDetails }>(`/projects/${projectId}`, { schoolScoped: true });
    return data;
  },
  async createProject(payload: Record<string, unknown>) {
    const { data } = await api.post('/projects', payload, { schoolScoped: true });
    return data;
  },
  async getMyInvitations() {
    const { data } = await api.get('/projects/invitations/my', { schoolScoped: true });
    return data;
  },
  async acceptInvitation(invitationId: string) {
    const { data } = await api.post(`/projects/invitations/${invitationId}/accept`, {}, { schoolScoped: true });
    return data;
  },
  async rejectInvitation(invitationId: string) {
    const { data } = await api.post(`/projects/invitations/${invitationId}/reject`, {}, { schoolScoped: true });
    return data;
  },
  async inviteMember(projectId: string, studentId: string) {
    const { data } = await api.post(`/projects/${projectId}/invitations`, { studentId }, { schoolScoped: true });
    return data;
  },
  async getTasks(projectId: string) {
    const { data } = await api.get<{ data: ProjectTask[] }>(`/projects/${projectId}/tasks`, { schoolScoped: true });
    return data;
  },
  async getProjectInvitations(projectId: string) {
    const { data } = await api.get<{ data: ProjectInvite[] }>(`/projects/${projectId}/invitations`, { schoolScoped: true });
    return data;
  },
  async createTask(projectId: string, payload: Record<string, unknown>) {
    const { data } = await api.post(`/projects/${projectId}/tasks`, payload, { schoolScoped: true });
    return data;
  },
  async updateTask(projectId: string, taskId: string, payload: { title: string; description: string; priority: ProjectTaskPriority; dueDate: string | null }) {
    const { data } = await api.patch(`/projects/${projectId}/tasks/${taskId}`, payload, { schoolScoped: true });
    return data;
  },
  async assignTask(projectId: string, taskId: string, assigneeId: string | null) {
    const { data } = await api.patch(`/projects/${projectId}/tasks/${taskId}/assignee`, { assigneeId }, { schoolScoped: true });
    return data;
  },
  async updateTaskStatus(projectId: string, taskId: string, status: string) {
    const { data } = await api.patch(`/projects/${projectId}/tasks/${taskId}/status`, { status: status.toLowerCase() }, { schoolScoped: true });
    return data;
  },
  async moveTask(projectId: string, taskId: string, status: string, targetIndex: number) {
    const { data } = await api.patch(
      `/projects/${projectId}/tasks/${taskId}/move`,
      { status: status.toLowerCase(), targetIndex },
      { schoolScoped: true }
    );
    return data;
  },
  async deleteTask(projectId: string, taskId: string) {
    const { data } = await api.delete(`/projects/${projectId}/tasks/${taskId}`, { schoolScoped: true });
    return data;
  },
};
