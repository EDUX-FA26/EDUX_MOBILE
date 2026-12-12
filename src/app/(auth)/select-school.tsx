import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Building2, ChevronRight, LogOut } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { EmptyView, ErrorView, LoadingView } from '../../components/ui/StateViews';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { resolveHomeRouteByRole } from '../../utils/navigationGuard';
import { SPACING } from '../../theme/tokens';

export default function SelectSchoolScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { user, logout } = useAuthStore();
  const { schools, status, error, selectSchool, resolveWorkspace } = useSchoolStore();
  const [selectingId, setSelectingId] = useState<string | null>(null);

  if (status === 'loading') {
    return <LoadingView />;
  }

  const handleSelect = async (schoolId: string) => {
    if (!user?.id) return;
    setSelectingId(schoolId);
    const ok = await selectSchool(schoolId, user.id);
    setSelectingId(null);
    if (ok) {
      const nextRole = useSchoolStore.getState().getEffectiveRole();
      router.replace(resolveHomeRouteByRole(nextRole) as never);
    }
  };

  const handleRefresh = () => {
    if (!user?.id) return;
    resolveWorkspace({
      userId: user.id,
      globalRole: user.role ? String(user.role) : undefined,
      isAuthenticated: true,
    });
  };

  return (
    <ScreenContainer onRefresh={handleRefresh} refreshing={false}>
      <AppHeader
        title={t.auth.selectSchoolTitle}
        subtitle={t.auth.selectSchoolSubtitle}
        showSettingsActions
      />

      {error ? <ErrorView message={error} onRetry={handleRefresh} /> : null}

      {schools.length === 0 ? (
        <EmptyView title={t.auth.noSchoolTitle} subtitle={t.auth.noSchoolSubtitle} />
      ) : (
        <View style={{ gap: SPACING.md }}>
          {schools.map((school) => (
            <Pressable
              key={school.id}
              onPress={() => handleSelect(school.id)}
              disabled={selectingId !== null}
            >
              <Card>
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                    <Building2 size={22} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.schoolName, { color: colors.text }]}>{school.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      {school.code ? <Badge label={school.code} tone="neutral" /> : null}
                      <Badge label={school.role} tone="primary" />
                      {school.status ? <Badge label={school.status} tone="info" /> : null}
                    </View>
                  </View>
                  <ChevronRight size={20} color={colors.textMuted} />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}

      <Button
        label={t.common.logout}
        variant="outline"
        onPress={async () => {
          await logout();
          router.replace('/(auth)/login' as never);
        }}
        icon={<LogOut size={16} color={colors.text} />}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  schoolName: { fontSize: 16, fontWeight: '800' },
});
