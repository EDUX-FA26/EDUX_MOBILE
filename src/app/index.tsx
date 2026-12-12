import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useSchoolStore } from '../store/schoolStore';
import { resolveLandingRoute } from '../utils/navigationGuard';
import { LoadingView } from '../components/ui/StateViews';

export default function IndexScreen() {
  const { user, accessToken, bootstrapped } = useAuthStore();
  const { status: schoolStatus, getEffectiveRole } = useSchoolStore();
  const effectiveRole = getEffectiveRole();

  const target = resolveLandingRoute({
    bootstrapped,
    user,
    accessToken,
    schoolStatus,
    effectiveRole,
  });

  if (!target) {
    return <LoadingView />;
  }

  return <Redirect href={target as never} />;
}
