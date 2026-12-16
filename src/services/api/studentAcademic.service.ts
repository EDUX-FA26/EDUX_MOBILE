import api, { AI_TIMEOUT_MS } from '../../config/api';
import type { ApiPage } from './contracts';

export interface MobileFileAsset {
  uri: string;
  name: string;
  type: string;
  webFile?: File;
}

export function appendMobileFile(formData: FormData, fieldName: string, file: MobileFileAsset): void {
  if (file.webFile) {
    formData.append(fieldName, file.webFile, file.name);
    return;
  }
  formData.append(fieldName, {
    uri: file.uri,
    name: file.name,
    type: file.type || 'application/octet-stream',
  } as unknown as Blob);
}

export interface AcademicClassSummary extends Record<string, unknown> {
  id: string;
  class_code: string;
  subject_name: string | null;
  semester_name: string | null;
  lecturer_name: string | null;
  schedule_text?: string | null;
}

export const ClassApi = {
  async list(params: { page: number; limit: number; search?: string }) {
    const { data } = await api.get<ApiPage<AcademicClassSummary>>('/classes', { params, schoolScoped: true });
    return data;
  },

  async getMyClasses(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/classes', {
      params: { limit: 100, ...params },
      schoolScoped: true,
    });
    return data;
  },

  async getClassDetail(classId: string) {
    const { data } = await api.get(`/classes/${classId}`, { schoolScoped: true });
    return data;
  },

  async getClassMembers(classId: string, params: Record<string, unknown> = {}) {
    const { data } = await api.get(`/classes/${classId}/members`, { params, schoolScoped: true });
    return data;
  },

  async exportClassMembers(classId: string) {
    const { data } = await api.get<ArrayBuffer>(`/classes/${classId}/members/export`, {
      schoolScoped: true,
      responseType: 'arraybuffer',
    });
    return new Uint8Array(data);
  },

  async getClassSlots(classId: string) {
    const { data } = await api.get(`/classes/${classId}/slots`, { schoolScoped: true });
    return data;
  },

  async getClassAiAdvisor(classId: string) {
    const { data } = await api.get(`/classes/${classId}/ai-advisor`, {
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async refreshClassAiAdvisor(classId: string) {
    const { data } = await api.post(`/classes/${classId}/ai-advisor/refresh`, undefined, {
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async getClassHealthSnapshot(classId: string) {
    const { data } = await api.get(`/classes/${classId}/health/snapshot`, { schoolScoped: true });
    return data;
  },

  async sendClassHealthNotification(classId: string, payload: Record<string, unknown>) {
    const { data } = await api.post(`/classes/${classId}/health/notify`, payload, { schoolScoped: true });
    return data;
  },
};

export interface ClassMaterial {
  id: string;
  title: string;
  file_name: string;
  description?: string | null;
  created_at?: string | null;
}

export const MaterialApi = {
  async getClassMaterials(classId: string, params: { page?: number; limit?: number } = {}) {
    const { data } = await api.get<ApiPage<ClassMaterial>>(`/classes/${classId}/materials`, { params, schoolScoped: true });
    return data;
  },

  async uploadClassMaterial(
    classId: string,
    params: { file: MobileFileAsset; title?: string; description?: string }
  ) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', params.file);
    formData.append('title', (params.title?.trim() || params.file.name.trim() || 'EDUX').slice(0, 255));
    if (params.description) formData.append('description', params.description);
    const { data } = await api.post(`/classes/${classId}/materials`, formData, { schoolScoped: true });
    return data;
  },

  async getMaterialDownloadUrl(materialId: string) {
    const { data } = await api.get(`/materials/classes/${materialId}/download`, { schoolScoped: true });
    return data;
  },

  async deleteClassMaterial(materialId: string) {
    const { data } = await api.delete(`/materials/classes/${materialId}`, { schoolScoped: true });
    return data;
  },

  async getSlotMaterials(slotId: string, classId?: string) {
    const url = classId ? `/classes/${classId}/slots/${slotId}/materials` : `/slots/${slotId}/materials`;
    const { data } = await api.get<{ success: boolean; data: ClassMaterial[] }>(url, { schoolScoped: true });
    return data;
  },

  async uploadSlotMaterial(slotId: string, file: MobileFileAsset, title?: string) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    if (title) formData.append('title', title);
    const { data } = await api.post(`/lecturer/slots/${slotId}/materials`, formData, { schoolScoped: true });
    return data;
  },
};

export const AssignmentApi = {
  async list(params: Record<string, unknown> = {}) {
    const { data } = await api.get('/assignments', { params, schoolScoped: true });
    return data;
  },

  async getDetail(assignmentId: string) {
    const { data } = await api.get(`/assignments/${assignmentId}`, { schoolScoped: true });
    return data;
  },

  async create(payload: Record<string, unknown> | FormData) {
    const { data } = await api.post('/assignments', payload, { schoolScoped: true });
    return data;
  },

  async update(assignmentId: string, payload: Record<string, unknown> | FormData) {
    const { data } = await api.patch(`/assignments/${assignmentId}`, payload, { schoolScoped: true });
    return data;
  },

  async updatePublishStatus(assignmentId: string, publishStatus: 'draft' | 'published' | 'closed') {
    const { data } = await api.patch(
      `/assignments/${assignmentId}/publish-status`,
      { publish_status: publishStatus },
      { schoolScoped: true }
    );
    return data;
  },

  async remove(assignmentId: string, force = false) {
    const { data } = await api.delete(`/assignments/${assignmentId}`, {
      params: force ? { force: true } : {},
      schoolScoped: true,
    });
    return data;
  },

  async getAssignmentMaterials(assignmentId: string) {
    const { data } = await api.get<{ data: { id: string; file_name: string }[] }>(
      `/assignments/${assignmentId}/materials`, { schoolScoped: true, params: { limit: 100 } },
    );
    return data;
  },
  async uploadAssignmentMaterial(assignmentId: string, file: MobileFileAsset) {
    const form = new FormData();
    appendMobileFile(form, 'file', file);
    form.append('description', '');
    const { data } = await api.post(`/assignments/${assignmentId}/materials`, form, { schoolScoped: true });
    return data;
  },
  async deleteAssignmentMaterial(assignmentId: string, materialId: string) {
    const { data } = await api.delete(`/assignments/${assignmentId}/materials/${materialId}`, { schoolScoped: true });
    return data;
  },

  async getMaterialDownloadUrl(assignmentId: string, materialId: string) {
    const { data } = await api.get(`/assignments/${assignmentId}/materials/${materialId}/download`, {
      schoolScoped: true,
    });
    return data;
  },
};

export interface StudentSubmissionSummary {
  id: string;
  assignment_id: string;
  assignment_title: string | null;
  status: string;
  updated_at: string | null;
}

export const SubmissionApi = {
  async getMySubmissions(query: Record<string, unknown> = {}) {
    const { data } = await api.get<{
      success: boolean;
      data: StudentSubmissionSummary[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>('/submissions/my-submissions', { params: query, schoolScoped: true });
    return data;
  },

  async getMySubmissionByAssignment(assignmentId: string) {
    const { data } = await api.get(`/submissions/assignments/${assignmentId}/my-submission`, {
      schoolScoped: true,
    });
    return data;
  },

  async getAssignmentSubmissions(assignmentId: string, query: Record<string, unknown> = {}) {
    const { data } = await api.get(`/submissions/assignments/${assignmentId}`, {
      params: query,
      schoolScoped: true,
    });
    return data;
  },

  async getSubmissionById(id: string, includeHistory = true) {
    const { data } = await api.get(`/submissions/${id}`, {
      params: { include_history: includeHistory },
      schoolScoped: true,
    });
    return data;
  },

  async getSubmissionFile(submissionId: string, fileId: string) {
    const { data } = await api.get(`/submissions/${submissionId}/files/${fileId}`, {
      schoolScoped: true,
    });
    return data;
  },

  async getSubmissionFileContent(submissionId: string, fileId?: string) {
    const { data } = await api.get(`/submissions/${submissionId}/file-content`, {
      params: fileId ? { fileId } : {},
      schoolScoped: true,
    });
    return data;
  },

  async saveDraftFile(assignmentId: string, file: MobileFileAsset) {
    const formData = new FormData();
    appendMobileFile(formData, 'file', file);
    const { data } = await api.post(`/submissions/${assignmentId}/draft-file`, formData, {
      schoolScoped: true,
    });
    return data;
  },

  async removeDraftFile(assignmentId: string) {
    const { data } = await api.delete(`/submissions/${assignmentId}/draft-file`, {
      schoolScoped: true,
    });
    return data;
  },

  async saveDraftDeclarations(assignmentId: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/submissions/${assignmentId}/draft-declarations`, payload, {
      schoolScoped: true,
    });
    return data;
  },

  async supplementDeclarations(assignmentId: string, payload: Record<string, unknown>) {
    const { data } = await api.patch(`/submissions/${assignmentId}/supplement-declarations`, payload, {
      schoolScoped: true,
    });
    return data;
  },

  async runSanityCheck(assignmentId: string, payload: Record<string, unknown> = {}) {
    const { data } = await api.post(`/submissions/${assignmentId}/sanity-check`, payload, {
      schoolScoped: true,
      timeout: AI_TIMEOUT_MS,
    });
    return data;
  },

  async saveDraft(
    assignmentId: string,
    params: { file?: MobileFileAsset | null; note: string; no_ai_used?: boolean; no_ai_note?: string | null }
  ) {
    const formData = new FormData();
    if (params.file) appendMobileFile(formData, 'files', params.file);
    formData.append('note', params.note);
    formData.append('is_draft', 'true');
    if (params.no_ai_used !== undefined) formData.append('no_ai_used', String(params.no_ai_used));
    if (params.no_ai_note) formData.append('no_ai_note', params.no_ai_note);
    const { data } = await api.post(`/submissions/${assignmentId}/draft`, formData, { schoolScoped: true });
    return data;
  },

  async submitFinal(
    assignmentId: string,
    params: { file?: MobileFileAsset | null; note: string; no_ai_used?: boolean; no_ai_note?: string | null }
  ) {
    const formData = new FormData();
    if (params.file) appendMobileFile(formData, 'files', params.file);
    formData.append('note', params.note);
    if (params.no_ai_used !== undefined) formData.append('no_ai_used', String(params.no_ai_used));
    if (params.no_ai_note) formData.append('no_ai_note', params.no_ai_note);
    const { data } = await api.post(`/submissions/${assignmentId}/submit-final`, formData, {
      schoolScoped: true,
    });
    return data;
  },
};

export const AiChatApi = {
  async ask(message: string) {
    const { data } = await api.post(
      '/ai-chat',
      { message },
      { schoolScoped: true, timeout: AI_TIMEOUT_MS }
    );
    return data?.data || data;
  },
};
