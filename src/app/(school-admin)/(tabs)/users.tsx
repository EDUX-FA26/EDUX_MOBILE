import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileUp, UserPlus } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../../components/ui/Primitives';
import { EmptyView, LoadingView, QuotaErrorBanner, QuotaProgressBar } from '../../../components/ui/StateViews';
import { AdminApi } from '../../../services/api/admin.service';
import { SchoolContextService } from '../../../services/api/auth.service';
import { parseQuotaExceededError, StudentQuotaErrorDetails } from '../../../utils/aiAuditHelper';
import { pickDocumentAsset } from '../../../utils/fileHelper';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminUsersScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [roleTab, setRoleTab] = useState<'all' | 'student' | 'lecturer'>('all');
  const [search, setSearch] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState<'student' | 'lecturer'>('student');
  const [quotaErr, setQuotaErr] = useState<StudentQuotaErrorDetails | null>(null);
  const [busy, setBusy] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', currentTenant?.schoolId],
    queryFn: () => AdminApi.getUsers(),
  });

  const settingsQuery = useQuery({
    queryKey: ['school', 'settings', currentTenant?.schoolId],
    queryFn: () => SchoolContextService.getSchoolSettings(),
  });

  const users: Array<Record<string, unknown>> = useMemo(() => {
    const raw = usersQuery.data?.data?.users || usersQuery.data?.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.filter((u: Record<string, unknown>) => {
      const r = String(u.role || '').toLowerCase();
      if (roleTab !== 'all' && r !== roleTab) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return `${u.full_name || ''} ${u.email || ''} ${u.student_code || ''}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [usersQuery.data, roleTab, search]);

  if (usersQuery.isLoading) return <LoadingView />;

  const sub = settingsQuery.data?.data?.subscription || settingsQuery.data?.subscription || {};
  const studentLimit = Number(sub.student_limit ?? 0);
  const activeStudents = Number(sub.active_students ?? 0);

  const handleCreateUser = async () => {
    if (!fullName.trim() || !email.trim()) {
      Alert.alert(t.common.errorGeneric, 'Nhập họ tên và email.');
      return;
    }
    setBusy(true);
    setQuotaErr(null);
    try {
      await AdminApi.createUser({
        full_name: fullName.trim(),
        email: email.trim(),
        role: newRole,
      });
      setFullName('');
      setEmail('');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      await queryClient.invalidateQueries({ queryKey: ['school', 'settings'] });
    } catch (err) {
      const q = parseQuotaExceededError(err);
      if (q) {
        setQuotaErr(q);
      } else {
        Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleImportExcel = async () => {
    try {
      const asset = await pickDocumentAsset();
      if (!asset) return;
      setBusy(true);
      setQuotaErr(null);
      await AdminApi.importUsersList(asset);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      await queryClient.invalidateQueries({ queryKey: ['school', 'settings'] });
      Alert.alert('EDUTRACK', 'Import danh sách người dùng thành công!');
    } catch (err) {
      const q = parseQuotaExceededError(err);
      if (q) {
        setQuotaErr(q);
      } else {
        Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = async (u: Record<string, unknown>) => {
    const isActive = u.is_active !== false && u.status !== 'suspended';
    try {
      if (isActive) {
        await AdminApi.suspendUser(String(u.id));
      } else {
        await AdminApi.activateUser(String(u.id));
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    }
  };

  return (
    <ScreenContainer refreshing={usersQuery.isRefetching} onRefresh={() => usersQuery.refetch()}>
      <AppHeader title={t.schoolAdmin.tabUsers} portalLabel={currentTenant?.schoolName} />

      {studentLimit > 0 ? (
        <Card highlighted>
          <QuotaProgressBar
            activeStudents={activeStudents}
            studentLimit={studentLimit}
            label={t.schoolAdmin.studentQuota}
          />
        </Card>
      ) : null}

      {quotaErr ? (
        <QuotaErrorBanner
          quota={quotaErr}
          onUpgrade={() => router.push('/(school-admin)/school/billing' as never)}
        />
      ) : null}

      <Card>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          {t.schoolAdmin.addUser}
        </Text>
        <ChipBar
          selectedKey={newRole}
          onSelect={(k) => setNewRole(k as 'student' | 'lecturer')}
          items={[
            { key: 'student', label: 'Student' },
            { key: 'lecturer', label: 'Lecturer' },
          ]}
        />
        <InputField label="Full Name" value={fullName} onChangeText={setFullName} />
        <InputField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <Button
            label={t.schoolAdmin.addUser}
            style={{ flex: 1 }}
            icon={<UserPlus size={16} color="#FFFFFF" />}
            loading={busy}
            onPress={handleCreateUser}
          />
          <Button
            label="Import Excel"
            variant="secondary"
            style={{ flex: 1 }}
            icon={<FileUp size={16} color={colors.primaryDark} />}
            loading={busy}
            onPress={handleImportExcel}
          />
        </View>
      </Card>

      <InputField placeholder={t.common.search} value={search} onChangeText={setSearch} />
      <ChipBar
        selectedKey={roleTab}
        onSelect={(k) => setRoleTab(k as typeof roleTab)}
        items={[
          { key: 'all', label: t.common.all },
          { key: 'student', label: 'Students' },
          { key: 'lecturer', label: 'Lecturers' },
        ]}
      />

      {users.length === 0 ? (
        <EmptyView title={t.common.empty} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {users.slice(0, 60).map((u) => {
            const active = u.is_active !== false && u.status !== 'suspended';
            return (
              <Card key={String(u.id)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                      {String(u.full_name || u.username || 'User')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>{String(u.email || '')}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                      <Badge label={String(u.role || 'student')} tone="info" />
                      <Badge label={active ? 'Active' : 'Suspended'} tone={active ? 'success' : 'error'} />
                    </View>
                  </View>
                  <Button
                    label={active ? 'Suspend' : 'Activate'}
                    variant={active ? 'outline' : 'secondary'}
                    onPress={() => handleToggleStatus(u)}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}
