import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';
import { PortalShell } from '../../components/ui/PortalShell';

export default function LecturerLayout() {
  return (
    <RoleGuard allowedRoles={['lecturer']} requireSchoolContext>
      <PortalShell role="lecturer">
        <Stack screenOptions={{ headerShown: false }} />
      </PortalShell>
    </RoleGuard>
  );
}
