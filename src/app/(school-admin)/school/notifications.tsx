import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../../components/ui/StateViews';
import { AdminApi } from '../../../services/api/admin.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminNotificationsScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<'all' | 'student' | 'lecturer' | 'school_admin'>('all');
  const [sending, setSending] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'notifications', currentTenant?.schoolId],
    queryFn: () => AdminApi.getNotifications(),
  });

  if (query.isLoading) return <LoadingView />;

  const history: Array<Record<string, unknown>> =
    query.data?.data?.notifications || query.data?.data || [];

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    try {
      await AdminApi.broadcastNotification({
        title: title.trim(),
        message: message.trim(),
        target,
      });
      setTitle('');
      setMessage('');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
      Alert.alert('EDUTRACK', 'Đã gửi thông báo toàn trường!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.schoolAdmin.schoolBroadcast} showBack />

      <Card>
        <ChipBar
          selectedKey={target}
          onSelect={(k) => setTarget(k as typeof target)}
          items={[
            { key: 'all', label: 'All' },
            { key: 'student', label: 'Students' },
            { key: 'lecturer', label: 'Lecturers' },
            { key: 'school_admin', label: 'Admins' },
          ]}
        />
        <InputField label="Title" value={title} onChangeText={setTitle} />
        <InputField label="Message" value={message} onChangeText={setMessage} multiline />
        <Button
          label={t.common.submit}
          icon={<Send size={16} color="#FFFFFF" />}
          loading={sending}
          onPress={handleSend}
        />
      </Card>

      {history.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {history.map((h, i) => (
            <Card key={String(h.id || i)}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                {String(h.title || '')}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>{String(h.message || '')}</Text>
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
