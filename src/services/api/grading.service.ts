import api, { AI_TIMEOUT_MS } from '../../config/api';

export interface GradeSubmitPayload {
  submissionId: string;
  submission_id?: string;
  score: number;
  maxScore: number;
  max_score?: number;
  feedback: string;
  rubrics: Record<string, number>;
  isDraft: boolean;
  aiCompliance?: string;
  reviewTopics?: unknown[];
}

export interface GradebookStudent {
  studentId: string;
  studentCode: string | null;
  studentName: string;
  email: string;
  averageScore: number | null;
  assignments: { assignmentId: string; assignmentTitle: string; score: number | null; maxScore: number }[];
}

export const GradingApi = {
  async runAiRubricAudit(submissionId: string, payload: Record<string, unknown> = {}) {
    const { data } = await api.post(`/submissions/${submissionId}/ai-rubric`, payload, {
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async getAiRubricAudit(submissionId: string) {
    const { data } = await api.get(`/submissions/${submissionId}/ai-rubric`, {
      schoolScoped: true,
    });
    return data;
  },

  async reviewSubmission(
    submissionId: string,
    payload: {
      status: 'reviewed' | 'graded' | 'flagged' | 'submitted' | 'resubmission_requested' | 'resubmit_requested';
      resubmit_reason?: string;
      note?: string;
      feedback?: string;
      reason?: string;
    }
  ) {
    const { data } = await api.patch(`/submissions/${submissionId}/review`, payload, {
      schoolScoped: true,
    });
    return data;
  },

  async createGrade(payload: GradeSubmitPayload) {
    const { data } = await api.post('/grades', payload, { schoolScoped: true });
    return data;
  },

  async updateGrade(gradeId: string, payload: Partial<GradeSubmitPayload>) {
    const { data } = await api.patch(`/grades/${gradeId}`, payload, { schoolScoped: true });
    return data;
  },

  async getGrade(gradeId: string) {
    const { data } = await api.get(`/grades/${gradeId}`, { schoolScoped: true });
    return data;
  },

  async getGradebook(classId: string) {
    const { data } = await api.get<{ success: boolean; data: { classId: string; classCode: string; students: GradebookStudent[] } }>(`/gradebooks/${classId}`, { schoolScoped: true });
    return data;
  },

  async exportGradebook(classId: string) {
    const { data } = await api.get<ArrayBuffer>(`/gradebooks/${classId}/export`, {
      schoolScoped: true, responseType: 'arraybuffer', params: { format: 'xlsx' },
    });
    return new Uint8Array(data);
  },

  async getSubmissionReviewTopics(submissionId: string) {
    const { data } = await api.get(`/grades/submissions/${submissionId}/review-topics`, {
      schoolScoped: true,
    });
    return data;
  },

  async updateSubmissionReviewTopics(submissionId: string, topics: unknown[]) {
    const { data } = await api.patch(
      `/grades/submissions/${submissionId}/review-topics`,
      { topics },
      { schoolScoped: true }
    );
    return data;
  },
};
