import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Building2, CreditCard } from 'lucide-react-native';
import { Button, Card } from '../../../components/ui/Primitives';
import { RoleProfileView } from '../../../components/ui/RoleProfileView';
import { useLanguage } from '../../../locales';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminSchoolTabScreen() {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  return (
    <RoleProfileView
      isSchoolScoped
      extraSection={
        <Card>
          <Button
            label="School Profile & Setup"
            variant="outline"
            icon={<Building2 size={16} color={colors.primary} />}
            onPress={() => router.push('/(school-admin)/school/profile' as never)}
          />
          <Button
            label={t.schoolAdmin.billingAndPlans}
            icon={<CreditCard size={16} color="#FFFFFF" />}
            onPress={() => router.push('/(school-admin)/school/billing' as never)}
          />
          <Button
            label={t.schoolAdmin.schoolBroadcast}
            variant="secondary"
            icon={<Bell size={16} color={colors.primaryDark} />}
            onPress={() => router.push('/(school-admin)/school/notifications' as never)}
          />
        </Card>
      }
    />
  );
}
