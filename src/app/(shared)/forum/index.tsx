import { forumPosts } from '../../../utils/identifiedRows';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Heart, MessageCircle, Plus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../../components/ui/StateViews';
import { ForumApi } from '../../../services/api/dashboard.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function ForumFeedScreen() {
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['forum', 'posts', currentTenant?.schoolId, search],
    queryFn: () => ForumApi.listPosts(search.trim() ? { q: search.trim() } : {}),
  });

  if (query.isLoading) return <LoadingView />;

  const posts = forumPosts(query.data?.data);

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={t.common.forum} portalLabel={currentTenant?.schoolName} showBack />

      <View style={{ flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <InputField placeholder={t.common.search} value={search} onChangeText={setSearch} />
        </View>
        <Button
          label={t.common.create}
          icon={<Plus size={16} color="#FFFFFF" />}
          onPress={() => router.push('/(shared)/forum/create' as never)}
        />
      </View>

      {query.isError ? (
        <ErrorView message={extractApiErrorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : null}

      {query.isError && !posts.length ? null : posts.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {posts.map((p) => (
            <Pressable key={String(p.id)} onPress={() => router.push(`/(shared)/forum/${p.id}` as never)}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text, flex: 1 }}>
                    {String(p.title || '')}
                  </Text>
                  {p.category ? <Badge label={String(p.category)} tone="info" /> : null}
                </View>
                <Text style={{ fontSize: 13, color: colors.textSecondary }} numberOfLines={2}>
                  {String(p.content || '')}
                </Text>
                <View style={{ flexDirection: 'row', gap: 16, marginTop: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Heart size={14} color={colors.error} />
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {String(p.like_count ?? p.likes_count ?? p.likeCount ?? 0)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <MessageCircle size={14} color={colors.info} />
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>
                      {String(p.comment_count ?? p.comments_count ?? p.commentCount ?? 0)}
                    </Text>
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
