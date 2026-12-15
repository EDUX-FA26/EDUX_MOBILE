import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bell, FileText, RotateCcw } from 'lucide-react-native';
import { Button, Card } from '../../../components/ui/Primitives';
import { RoleProfileView } from '../../../components/ui/RoleProfileView';
import { useLanguage } from '../../../locales';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';

export default function SuperadminMoreScreen() {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  return (
    <RoleProfileView
      isSchoolScoped={false}
      extraSection={
        <Card>
          <Button
            label={t.superadmin.refunds}
            icon={<RotateCcw size={16} color="#FFFFFF" />}
            onPress={() => router.push('/(superadmin)/refunds' as never)}
          />
          <Button
            label={t.superadmin.platformBroadcast}
            variant="outline"
            icon={<Bell size={16} color={colors.primary} />}
            onPress={() => router.push('/(shared)/platform-broadcast' as never)}
          />
          <Button
            label={t.superadmin.auditLogs}
            variant="secondary"
            icon={<FileText size={16} color={colors.primaryDark} />}
            onPress={() => router.push('/(superadmin)/audit-logs' as never)}
          />
        </Card>
      }
    />
  );
}
