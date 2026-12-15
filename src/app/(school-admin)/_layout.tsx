import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';

export default function SchoolAdminLayout() {
  return (
    <RoleGuard allowedRoles={['school_admin']} requireSchoolContext>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
