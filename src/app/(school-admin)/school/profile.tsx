import React, { useEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Save } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, InputField } from '../../../components/ui/Primitives';
import { LoadingView } from '../../../components/ui/StateViews';
import { SchoolContextService } from '../../../services/api/auth.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';

export default function SchoolAdminProfileSetupScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [address, setAddress] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['school', 'settings', currentTenant?.schoolId],
    queryFn: () => SchoolContextService.getSchoolSettings(),
  });

  const school = (query.data?.data?.school || query.data?.school || {}) as Record<string, unknown>;
  const isPendingSetup = String(school.status || '').toLowerCase() === 'pending_setup';

  useEffect(() => {
    if (!school?.id && !school?.name) return;
    setName(String(school.name || ''));
    setDisplayName(String(school.display_name || school.name || ''));
    setAddress(String(school.address || ''));
    setContactEmail(String(school.contact_email || school.email || ''));
    setPhone(String(school.phone || ''));
    setWebsite(String(school.website || ''));
    setDescription(String(school.description || ''));
  }, [school?.id, school?.name]);

  if (query.isLoading) return <LoadingView />;

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(t.common.errorGeneric, 'Tên trường không được để trống.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        display_name: displayName.trim() || name.trim(),
        address: address.trim(),
        contact_email: contactEmail.trim(),
        phone: phone.trim(),
        website: website.trim(),
        description: description.trim(),
      };
      if (isPendingSetup) {
        await SchoolContextService.completeSchoolSetup(payload);
      } else {
        await SchoolContextService.updateSchoolSettings(payload);
      }
      await queryClient.invalidateQueries({ queryKey: ['school', 'settings'] });
      Alert.alert('EDUTRACK', 'Đã cập nhật hồ sơ trường học!');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader
        title={isPendingSetup ? t.schoolAdmin.schoolSetup : 'School Profile'}
        showBack
      />

      <Card highlighted>
        <Badge
          label={String(school.status || 'active')}
          tone={isPendingSetup ? 'warning' : 'success'}
        />
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>
          <Building2 size={14} color={colors.primary} /> {String(school.code || '')}
        </Text>
      </Card>

      <Card>
        <InputField label="School Name" value={name} onChangeText={setName} />
        <InputField label="Display Name" value={displayName} onChangeText={setDisplayName} />
        <InputField label="Address" value={address} onChangeText={setAddress} />
        <InputField
          label="Contact Email"
          value={contactEmail}
          onChangeText={setContactEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <InputField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <InputField label="Website" value={website} onChangeText={setWebsite} autoCapitalize="none" />
        <InputField label="Description" value={description} onChangeText={setDescription} multiline />

        <Button
          label={isPendingSetup ? 'Complete Setup' : t.common.save}
          icon={<Save size={16} color="#FFFFFF" />}
          loading={saving}
          onPress={handleSave}
        />
      </Card>
    </ScreenContainer>
  );
}
