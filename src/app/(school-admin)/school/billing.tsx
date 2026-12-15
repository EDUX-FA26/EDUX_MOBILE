import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react-native';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card, ChipBar } from '../../../components/ui/Primitives';
import { LoadingView, QuotaProgressBar } from '../../../components/ui/StateViews';
import { SchoolContextService } from '../../../services/api/auth.service';
import { useSchoolStore } from '../../../store/schoolStore';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';
import { SPACING } from '../../../theme/tokens';

export default function SchoolAdminBillingScreen() {
  const queryClient = useQueryClient();
  const { currentTenant } = useSchoolStore();
  const { colors } = useAppTheme();
  const { t } = useLanguage();

  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [lastOrderCode, setLastOrderCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['school', 'settings', currentTenant?.schoolId],
    queryFn: () => SchoolContextService.getSchoolSettings(),
  });

  const plansQuery = useQuery({
    queryKey: ['school', 'billing-plans', currentTenant?.schoolId],
    queryFn: () => SchoolContextService.getBillingPlans(),
  });

  if (settingsQuery.isLoading || plansQuery.isLoading) return <LoadingView />;

  const sub = settingsQuery.data?.data?.subscription || settingsQuery.data?.subscription || {};
  const plans: Array<Record<string, unknown>> =
    plansQuery.data?.data?.plans || plansQuery.data?.plans || plansQuery.data?.data || [];

  const handleCheckout = async (plan: Record<string, unknown>) => {
    setBusy(true);
    try {
      const price = Number((cycle === 'yearly' ? plan.price_yearly : plan.price_monthly) || 0);
      const res = await SchoolContextService.createBillingCheckout({
        plan_id: String(plan.id),
        billing_cycle: cycle,
        terms_id: 'standard',
        accepted: true,
        reviewed_price: price,
        reviewed_student_limit: Number(plan.student_limit || 0),
      } as never);
      const d = res?.data || res;
      const url = d?.checkoutUrl || d?.checkout_url || d?.paymentUrl;
      const orderCode = d?.orderCode || d?.order_code;
      if (orderCode) setLastOrderCode(String(orderCode));
      if (url) {
        await WebBrowser.openBrowserAsync(String(url));
        if (orderCode) {
          await handleCheckStatus(String(orderCode));
        }
      }
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckStatus = async (orderCode: string) => {
    setBusy(true);
    try {
      const res = await SchoolContextService.checkBillingStatus(orderCode);
      const status = res?.data?.status || res?.status || 'pending';
      await queryClient.invalidateQueries({ queryKey: ['school', 'settings'] });
      Alert.alert('PayOS Status', `Trạng thái giao dịch: ${String(status)}`);
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer refreshing={settingsQuery.isRefetching} onRefresh={() => settingsQuery.refetch()}>
      <AppHeader title={t.schoolAdmin.billingAndPlans} showBack />

      <Card highlighted>
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          Current Plan: {String(sub.plan_name || sub.plan_id || 'Standard')}
        </Text>
        <QuotaProgressBar
          activeStudents={Number(sub.active_students ?? 0)}
          studentLimit={Number(sub.student_limit ?? 100)}
          label={t.schoolAdmin.studentQuota}
        />
        {lastOrderCode ? (
          <Button
            label={t.publicReg.checkPaymentStatus}
            variant="secondary"
            loading={busy}
            onPress={() => handleCheckStatus(lastOrderCode)}
          />
        ) : null}
      </Card>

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
          const price = cycle === 'yearly' ? p.price_yearly : p.price_monthly;
          return (
            <Card key={String(p.id)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
                  {String(p.name || p.id)}
                </Text>
                <Badge label={`${String(p.student_limit ?? 0)} SV`} tone="primary" />
              </View>
              <Text style={{ fontSize: 18, fontWeight: '900', color: colors.primary }}>
                {Number(price || 0).toLocaleString()} đ / {cycle}
              </Text>
              <Button
                label="Checkout with PayOS"
                icon={<CreditCard size={16} color="#FFFFFF" />}
                loading={busy}
                onPress={() => handleCheckout(p)}
              />
            </Card>
          );
        })}
      </View>
    </ScreenContainer>
  );
}
