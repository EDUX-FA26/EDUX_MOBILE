import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { Button, Card } from '../../../components/ui/Primitives';
import { RoleProfileView } from '../../../components/ui/RoleProfileView';
import { SPACING } from '../../../theme/tokens';

export default function ManagerMoreScreen() {
  return (
    <RoleProfileView
      isSchoolScoped={false}
      extraSection={
        <Card>
          <Button
            label="Broadcast Notification"
            icon={<Bell size={16} color="#FFFFFF" />}
            onPress={() => router.push('/(shared)/platform-broadcast' as never)}
          />
        </Card>
      }
    />
  );
}
