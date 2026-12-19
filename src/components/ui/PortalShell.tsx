import { useState, type ReactNode } from 'react';
import { router, usePathname, type Href } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, Menu, Moon, Search, Sun, X } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../../locales';
import { StudentTheme, useAppTheme } from '../../theme/ThemeProvider';
import { useAuthStore } from '../../store/authStore';
import { useSchoolStore, type EffectiveAppRole } from '../../store/schoolStore';
import { SemesterApi } from '../../services/api/admin.service';
import { NotificationApi } from '../../services/api/dashboard.service';
import { PlatformApi } from '../../services/api/platform.service';
import { resolveHomeRouteByRole } from '../../utils/navigationGuard';
import { Button, ChipBar, InputField } from './Primitives';
import { PortalChromeContext } from './portalContext';
import {
  matchPortalItem, portalAccountRoutes, portalNavigation, portalRoleNames, portalSearchCategories,
} from './portalNavigation';

export function PortalShell({ children, role }: { children: ReactNode; role: EffectiveAppRole }) {
  const shell = <PortalFrame role={role}>{children}</PortalFrame>;
  return role === 'student' ? <StudentTheme>{shell}</StudentTheme> : shell;
}

function PortalFrame({ children, role }: { children: ReactNode; role: EffectiveAppRole }) {
  const { width, fontScale } = useWindowDimensions();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const tenant = useSchoolStore(state => state.currentTenant);
  const user = useAuthStore(state => state.user);
  const pathname = usePathname();
  const [menu, setMenu] = useState<{ path: string }>();
  const [search, setSearch] = useState<{ path: string }>();
  const [wideMenuClosed, setWideMenuClosed] = useState(false);
  const wide = width >= 1024;
  const compact = width < 392 || fontScale > 1.2;
  const platform = role === 'manager' || role === 'superadmin';
  const roleLabel = portalRoleNames[role][language === 'vi' ? 0 : 1];
  const vn = language === 'vi';
  const schoolId = platform ? undefined : tenant?.schoolId;
  const accountName = user?.full_name || user?.username || user?.email || roleLabel;
  const drawerOpen = !wide && menu?.path === pathname;

  const calendar = useQuery({
    queryKey: ['school-calendar', schoolId],
    queryFn: SemesterApi.getCurrentCalendar,
    enabled: Boolean(schoolId),
    refetchInterval: 60_000,
  });
  const unread = useQuery({
    queryKey: platform ? ['platform', 'notifications', user?.id, 'unread-count'] : ['notifications', schoolId, user?.id, 'unread-count'],
    queryFn: () => platform ? PlatformApi.getNotifications({ limit: 1 }) : NotificationApi.listUnread({ limit: 1 }),
    enabled: Boolean(user?.id && (platform || schoolId)),
    refetchInterval: 60_000,
  });
  const term = calendar.data?.data?.current;
  const upcoming = calendar.data?.data?.upcoming;
  const schoolName = tenant?.schoolName;
  let termName = '';
  if (term) termName = term.code || term.name;
  else if (upcoming) termName = (vn ? 'Sắp tới ' : 'Next ') + (upcoming.code || upcoming.name);
  else if (calendar.isSuccess) termName = vn ? 'Chưa có học kỳ hiện tại' : 'No current semester';
  const contextLabel = [platform ? roleLabel : schoolName || roleLabel, termName].filter(Boolean).join(' · ');
  const unreadCount = Number(unread.data?.unread_count || 0);

  function go(href: string) {
    setMenu(undefined);
    setSearch(undefined);
    const path = href.replace(/\/\([^/]+\)/g, '') || '/';
    if (pathname !== path) router.navigate(href as Href);
  }

  const searchLabel = platform
    ? (vn ? 'Tìm nhanh trong quản trị' : 'Quick search')
    : (vn ? 'Tìm lớp, bài tập, tài liệu…' : 'Find classes, assignments, materials…');
  const searchAction = () => platform ? setSearch({ path: pathname }) : go('/(shared)/search');
  const searchIcon = <Search size={19} color={colors.textSecondary} />;
  const settings = <>
    <HeaderAction label={vn ? 'Chuyển ngôn ngữ' : 'Change language'} onPress={() => void toggleLanguage()}>
      <Text style={[styles.language, { color: colors.text }]}>{language.toUpperCase()}</Text>
    </HeaderAction>
    <HeaderAction label={isDark ? t.common.lightMode : t.common.darkMode} onPress={() => void toggleTheme()}>
      {isDark ? <Sun size={19} color={colors.textSecondary} /> : <Moon size={19} color={colors.textSecondary} />}
    </HeaderAction>
  </>;

  return <PortalChromeContext.Provider value>
    <SafeAreaView style={[styles.frame, { backgroundColor: colors.surface }]}
      accessibilityElementsHidden={drawerOpen || Boolean(search?.path === pathname)}
      importantForAccessibility={drawerOpen || search?.path === pathname ? 'no-hide-descendants' : 'auto'}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.topRow}>
          <HeaderAction label={vn ? 'Danh mục điều hướng' : 'Navigation menu'}
            onPress={() => wide ? setWideMenuClosed(value => !value) : setMenu({ path: pathname })}
            expanded={wide ? !wideMenuClosed : drawerOpen}>
            <Menu size={22} color={colors.text} />
          </HeaderAction>
          <Pressable accessibilityRole="button" accessibilityLabel={vn ? 'EDUX Tổng quan' : 'EDUX Overview'}
            onPress={() => go(resolveHomeRouteByRole(role))}
            style={({ pressed }) => [styles.brand, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}>
            <Text style={styles.brandText}>EDUX</Text>
          </Pressable>
          {wide ? <Text style={[styles.contextPill, { color: colors.textSecondary, backgroundColor: colors.primarySoft }]}
            numberOfLines={2}>{contextLabel}</Text> : null}
          <View style={styles.searchSpace}>
            {wide ? <Pressable accessibilityRole="button" accessibilityLabel={searchLabel} onPress={searchAction}
              style={[styles.searchBar, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              {searchIcon}
              <Text style={{ color: colors.textSecondary, flexShrink: 1 }} numberOfLines={1}>{searchLabel}</Text>
            </Pressable> : null}
          </View>
          {!wide ? <HeaderAction label={searchLabel} onPress={searchAction}>{searchIcon}</HeaderAction> : null}
          {!compact ? settings : null}
          <HeaderAction label={unreadCount ? t.common.notifications + ' (' + unreadCount + ')' : t.common.notifications}
            onPress={() => go('/(shared)/notifications')}>
            <Bell size={20} color={colors.text} />
            {unreadCount > 0 ? <View style={[styles.count, { backgroundColor: colors.error }]}>
              <Text style={styles.countText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View> : null}
          </HeaderAction>
          <HeaderAction label={t.common.profile} onPress={() => go(portalAccountRoutes[role])} wide={wide}>
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.avatarText, { color: colors.text }]}>{accountName.trim().charAt(0).toUpperCase()}</Text>
            </View>
            {wide ? <View style={styles.account}>
              <Text style={[styles.accountName, { color: colors.text }]} numberOfLines={1}>{accountName}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }} numberOfLines={1}>{roleLabel}</Text>
            </View> : null}
          </HeaderAction>
        </View>
        {!wide ? <View style={styles.contextRow}>
          <View style={[styles.contextDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.contextText, { color: colors.textSecondary }]}>{contextLabel}</Text>
          {compact ? settings : null}
        </View> : null}
      </View>
      <View style={styles.main}>
        {wide && !wideMenuClosed ? <View style={[styles.sidebar, { borderRightColor: colors.border }]}>
          <Sidebar role={role} pathname={pathname} onSelect={go} footer={platform ? roleLabel : schoolName} />
        </View> : null}
        <View style={[styles.content, { backgroundColor: isDark || role === 'student' ? colors.background : '#fbf7f3' }]}>{children}</View>
      </View>
    </SafeAreaView>
    <Modal visible={drawerOpen} animationType="fade" transparent onRequestClose={() => setMenu(undefined)}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.common.close} style={StyleSheet.absoluteFill}
          onPress={() => setMenu(undefined)} />
        <SafeAreaView accessibilityViewIsModal edges={['top', 'bottom', 'left']}
          style={[styles.drawer, { width: Math.min(width * 0.88, 338), backgroundColor: colors.surface }]}>
          <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.drawerName, { color: colors.text }]}>{platform ? roleLabel : schoolName || roleLabel}</Text>
            <HeaderAction label={t.common.close} onPress={() => setMenu(undefined)}><X size={20} color={colors.text} /></HeaderAction>
          </View>
          <Sidebar role={role} pathname={pathname} onSelect={go} />
        </SafeAreaView>
      </View>
    </Modal>
    {platform && search?.path === pathname ? <PlatformSearch role={role} pathname={pathname}
      close={() => setSearch(undefined)} /> : null}
  </PortalChromeContext.Provider>;
}

function Sidebar({ role, pathname, onSelect, footer }: { role: EffectiveAppRole; pathname: string; onSelect: (href: string) => void; footer?: string }) {
  const { colors } = useAppTheme();
  const { language } = useLanguage();
  const vn = language === 'vi';
  const navigation = portalNavigation[role];
  const groupLabel = role === 'manager' || role === 'superadmin'
    ? (vn ? 'Vận hành nền tảng' : 'Platform operations')
    : (vn ? 'Không gian học tập' : 'Academic workspace');

  function renderItems(items: typeof navigation.core) {
    return items.map(entry => {
      const active = matchPortalItem(pathname, entry);
      const Icon = entry.icon;
      return <Pressable key={entry.href} accessibilityRole="button" accessibilityState={{ selected: active }}
        onPress={() => onSelect(entry.href)}
        style={({ pressed }) => [styles.navRow, { backgroundColor: active ? colors.primarySoft : pressed ? colors.surfaceMuted : 'transparent' },
          active ? { borderLeftColor: colors.primary } : null]}>
        <Icon size={19} color={active ? colors.primary : colors.textMuted} />
        <Text style={[styles.navLabel, { color: active ? colors.text : colors.textSecondary, fontWeight: active ? '800' : '600' }]}>
          {vn ? entry.vi : entry.en}
        </Text>
      </Pressable>;
    });
  }
  return <>
    <ScrollView contentContainerStyle={styles.nav} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={[styles.sectionLabel, { color: colors.textMuted }]}>{groupLabel}</Text>
      {renderItems(navigation.core)}
      {navigation.extra?.length ? <>
        <Text accessibilityRole="header" style={[styles.sectionLabel, styles.extraLabel, { color: colors.textMuted }]}>
          {vn ? 'Tiện ích' : 'Tools'}
        </Text>
        {renderItems(navigation.extra)}
      </> : null}
    </ScrollView>
    {footer ? <View style={[styles.sidebarFooter, { borderTopColor: colors.border }]}>
      <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>{footer}</Text>
    </View> : null}
  </>;
}

function HeaderAction({ label, children, onPress, expanded, wide = false }: {
  label: string; children: ReactNode; onPress: () => void; expanded?: boolean; wide?: boolean;
}) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }}
    onPress={onPress} style={({ pressed }) => [styles.iconButton, wide && styles.wideAction,
      { backgroundColor: pressed ? colors.primarySoft : colors.card, borderColor: colors.border }]}>
    {children}
  </Pressable>;
}

function PlatformSearch({ role, pathname, close }: { role: 'manager' | 'superadmin'; pathname: string; close: () => void }) {
  const { colors } = useAppTheme();
  const { language, t } = useLanguage();
  const vn = language === 'vi';
  const choices = portalSearchCategories[role];
  const [selected, select] = useState(() => choices.find(entry => entry.href === pathname)?.key ?? choices[0].key);
  const [keyword, setKeyword] = useState('');
  const category = choices.find(entry => entry.key === selected) ?? choices[0];

  function submit() {
    const filters = new URLSearchParams();
    if (keyword.trim()) filters.set('search', keyword.trim());
    if (category.tab) filters.set('tab', category.tab);
    close();
    router.navigate((category.href + (filters.size ? '?' + filters.toString() : '')) as Href);
  }

  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <View style={[styles.overlay, styles.popupOverlay]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.common.close} style={StyleSheet.absoluteFill} onPress={close} />
      <SafeAreaView style={styles.popupSafe}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[
          styles.popup, { backgroundColor: colors.card, borderColor: colors.border },
        ]} accessibilityViewIsModal>
          <View style={styles.popupHeading}>
            <Text accessibilityRole="header" style={[styles.popupTitle, { color: colors.text }]}>{vn ? 'Tìm nhanh' : 'Quick search'}</Text>
            <HeaderAction label={t.common.close} onPress={close}><X size={20} color={colors.text} /></HeaderAction>
          </View>
          <ChipBar items={choices.map(entry => ({ key: entry.key, label: vn ? entry.vi : entry.en }))}
            selectedKey={selected} onSelect={select} />
          <InputField label={vn ? 'Từ khóa' : 'Keyword'} value={keyword} maxLength={100}
            returnKeyType="search" onChangeText={setKeyword} onSubmitEditing={submit} />
          <Button label={vn ? 'Tìm kiếm' : 'Search'} onPress={submit} disabled={!keyword.trim()} />
        </ScrollView>
      </SafeAreaView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  header: { borderBottomWidth: 1 },
  topRow: { minHeight: 60, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  contextRow: { minHeight: 32, paddingBottom: 8, paddingHorizontal: 14, gap: 8, flexDirection: 'row', alignItems: 'center' },
  contextDot: { width: 6, height: 6, borderRadius: 3 },
  contextText: { flex: 1, fontSize: 12, fontWeight: '600' },
  contextPill: { maxWidth: 240, marginLeft: 6, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 14, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  brand: { borderRadius: 10, minHeight: 42, justifyContent: 'center', paddingHorizontal: 11 },
  brandText: { color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 1.1 },
  searchSpace: { flex: 1, minWidth: 0 },
  searchBar: { minHeight: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, maxWidth: 650 },
  iconButton: { minWidth: 42, minHeight: 42, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  wideAction: { flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 7, gap: 7 },
  account: { maxWidth: 122, paddingRight: 6 },
  accountName: { fontSize: 12, fontWeight: '800' },
  avatar: { borderRadius: 7, width: 27, height: 27, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontWeight: '800', fontSize: 13 },
  language: { fontSize: 12, fontWeight: '800' },
  count: { position: 'absolute', top: 2, right: 1, minWidth: 17, minHeight: 17, paddingHorizontal: 3, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  countText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  main: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 246, borderRightWidth: 1 },
  sidebarFooter: { borderTopWidth: 1, marginHorizontal: 16, paddingVertical: 14 },
  content: { flex: 1, minWidth: 0 },
  nav: { paddingHorizontal: 12, paddingTop: 16, paddingBottom: 18, gap: 3 },
  sectionLabel: { paddingHorizontal: 11, marginBottom: 7, fontSize: 12, letterSpacing: 0.6, fontWeight: '800', textTransform: 'uppercase' },
  extraLabel: { marginTop: 17 },
  navRow: { minHeight: 46, paddingHorizontal: 10, paddingVertical: 8, borderLeftWidth: 3, borderLeftColor: 'transparent', borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 11 },
  navLabel: { flex: 1, fontSize: 14, lineHeight: 19 },
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.46)' },
  drawer: { flex: 1 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1 },
  drawerName: { flex: 1, fontSize: 17, fontWeight: '800' },
  popupOverlay: { paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  popupSafe: { width: '100%', maxWidth: 490, maxHeight: '90%', flexShrink: 1 },
  popup: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  popupHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  popupTitle: { flex: 1, fontSize: 18, fontWeight: '800' },
});
