let activeSchoolId: string | null = null;
let inMemoryAccessToken: string | null = null;
let sessionRevision = 0;
let tenantRevision = 0;

export const getSessionRevision = () => sessionRevision;
export const getTenantRevision = () => tenantRevision;
export function invalidateSession() {
  sessionRevision += 1;
  setInMemoryAccessToken(null);
  clearActiveSchoolId();
  return sessionRevision;
}

export function getActiveSchoolId(): string | null {
  return activeSchoolId;
}

export function setActiveSchoolId(schoolId: string | null): void {
  const next = schoolId?.trim() || null;
  if (next !== activeSchoolId) tenantRevision += 1;
  activeSchoolId = next;
}

export function clearActiveSchoolId(): void {
  setActiveSchoolId(null);
}

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setInMemoryAccessToken(token: string | null): void {
  inMemoryAccessToken = token || null;
}
