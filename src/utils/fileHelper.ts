import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { getActiveSchoolId, getInMemoryAccessToken } from '../store/tenantSession';
import { secureStorage } from '../services/storage/secureStorage';
import type { MobileFileAsset } from '../services/api/studentAcademic.service';

const CACHE_SUBDIR = 'edux-downloads';

export async function pickDocumentAsset(options?: {
  type?: string | string[];
}): Promise<MobileFileAsset | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: options?.type || '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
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
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Cần cấp quyền truy cập thư viện ảnh để chọn hình.');
  }

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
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
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const dir = getDownloadDirectory();
  const targetFile = new File(dir, safeName);

  const headers: Record<string, string> = {};
  if (params.includeAuthHeaders) {
    const token = getInMemoryAccessToken() || (await secureStorage.getAccessToken());
    const schoolId = getActiveSchoolId();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (schoolId) headers['X-School-Id'] = schoolId;
  }

  const downloaded = await File.downloadFileAsync(params.url, targetFile, {
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    idempotent: true,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(downloaded.uri, {
      dialogTitle: params.fileName,
    });
  } else {
    await WebBrowser.openBrowserAsync(params.url);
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
