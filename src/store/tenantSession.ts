let activeSchoolId: string | null = null;
let inMemoryAccessToken: string | null = null;

export function getActiveSchoolId(): string | null {
  return activeSchoolId;
}

export function setActiveSchoolId(schoolId: string | null): void {
  activeSchoolId = schoolId ? schoolId.trim() : null;
}

export function clearActiveSchoolId(): void {
  activeSchoolId = null;
}

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setInMemoryAccessToken(token: string | null): void {
  inMemoryAccessToken = token || null;
}
