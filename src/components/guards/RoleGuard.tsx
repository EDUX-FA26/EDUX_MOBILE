import React from 'react';
import { Redirect, usePathname } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { EffectiveAppRole, useSchoolStore } from '../../store/schoolStore';
import { isRoleAllowed, resolveLandingRoute } from '../../utils/navigationGuard';
import { LoadingView } from '../ui/StateViews';

interface RoleGuardProps {
  allowedRoles: EffectiveAppRole[];
  requireSchoolContext?: boolean;
  children: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  requireSchoolContext = false,
  children,
}: RoleGuardProps) {
  const { user, accessToken, bootstrapped } = useAuthStore();
  const { status: schoolStatus, currentTenant, getEffectiveRole } = useSchoolStore();
  const effectiveRole = getEffectiveRole();
  const pathname = usePathname();

  if (!bootstrapped || schoolStatus === 'loading' || (Boolean(user) && schoolStatus === 'idle')) {
    return <LoadingView />;
  }

  if (!user || !accessToken) {
    return <Redirect href={'/(auth)/login' as never} />;
  }

  if (user.is_first_login || user.must_change_password) {
    return <Redirect href={'/(auth)/first-login-change-password' as never} />;
  }

  if (requireSchoolContext && !currentTenant?.schoolId) {
    return <Redirect href={'/(auth)/select-school' as never} />;
  }

  if (!isRoleAllowed(effectiveRole, allowedRoles)) {
    const fallback =
      resolveLandingRoute({
        bootstrapped,
        user,
        accessToken,
        schoolStatus,
        effectiveRole,
      }) || '/(auth)/select-school';
    return <Redirect href={fallback as never} />;
  }

  if (effectiveRole === 'school_admin' && currentTenant?.academicAccess === false &&
      !/^\/school-admin\/(settings|billing|support|inbox|profile)$/.test(pathname) && pathname !== '/notifications') {
    return <Redirect href={(currentTenant.setupCompleted ? '/school-admin/billing' : '/school-admin/settings') as never} />;
  }
  return <>{children}</>;
}
