import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { AppHeader } from '../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar, InputField } from '../../components/ui/Primitives';
import { LoadingView } from '../../components/ui/StateViews';
import { PublicRegistrationApi } from '../../services/api/platform.service';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useLanguage } from '../../locales';
import { extractApiErrorMessage } from '../../config/api';
import { SPACING } from '../../theme/tokens';

export default function PublicRegisterSchoolScreen() {
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [schoolName, setSchoolName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const plansQuery = useQuery({
    queryKey: ['public', 'plans'],
    queryFn: () => PublicRegistrationApi.getPublicPlans(),
  });

  const plans: Array<Record<string, unknown>> =
    plansQuery.data?.data?.plans || plansQuery.data?.plans || plansQuery.data?.data || [];

  useEffect(() => {
    if (!selectedPlanId && plans.length > 0) {
      setSelectedPlanId(String(plans[0].id));
    }
  }, [plans, selectedPlanId]);

  if (plansQuery.isLoading) return <LoadingView />;

  const handleSubmit = async () => {
    if (!schoolName.trim() || !adminEmail.trim() || !selectedPlanId || !termsAccepted) {
      Alert.alert(t.common.errorGeneric, 'Vui lòng điền đủ thông tin và chấp thuận điều khoản.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await PublicRegistrationApi.createRegistration({
        school_name: schoolName.trim(),
        admin_email: adminEmail.trim(),
        plan_id: selectedPlanId,
        billing_cycle: cycle,
        terms_accepted: termsAccepted,
      });
      const reg = res?.data?.registration || res?.data || res;
      const regId = String(reg.id);
      const token = String(reg.tracking_token || res?.data?.tracking_token || '');
      router.replace({
        pathname: `/(public)/registration-payment/${regId}`,
        params: { token },
      } as never);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.publicReg.title} showBack />

      <ChipBar
        selectedKey={cycle}
        onSelect={(k) => setCycle(k as 'monthly' | 'yearly')}
        items={[
          { key: 'monthly', label: t.publicReg.monthly },
          { key: 'yearly', label: t.publicReg.yearly },
        ]}
      />

      <View style={{ gap: SPACING.sm }}>
        {plans.map((p) => {
          const pid = String(p.id);
          const selected = pid === selectedPlanId;
          const price = cycle === 'yearly' ? p.price_yearly : p.price_monthly;
          return (
            <Pressable key={pid} onPress={() => setSelectedPlanId(pid)}>
              <Card highlighted={selected}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                    {String(p.name || pid)}
                  </Text>
                  <Badge label={`${String(p.student_limit ?? 0)} SV`} tone="primary" />
                </View>
                <Text style={{ fontSize: 17, fontWeight: '900', color: colors.primary }}>
                  {Number(price || 0).toLocaleString()} đ / {cycle}
                </Text>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <InputField
          label={t.publicReg.schoolName}
          placeholder="ĐH FPT..."
          value={schoolName}
          onChangeText={setSchoolName}
        />
        <InputField
          label={t.publicReg.adminEmail}
          placeholder="admin@school.edu.vn"
          value={adminEmail}
          onChangeText={setAdminEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Switch value={termsAccepted} onValueChange={setTermsAccepted} trackColor={{ true: colors.primary }} />
          <Text style={{ flex: 1, fontSize: 13, color: colors.textSecondary }}>
            {t.publicReg.termsLabel}
          </Text>
        </View>
        <Button label={t.publicReg.createRegistration} loading={submitting} onPress={handleSubmit} />
      </Card>
    </ScreenContainer>
  );
}
