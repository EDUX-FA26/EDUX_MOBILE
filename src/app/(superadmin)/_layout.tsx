import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';
import { PortalShell } from '../../components/ui/PortalShell';

export default function Layout() {
  return (
    <RoleGuard allowedRoles={['superadmin']}>
      <PortalShell role="superadmin">
        <Stack screenOptions={{ headerShown: false }} />
      </PortalShell>
    </RoleGuard>
  );
}
