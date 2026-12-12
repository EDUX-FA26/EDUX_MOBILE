import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';
import { PortalShell } from '../../components/ui/PortalShell';
import { useSchoolStore } from '../../store/schoolStore';
export default function SharedLayout() {
  const role = useSchoolStore(state => state.getEffectiveRole());
  return <RoleGuard allowedRoles={['student','lecturer','school_admin','manager','superadmin']}>
    {role ? <PortalShell role={role}><Stack screenOptions={{ headerShown: false }} /></PortalShell> : null}
  </RoleGuard>;
}
