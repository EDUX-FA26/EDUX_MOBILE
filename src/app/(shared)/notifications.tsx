import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../components/ui/StateViews';
import { NotificationApi } from '../../services/api/dashboard.service';
import { PlatformApi } from '../../services/api/platform.service';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { extractApiErrorMessage } from '../../config/api';
import { SPACING } from '../../theme/tokens';

export default function NotificationsCenterScreen() {
  const queryClient = useQueryClient();
  const { currentTenant, platformRole } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const isPlatform = Boolean(platformRole);

  const query = useQuery({
    queryKey: ['notifications', isPlatform ? 'platform' : currentTenant?.schoolId],
    queryFn: () =>
      isPlatform ? PlatformApi.getNotifications({ limit: 50 }) : NotificationApi.list({ limit: 50 }),
  });

  if (query.isLoading) return <LoadingView />;

  const list: Array<Record<string, unknown>> = Array.isArray(query.data?.data)
    ? (query.data.data as unknown as Array<Record<string, unknown>>)
    : [];

  const handleMarkRead = async (id: string) => {
    if (isPlatform) {
      await PlatformApi.markNotificationRead(id);
    } else {
      await NotificationApi.markAsRead(id);
    }
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard', 'notifications'] });
  };

  const handleMarkAll = async () => {
    if (isPlatform) {
      await PlatformApi.markAllNotificationsRead();
    } else {
      await NotificationApi.markAllAsRead();
    }
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard', 'notifications'] });
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.common.notifications} showBack />

      {list.length > 0 ? (
        <Button
          label="Mark all as read"
          variant="secondary"
          icon={<CheckCheck size={16} color={colors.primaryDark} />}
          onPress={handleMarkAll}
        />
      ) : null}

      {query.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : null}

      {list.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {list.map((n) => (
            <Pressable key={String(n.id)} onPress={() => !n.is_read && handleMarkRead(String(n.id))}>
              <Card highlighted={!n.is_read}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md }}>
                  <Bell size={18} color={n.is_read ? colors.textMuted : colors.primary} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                      {String(n.title || 'Notification')}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                      {String(n.message || '')}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {n.type ? <Badge label={String(n.type)} tone="neutral" /> : null}
                      {!n.is_read ? <Badge label="Unread" tone="primary" /> : null}
                    </View>
                  </View>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
