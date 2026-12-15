import * as DocumentPicker from 'expo-document-picker';
import { isDevice } from 'expo-device';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { getActiveSchoolId, getInMemoryAccessToken, getSessionRevision, getTenantRevision } from '../store/tenantSession';
import { env } from '../config/env';
import type { MobileFileAsset } from '../services/api/studentAcademic.service';

const CACHE_SUBDIR = 'edux-downloads';

export async function pickDocumentAsset(options?: {
  type?: string | string[];
}): Promise<MobileFileAsset | null> {
  const session = getSessionRevision();
  const tenant = getTenantRevision();
  const res = await DocumentPicker.getDocumentAsync({
    type: options?.type || '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (session !== getSessionRevision() || tenant !== getTenantRevision() ||
      res.canceled || !res.assets || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  return {
    uri: asset.uri,
    name: asset.name || `file-${Date.now()}`,
    type: asset.mimeType || 'application/octet-stream',
    webFile: asset.file,
  };
}

export async function pickImageAsset(): Promise<MobileFileAsset | null> {
  const session = getSessionRevision();
  const tenant = getTenantRevision();
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (session !== getSessionRevision() || tenant !== getTenantRevision()) return null;
  if (!perm.granted) {
    throw new Error('Cần cấp quyền truy cập thư viện ảnh để chọn hình.');
  }

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });

  if (session !== getSessionRevision() || tenant !== getTenantRevision() ||
      res.canceled || !res.assets || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName || `image-${Date.now()}.jpg`,
    type: asset.mimeType || 'image/jpeg',
    webFile: asset.file,
  };
}

function getDownloadDirectory(): Directory {
  const dir = new Directory(Paths.cache, CACHE_SUBDIR);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export async function downloadAndShareFile(params: {
  url: string;
  fileName: string;
  includeAuthHeaders?: boolean;
}): Promise<string> {
  const url = new URL(params.url);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid download URL');
  const canReachLoopback = Platform.OS === 'web' || (Platform.OS === 'ios' && !isDevice);
  const isLoopback = ['localhost', '[::1]', '0.0.0.0'].includes(url.hostname) || /^127\./.test(url.hostname);
  if (!canReachLoopback && isLoopback) {
    throw Object.assign(new Error('File storage is only reachable on the server'), { code: 'FILE_STORAGE_LOCAL_ONLY' });
  }
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const dir = getDownloadDirectory();
  const targetFile = new File(dir, safeName);

  const session = getSessionRevision();
  const tenant = getTenantRevision();
  const headers: Record<string, string> = {};
  if (params.includeAuthHeaders) {
    if (!env.API_URL || new URL(params.url).origin !== new URL(env.API_URL).origin) {
      throw new Error('The download URL does not belong to EDUX Backend.');
    }
    const token = getInMemoryAccessToken();
    if (!token) throw new Error('Sign in again to download this file.');
    const schoolId = getActiveSchoolId();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (schoolId) headers['X-School-Id'] = schoolId;
  }

  const downloaded = await File.downloadFileAsync(params.url, targetFile, {
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    idempotent: true,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (session !== getSessionRevision() || tenant !== getTenantRevision()) {
    if (downloaded.exists) downloaded.delete();
    throw new Error('Workspace changed during the download.');
  }
  if (canShare) {
    await Sharing.shareAsync(downloaded.uri, {
      dialogTitle: params.fileName,
    });
  } else if (!params.includeAuthHeaders) {
    await WebBrowser.openBrowserAsync(params.url);
  } else {
    throw new Error('File sharing is unavailable on this device.');
  }
  return downloaded.uri;
}

export function clearDownloadedFileCache(): void {
  try {
    const dir = new Directory(Paths.cache, CACHE_SUBDIR);
    if (dir.exists) {
      dir.delete();
    }
  } catch {
    // Ignore cleanup errors when directory is absent
  }
}

export async function shareExcelReport(fileName: string, load: () => Promise<Uint8Array>) {
  const session = getSessionRevision();
  const tenant = getTenantRevision();
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  if (session !== getSessionRevision() || tenant !== getTenantRevision()) throw new Error('Workspace changed before the download.');
  const bytes = await load();
  if (session !== getSessionRevision() || tenant !== getTenantRevision()) throw new Error('Workspace changed during the download.');
  const file = new File(getDownloadDirectory(), fileName.replace(/[^a-zA-Z0-9._-]/g, '_'));
  file.create({ overwrite: true });
  file.write(bytes);
  await Sharing.shareAsync(file.uri, {
    dialogTitle: fileName,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function shareCsvReport(fileName: string, rows: readonly Record<string, unknown>[]) {
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device');
  if (rows.length === 0) return false;
  const columns = [...new Set(rows.flatMap(row => Object.keys(row)))];
  const escape = (value: unknown) => {
    const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    const safeText = typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safeText.replace(/"/g, '""') + '"';
  };
  const csv = '\uFEFF' + [
    columns.map(escape).join(','),
    ...rows.map(row => columns.map(column => escape(row[column])).join(',')),
  ].join('\r\n');
  const file = new File(getDownloadDirectory(), fileName);
  file.create({ overwrite: true });
  file.write(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: fileName });
  return true;
}
