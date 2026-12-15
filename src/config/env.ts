const normalizeUrl = (value?: string): string => (value ? value.trim().replace(/\/+$/, '') : '');
const baseApiUrl = normalizeUrl(process.env.EXPO_PUBLIC_API_URL);
const apiUrl = baseApiUrl && !baseApiUrl.endsWith('/api') ? baseApiUrl + '/api' : baseApiUrl;

export const env = {
  API_URL: apiUrl,
  SOCKET_URL: normalizeUrl(process.env.EXPO_PUBLIC_SOCKET_URL) || apiUrl.replace(/\/api$/, ''),
  GOOGLE_CLIENT_ID: (process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '').trim(),
  GOOGLE_IOS_CLIENT_ID: (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '').trim(),
  GOOGLE_ANDROID_CLIENT_ID: (process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '').trim(),
  GOOGLE_ALLOWED_DOMAIN: (process.env.EXPO_PUBLIC_GOOGLE_ALLOWED_DOMAIN || '').trim(),
};

export function isGoogleAuthConfigured(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID || env.GOOGLE_IOS_CLIENT_ID || env.GOOGLE_ANDROID_CLIENT_ID);
}
