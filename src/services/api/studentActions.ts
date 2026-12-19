import api from '../../config/api';
import { appendMobileFile, type MobileFileAsset } from './studentAcademic.service';

const school = { schoolScoped: true };

function upload(files: MobileFileAsset[], note: string, draft: boolean) {
  const form = new FormData();
  for (const file of files) appendMobileFile(form, 'files', file);
  form.append('note', note);
  form.append('is_draft', String(draft));
  return form;
}

export const StudentActions = {
  async getSlot(id: string) {
    return (await api.get('/slots/' + id, school)).data.data;
  },
  async getTodo(id: string) {
    return (await api.get('/todos/' + id, school)).data.data;
  },
  async getSession(id: string) {
    return (await api.get('/focus/sessions/' + id)).data.data;
  },
  async getSemester(id: string) {
    return (await api.get('/semesters/' + id, school)).data.data;
  },
  async getSubject(id: string) {
    return (await api.get('/subjects/' + id, school)).data.data;
  },
  async getMaterial(id: string) {
    return (await api.get('/materials/classes/' + id, school)).data.data;
  },
  async assignmentMaterial(assignmentId: string, id: string) {
    return (await api.get('/assignments/' + assignmentId + '/materials/' + id, school)).data.data;
  },
  async previewMaterial(assignmentId: string, id: string) {
    return (await api.get('/assignments/' + assignmentId + '/materials/' + id + '/preview', school)).data;
  },
  async submissionVersions(submissionId: string) {
    return (await api.get('/versions/submission/' + submissionId, school)).data.data;
  },
  async submitById(id: string, files: MobileFileAsset[], note: string) {
    return (await api.patch('/submissions/' + id + '/submit', upload(files, note, false), school)).data;
  },
  async saveFiles(assignmentId: string, files: MobileFileAsset[], note: string, draft: boolean) {
    return (await api.post('/submissions/' + assignmentId + '/files', upload(files, note, draft), school)).data;
  },
  async deleteFile(submissionId: string, fileId: string) {
    return (await api.delete('/submissions/' + submissionId + '/files/' + fileId, school)).data;
  },
  async reorder(projectId: string, status: 'todo' | 'in_progress' | 'in_review' | 'done', taskIds: string[]) {
    return (await api.patch('/projects/' + projectId + '/tasks/reorder', { status, taskIds }, school)).data;
  },
  // Alternative to deck completion. Do not log both for the same review.
  async recordActivity(deckId: string) {
    return (await api.post('/learning/activity', { deckId }, school)).data;
  },
};
