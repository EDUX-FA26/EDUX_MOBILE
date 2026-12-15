import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '../../../components/ui/ScreenContainer';
import { AppHeader } from '../../../components/ui/AppHeader';
import { Badge, Button, Card } from '../../../components/ui/Primitives';
import { LoadingView } from '../../../components/ui/StateViews';
import { PublicRegistrationApi } from '../../../services/api/platform.service';
import { useAppTheme } from '../../../theme/ThemeProvider';
import { useLanguage } from '../../../locales';
import { extractApiErrorMessage } from '../../../config/api';

export default function PublicRegistrationPaymentScreen() {
  const { id, token } = useLocalSearchParams<{ id: string; token?: string }>();
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const query = useQuery({
    queryKey: ['public', 'registration', id],
    queryFn: () => PublicRegistrationApi.getRegistrationStatus(id, token || ''),
    enabled: Boolean(id && token),
  });

  if (query.isLoading) return <LoadingView />;

  const reg = query.data?.data?.registration || query.data?.data || {};
  const status = String(reg.status || 'pending_email_verification');

  const handleResendEmail = async () => {
    setBusy(true);
    try {
      await PublicRegistrationApi.resendVerificationEmail(id, token || '');
      Alert.alert('EDUTRACK', 'Đã gửi lại email xác thực.');
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenPayos = async () => {
    setBusy(true);
    try {
      const res = await PublicRegistrationApi.createPayosCheckout(id, token || '');
      const url = res?.data?.checkoutUrl || res?.data?.checkout_url || res?.checkoutUrl;
      if (url) {
        await WebBrowser.openBrowserAsync(String(url));
        await query.refetch();
      }
    } catch (err) {
      Alert.alert(t.common.errorGeneric, extractApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenContainer refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <AppHeader title={String(reg.school_name || 'Registration Payment')} showBack />

      <Card highlighted>
        <Badge label={status} tone={status === 'paid' || status === 'completed' ? 'success' : 'warning'} />
        <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
          {String(reg.admin_email || '')}
        </Text>
        <Text style={{ fontSize: 18, fontWeight: '900', color: colors.primary }}>
          {Number(reg.amount || 0).toLocaleString()} đ
        </Text>
      </Card>

      <Card>
        {status === 'pending_email_verification' ? (
          <>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>
              {t.publicReg.verifyEmailFirst}
            </Text>
            <Button
              label={t.publicReg.resendVerification}
              variant="secondary"
              loading={busy}
              onPress={handleResendEmail}
            />
            <Button
              label="Verify Email with Token"
              variant="outline"
              onPress={() => router.push('/(public)/verify-email' as never)}
            />
          </>
        ) : (
          <Button label={t.publicReg.openPayos} loading={busy} onPress={handleOpenPayos} />
        )}
        <Button
          label={t.publicReg.checkPaymentStatus}
          variant="outline"
          onPress={() => query.refetch()}
        />
      </Card>
    </ScreenContainer>
  );
}
