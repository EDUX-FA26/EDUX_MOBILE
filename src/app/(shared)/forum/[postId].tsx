import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Send } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Button, Card, InputField } from '../../../components/ui/Primitives';
import { LoadingView } from '../../../components/ui/StateViews';
import { ForumApi } from '../../../services/api/dashboard.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ForumPostDetailScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['forum', 'post', currentTenant?.schoolId, postId],
    queryFn: () => ForumApi.getPost(postId),
    enabled: Boolean(postId),
  });

  if (query.isLoading) return <LoadingView />;

  const post = query.data?.data?.post || query.data?.data || {};
  const comments: Array<Record<string, unknown>> = Array.isArray(post.comments) ? post.comments : [];

  const handleLike = async () => {
    try {
      await ForumApi.toggleLike(postId);
      await queryClient.invalidateQueries({ queryKey: ['forum'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    }
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await ForumApi.addComment(postId, { content: comment.trim() });
      setComment('');
      await queryClient.invalidateQueries({ queryKey: ['forum'] });
    } catch (err) {
      Alert.alert('Error', extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={String(post.title || 'Post')} showBack />

      <Card>
        <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
          {String(post.title || '')}
        </Text>
        <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
          {String(post.content || '')}
        </Text>
        <Button
          label={`Like (${String(post.likes_count ?? 0)})`}
          variant="secondary"
          icon={<Heart size={16} color={colors.error} />}
          onPress={handleLike}
        />
      </Card>

      <Card>
        <InputField
          label="Add Comment"
          placeholder="Viết bình luận..."
          value={comment}
          onChangeText={setComment}
          multiline
        />
        <Button
          label="Post Comment"
          icon={<Send size={16} color="#FFFFFF" />}
          loading={busy}
          onPress={handleComment}
        />
      </Card>

      <View style={{ gap: SPACING.sm }}>
        {comments.map((c, idx) => (
          <Card key={String(c.id || idx)}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
              {String(c.author_name || c.full_name || 'User')}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>{String(c.content || '')}</Text>
          </Card>
        ))}
      </View>
    </ScreenContainer>
  );
}
