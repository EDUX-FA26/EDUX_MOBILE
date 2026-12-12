import { Stack } from 'expo-router';
import { RoleGuard } from '../../components/guards/RoleGuard';
import { PortalShell } from '../../components/ui/PortalShell';

export default function Layout() {
  return (
    <RoleGuard allowedRoles={['manager']}>
      <PortalShell role="manager">
        <Stack screenOptions={{ headerShown: false }} />
      </PortalShell>
    </RoleGuard>
  );
}
