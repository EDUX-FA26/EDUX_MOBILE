import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';
import { PortalShell } from '../../components/ui/PortalShell';

export default function StudentLayout() {
  return (
    <RoleGuard allowedRoles={['student']} requireSchoolContext>
      <PortalShell role="student">
        <Stack screenOptions={{ headerShown: false }} />
      </PortalShell>
    </RoleGuard>
  );
}
