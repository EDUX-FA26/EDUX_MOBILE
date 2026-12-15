import React from 'react';
import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';

export default function ManagerLayout() {
  return (
    <RoleGuard allowedRoles={['manager']}>
      <Stack screenOptions={{ headerShown: false }} />
    </RoleGuard>
  );
}
