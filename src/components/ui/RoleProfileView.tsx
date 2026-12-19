import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Building2,
  FolderKanban,
  Globe,
  KeyRound,
  LogOut,
  MessageSquare,
  Moon,
  Search,
  Sun,
  User as UserIcon,
} from 'lucide-react-native';
import { ScreenContainer } from './ScreenContainer';
import { AppHeader } from './AppHeader';
import { Badge, Button, Card } from './Primitives';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore } from '../../store/schoolStore';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { SPACING } from '../../theme/tokens';

export function RoleProfileView({
  isSchoolScoped = true,
  showBack = false,
  extraSection,
}: {
  isSchoolScoped?: boolean;
  showBack?: boolean;
  extraSection?: React.ReactNode;
}) {
  const { user, logout } = useAuthStore();
  const { currentTenant, schools, getEffectiveRole } = useSchoolStore();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const effectiveRole = getEffectiveRole();

  const handleLogout = () => {
    Alert.alert(t.common.logout, t.common.logoutConfirm, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.logout,
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login' as never);
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.common.profile} portalLabel={effectiveRole === 'student' ? t.student.portal : effectiveRole?.toUpperCase()} showBack={showBack} />

      <Card highlighted>
        <View style={styles.profileRow}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            {effectiveRole === 'student' ? <Text style={{fontSize: 22, color: '#fff', fontWeight:'800'}}>{(user?.full_name || user?.username || user?.email || 'S').trim().charAt(0).toUpperCase()}</Text> : <UserIcon size={24} color="#FFFFFF" />}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.name, { color: colors.text }]}>
              {String(user?.full_name || user?.username || user?.email || 'EDUX User')}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textMuted }}>{String(user?.email || '')}</Text>
            <Badge label={effectiveRole === 'student' && language === 'vi' ? 'Sinh viên' : effectiveRole || 'user'} tone="primary" />
          </View>
        </View>
        {currentTenant?.schoolName ? (
          <View style={[styles.tenantBox, { borderColor: colors.primaryBorder, backgroundColor: colors.card }]}>
            <Building2 size={16} color={colors.primary} />
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: colors.text }}>
              {currentTenant.schoolName}
            </Text>
          </View>
        ) : null}
      </Card>

      {isSchoolScoped ? (
        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.common.appName}</Text>
          <View style={styles.menuList}>
            <MenuItem
              icon={<Bell size={18} color={colors.primary} />}
              label={t.common.notifications}
              onPress={() => router.push('/(shared)/notifications' as never)}
            />
            <MenuItem
              icon={<Search size={18} color={colors.info} />}
              label={t.common.globalSearch}
              onPress={() => router.push('/(shared)/search' as never)}
            />
            <MenuItem
              icon={<MessageSquare size={18} color={colors.accentAi} />}
              label={t.common.forum}
              onPress={() => router.push('/(shared)/forum' as never)}
            />
            <MenuItem
              icon={<FolderKanban size={18} color={colors.success} />}
              label={t.common.projects}
              onPress={() => router.push('/(shared)/projects' as never)}
            />
          </View>
        </Card>
      ) : null}

      <Card>
        <MenuItem
          icon={<Globe size={18} color={colors.primary} />}
          label={`${t.common.languageVi} / ${t.common.languageEn} (${language.toUpperCase()})`}
          onPress={toggleLanguage}
        />
        <MenuItem
          icon={isDark ? <Sun size={18} color={colors.warning} /> : <Moon size={18} color={colors.text} />}
          label={`${isDark ? t.common.lightMode : t.common.darkMode}`}
          onPress={toggleTheme}
        />
        {schools.length > 1 ? (
          <MenuItem
            icon={<Building2 size={18} color={colors.info} />}
            label={t.common.switchSchool}
            onPress={() => router.push('/(auth)/select-school' as never)}
          />
        ) : null}
        <MenuItem
          icon={<KeyRound size={18} color={colors.textSecondary} />}
          label={t.auth.newPasswordLabel}
          onPress={() => router.push('/(shared)/profile-edit' as never)}
        />
      </Card>

      {extraSection}

      <Button
        label={t.common.logout}
        variant="danger"
        onPress={handleLogout}
        icon={<LogOut size={18} color="#FFFFFF" />}
      />
    </ScreenContainer>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={[styles.menuRow, { borderBottomColor: colors.border }]}>
      {icon}
      <Text style={[styles.menuLabel, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 17, fontWeight: '800' },
  tenantBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  menuList: { gap: 2 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuLabel: { fontSize: 14, fontWeight: '600', flex: 1 },
});
