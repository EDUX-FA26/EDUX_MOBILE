import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Bell, Moon, Search, Sun } from 'lucide-react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { RADIUS, SPACING } from '../../theme/tokens';
import { usePortalChrome } from './portalContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  portalLabel?: string;
  showBack?: boolean;
  onBack?: () => void;
  showNotifications?: boolean;
  unreadCount?: number;
  showSearch?: boolean;
  showSettingsActions?: boolean;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  portalLabel,
  showBack = false,
  onBack,
  showNotifications = false,
  unreadCount = 0,
  showSearch = false,
  showSettingsActions = false,
  rightSlot,
}: AppHeaderProps) {
  const { colors, isDark, toggleTheme, studentUI } = useAppTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const inPortal = usePortalChrome();
  const goBack = onBack ?? (() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  });

  return (
    <View style={[styles.container, inPortal && styles.pageHeading,
      inPortal && { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
      inPortal && studentUI && { backgroundColor: 'transparent', borderWidth: 0, minHeight: 48, padding: 0 }]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel={t.common.back}
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>
        ) : null}
        <View style={styles.titleBlock}>
          {portalLabel ? (
            <Text style={[styles.portalTag, { color: studentUI ? colors.primaryDark : colors.primary }]} numberOfLines={studentUI ? undefined : 1}>
              {portalLabel}
            </Text>
          ) : null}
          <Text accessibilityRole="header" style={[styles.title, inPortal && styles.pageTitle, { color: colors.text }]}
            numberOfLines={inPortal ? undefined : 1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={inPortal ? undefined : 1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {rightSlot || (!inPortal && (showSearch || showSettingsActions || showNotifications)) ? <View style={styles.rightRow}>
        {rightSlot}
        {!inPortal && showSearch ? (
          <Pressable
            onPress={() => router.push('/(shared)/search' as never)}
            accessibilityLabel="Search"
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Search size={18} color={colors.text} />
          </Pressable>
        ) : null}
        {!inPortal && showSettingsActions ? (
          <>
            <Pressable
              onPress={toggleLanguage}
              accessibilityLabel="Toggle language"
              style={[styles.pillBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.pillText, { color: colors.text }]}>{language.toUpperCase()}</Text>
            </Pressable>
            <Pressable
              onPress={toggleTheme}
              accessibilityLabel="Toggle theme"
              style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              {isDark ? <Sun size={18} color={colors.primary} /> : <Moon size={18} color={colors.text} />}
            </Pressable>
          </>
        ) : null}
        {!inPortal && showNotifications ? (
          <Pressable
            onPress={() => router.push('/(shared)/notifications' as never)}
            accessibilityLabel="Notifications"
            style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Bell size={18} color={colors.text} />
            {unreadCount > 0 ? (
              <View style={[styles.badgeDot, { backgroundColor: colors.error }]}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  pageHeading: {
    padding: SPACING.lg,
    borderWidth: 1,
    borderRadius: RADIUS.xl,
    minHeight: 82,
    flexWrap: 'wrap',
  },
  pageTitle: {
    fontSize: 23,
    lineHeight: 29,
  },
  titleBlock: {
    flex: 1,
  },
  portalTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillBtn: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
