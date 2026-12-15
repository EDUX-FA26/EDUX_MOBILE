import React, { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../../components/ui/Primitives';
import { ForumApi } from '../../../services/api/dashboard.service';
import { extractApiErrorMessage } from '../../../config/api';
import { useLanguage } from '../../../locales';

export default function ForumCreatePostScreen() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert(t.common.errorGeneric, 'Vui lòng nhập tiêu đề và nội dung.');
      return;
    }
    setSaving(true);
    try {
      await ForumApi.createPost({ title: title.trim(), content: content.trim() });
      await queryClient.invalidateQueries({ queryKey: ['forum'] });
      router.back();
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title="Create Forum Post" showBack />
      <Card>
        <InputField label="Title" value={title} onChangeText={setTitle} />
        <InputField label="Content" value={content} onChangeText={setContent} multiline />
        <Button label={t.common.submit} loading={saving} onPress={handleSubmit} />
      </Card>
    </ScreenContainer>
  );
}
