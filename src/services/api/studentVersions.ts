import api from '../../config/api';
import { appendMobileFile, type MobileFileAsset } from './studentAcademic.service';

export type Version = {
  id: string; status: string; version_number: string; version_no: number;
  is_active: boolean; release_note?: string;
};
export type ChangedFile = { file_path: string; previous_path?: string; status: string };

export const StudentVersions = {
  async list(assignmentId: string): Promise<Version[]> {
    const { data } = await api.get('/versions/assignment/' + assignmentId + '/my', { schoolScoped: true });
    return data.data.versions;
  },
  async upload(assignmentId: string, asset: MobileFileAsset, note: string) {
    const form = new FormData();
    form.append('assignmentId', assignmentId);
    form.append('releaseNote', note.trim());
    appendMobileFile(form, 'file', asset);
    await api.post('/versions/upload', form, { schoolScoped: true, timeout: 120000 });
  },
  async activate(id: string) {
    await api.patch('/versions/' + id + '/activate', {}, { schoolScoped: true });
  },
  async compare(baseId: string, targetId: string): Promise<ChangedFile[]> {
    const { data } = await api.get('/versions/diff', { schoolScoped: true, params: { baseId, targetId } });
    return data.data.file_diff_details;
  },
  async file(baseId: string, targetId: string, file: ChangedFile): Promise<{value: string; added: boolean; removed: boolean}[]> {
    const params = { baseId, targetId, filePath: file.file_path, previousPath: file.previous_path };
    const { data } = await api.get('/versions/diff/file', { schoolScoped: true, params });
    return data.data.hunks;
  },
};
