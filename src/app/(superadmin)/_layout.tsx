import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';

export default function SuperadminLayout() {
  return (
    <RoleGuard allowedRoles={['superadmin']}>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
