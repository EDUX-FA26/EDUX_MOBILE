import type { StoredUser } from '../services/storage/secureStorage';
import type { EffectiveAppRole, SchoolResolutionStatus } from '../store/schoolStore';

export function resolveHomeRouteByRole(role: EffectiveAppRole | null): string {
  switch (role) {
    case 'student':
      return '/(student)/(tabs)';
    case 'lecturer':
      return '/(lecturer)/(tabs)';
    case 'school_admin':
      return '/(school-admin)/school-admin';
    case 'manager':
      return '/(manager)/manager';
    case 'superadmin':
      return '/(superadmin)/superadmin';
    default:
      return '/(auth)/select-school';
  }
}

export function resolveLandingRoute(params: {
  bootstrapped: boolean;
  user: StoredUser | null;
  accessToken: string | null;
  schoolStatus: SchoolResolutionStatus;
  effectiveRole: EffectiveAppRole | null;
}): string | null {
  if (!params.bootstrapped) return null;

  if (!params.user || !params.accessToken) {
    return '/(auth)/login';
  }

  if (params.user.is_first_login || params.user.must_change_password) {
    return '/(auth)/first-login-change-password';
  }

  if (params.schoolStatus === 'idle' || params.schoolStatus === 'loading') {
    return null;
  }

  if (params.schoolStatus === 'selection_required' || params.schoolStatus === 'no_school' || params.schoolStatus === 'error') {
    return '/(auth)/select-school';
  }

  return resolveHomeRouteByRole(params.effectiveRole);
}

export function isRoleAllowed(
  effectiveRole: EffectiveAppRole | null,
  allowedRoles: EffectiveAppRole[]
): boolean {
  if (!effectiveRole) return false;
  return allowedRoles.includes(effectiveRole);
}
