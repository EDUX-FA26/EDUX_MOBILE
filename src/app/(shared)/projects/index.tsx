import React from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { ProjectsApi } from '../../../services/api/learning.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ProjectsListScreen() {
  const queryClient = useQueryClient();
  const { currentTenant, getEffectiveRole } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const isStudent = getEffectiveRole() === 'student';

  const projectsQuery = useQuery({
    queryKey: ['projects', 'my', currentTenant?.schoolId],
    queryFn: () => ProjectsApi.getMyProjects(),
    enabled: isStudent,
  });

  const invitationsQuery = useQuery({
    queryKey: ['projects', 'invitations', currentTenant?.schoolId],
    queryFn: () => ProjectsApi.getMyInvitations(),
    enabled: isStudent,
  });

  if (projectsQuery.isLoading) return <LoadingView />;

  const projects: Array<Record<string, unknown>> =
    projectsQuery.data?.data?.projects || projectsQuery.data?.data || [];
  const invitations: Array<Record<string, unknown>> =
    invitationsQuery.data?.data || [];

  const handleAccept = async (invId: string) => {
    try {
      await ProjectsApi.acceptInvitation(invId);
      await queryClient.invalidateQueries({ queryKey: ['projects'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={projectsQuery.isRefetching} onRefresh={() => projectsQuery.refetch()}>
      <AppHeader title={t.common.projects} showBack />

      {invitations.length > 0 ? (
        <Card highlighted>
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>Invitations</Text>
          {invitations.map((inv) => (
            <View key={String(inv.id)} style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                {String(inv.project_name || inv.title || 'Project Invitation')}
              </Text>
              <Button label="Accept" variant="secondary" onPress={() => handleAccept(String(inv.id))} />
            </View>
          ))}
        </Card>
      ) : null}

      {projects.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {projects.map((p) => (
            <Pressable key={String(p.id)} onPress={() => router.push(`/(shared)/projects/${p.id}` as never)}>
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <FolderKanban size={20} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
                      {String(p.name || p.title || 'Project')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {String(p.class_code || p.description || '')}
                    </Text>
                  </View>
                  <Badge label={String(p.status || 'active')} tone="primary" />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
