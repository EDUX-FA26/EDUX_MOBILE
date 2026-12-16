const value = process.env.EXPO_PUBLIC_API_URL?.trim();
let url;
try {
  url = new URL(value);
} catch {
  // The same message below covers missing and malformed API URLs.
}

if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
  console.error(
    'EDUX: Set EXPO_PUBLIC_API_URL in the EAS environment for this build profile. ' +
    'Use the HTTP(S) address of the EDUX Backend, for example https://backend.example.com/api.',
  );
  process.exitCode = 1;
}
