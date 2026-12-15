import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Send } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Button, Card, ChipBar, InputField } from '../../components/ui/Primitives';
import { PlatformApi } from '../../services/api/platform.service';
import { useSchoolStore } from '../../store/schoolStore';
import { useLanguage } from '../../locales';
import { extractApiErrorMessage } from '../../config/api';

export default function PlatformBroadcastScreen() {
  const { platformRole } = useSchoolStore();
  const { t } = useLanguage();
  const isSuperadmin = platformRole === 'superadmin';

  const [target, setTarget] = useState<'all' | 'student' | 'lecturer' | 'school_admin' | 'manager'>('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const targets = [
    { key: 'all', label: 'All' },
    { key: 'school_admin', label: 'School Admins' },
    { key: 'lecturer', label: 'Lecturers' },
    { key: 'student', label: 'Students' },
    ...(isSuperadmin ? [{ key: 'manager', label: 'Managers' }] : []),
  ];

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert(t.common.errorGeneric, 'Vui lòng nhập tiêu đề và nội dung.');
      return;
    }
    setSending(true);
    try {
      await PlatformApi.broadcastNotification({
        title: title.trim(),
        message: message.trim(),
        target,
      });
      Alert.alert('EDUTRACK', 'Đã gửi thông báo nền tảng thành công!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.superadmin.platformBroadcast} showBack />
      <Card>
        <ChipBar
          selectedKey={target}
          onSelect={(k) => setTarget(k as typeof target)}
          items={targets}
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
    </ScreenContainer>
  );
}
