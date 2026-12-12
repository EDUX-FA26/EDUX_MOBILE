import { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, ChipBar, InputField } from '../../components/ui/Primitives';
import { EmptyView, LoadingView } from '../../components/ui/StateViews';
import { ItemCard, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { PublicRegistrationApi } from '../../services/api/platform.service';
import { secureStorage, type RegistrationTracking } from '../../services/storage/secureStorage';
import { useAppTheme } from '../../theme/ThemeProvider';

export type BillingCycle = 'monthly' | 'yearly';
export type Plan = { id: string; name: string; description?: string; price_monthly: number; price_yearly: number };
export type Checkout = { checkoutUrl: string; orderCode: number; expiresAt?: number };

export async function openPayosCheckout(url: string) {
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new Error('PayOS checkout URL is unavailable');
  await WebBrowser.openBrowserAsync(url);
}

export function price(amount: number | string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'VND' }).format(Number(amount));
}

export function BillingCyclePicker({ value, onChange }: { value: BillingCycle; onChange: (value: BillingCycle) => void }) {
  const copy = useCopy();
  return <ChipBar items={[{ key: 'monthly', label: copy('Theo tháng', 'Monthly') }, { key: 'yearly', label: copy('Theo năm', 'Yearly') }]}
    selectedKey={value} onSelect={key => onChange(key === 'yearly' ? 'yearly' : 'monthly')} />;
}

export function RegisterSchool() {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const [tracking, setTracking] = useState<RegistrationTracking | null>();
  const [schoolName, setSchoolName] = useState('');
  const [email, setEmail] = useState('');
  const [selected, setSelected] = useState('');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [accepted, setAccepted] = useState(false);
  useEffect(() => {
    let mounted = true;
    void secureStorage.getRegistrationTracking().catch(() => null).then(value => { if (mounted) setTracking(value); });
    return () => { mounted = false; };
  }, []);
  const plans = useQuery({ queryKey: ['public', 'plans'], queryFn: PublicRegistrationApi.getPublicPlans, enabled: tracking === null });
  const create = useMutation({
    mutationFn: () => PublicRegistrationApi.createRegistration({
      school_name: schoolName.trim(), admin_email: email.trim(), plan_id: selected, billing_cycle: cycle, terms_accepted: accepted,
    }),
    onSuccess: ({ data }) => {
      const next = { id: data.id, token: data.tracking_token };
      setTracking(next);
      void secureStorage.setRegistrationTracking(next).catch(() => undefined);
    },
  });
  if (tracking) return <RegistrationStatus tracking={tracking} clear={() => {
    void secureStorage.clearRegistrationTracking().catch(() => undefined);
    setTracking(null);
  }} />;
  const title = copy('Đăng ký trường', 'Register school');
  if (tracking === undefined) return <WorkspaceScreen title={title}><LoadingView /></WorkspaceScreen>;
  const available: Plan[] = plans.data?.data ?? [];
  return <WorkspaceScreen title={title} query={plans}>
    <InputField label={copy('Tên trường', 'School name')} value={schoolName} onChangeText={setSchoolName} maxLength={255} />
    <InputField label={copy('Email quản trị trường', 'School admin email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    <BillingCyclePicker value={cycle} onChange={setCycle} />
    {!available.length ? <EmptyView title={copy('Chưa có gói dịch vụ', 'No plans available')} /> : null}
    {available.map(plan => <ItemCard key={plan.id} title={plan.name} detail={plan.description}>
      <Button label={(selected === plan.id ? '✓ ' : '') + price(cycle === 'monthly' ? plan.price_monthly : plan.price_yearly)}
        variant={selected === plan.id ? 'secondary' : 'outline'} onPress={() => setSelected(plan.id)} />
    </ItemCard>)}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Switch accessibilityLabel={copy('Đồng ý điều khoản và chính sách dữ liệu', 'Accept terms and data policy')}
        value={accepted} onValueChange={setAccepted} />
      <Text style={{ flex: 1, color: colors.text }}>{copy('Tôi đồng ý với điều khoản sử dụng và chính sách xử lý dữ liệu của EDUX.',
        'I accept the EDUX terms of use and data processing policy.')}</Text>
    </View>
    <MutationError error={create.error} />
    <Button label={copy('Tạo yêu cầu đăng ký', 'Create registration')} loading={create.isPending}
      disabled={!selected || !schoolName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !accepted} onPress={() => create.mutate()} />
  </WorkspaceScreen>;
}

function RegistrationStatus({ tracking, clear }: { tracking: RegistrationTracking; clear: () => void }) {
  const copy = useCopy();
  const [checkout, setCheckout] = useState<Checkout>();
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: ['public', 'registration', tracking.id],
    queryFn: () => PublicRegistrationApi.getRegistrationStatus(tracking.id, tracking.token),
  });
  const status = query.data?.data;
  const emailVerified = status?.email_verified === true;
  const paid = status?.status === 'paid' || status?.payment_status === 'success';
  const completed = status?.provisioning_status === 'completed';
  const operation = useMutation({
    mutationFn: (job: () => Promise<unknown>) => job(),
    onSettled: () => query.refetch(),
  });
  return <WorkspaceScreen title={copy('Tiến độ đăng ký', 'Registration status')} query={query}>
    <ItemCard title={String(status?.school_name ?? '')} detail={price(status?.price_snapshot ?? 0)}>
      <ItemCard title={completed ? copy('Đã kích hoạt tài khoản quản trị', 'School admin account activated')
        : paid ? copy('Đã ghi nhận thanh toán. Kiểm tra email kích hoạt.', 'Payment recorded. Check your activation email.')
        : emailVerified ? copy('Đã xác minh email. Chờ thanh toán.', 'Email verified. Awaiting payment.')
        : copy('Mở email EDUX để xác minh, sau đó quay lại cập nhật trạng thái.', 'Open your EDUX verification email, then refresh this screen.')} />
    </ItemCard>
    <MutationError error={operation.error} />
    {message ? <ItemCard title={message} /> : null}
    <Button label={copy('Cập nhật trạng thái', 'Refresh status')} variant="outline" loading={query.isRefetching} onPress={() => void query.refetch()} />
    {!emailVerified ? <Button label={copy('Gửi lại email xác minh', 'Resend verification email')} loading={operation.isPending}
      onPress={() => operation.mutate(async () => {
        setMessage('');
        const response = await PublicRegistrationApi.resendVerificationEmail(tracking.id, tracking.token);
        setMessage(response.data?.sent ? copy('Đã gửi email', 'Email sent') : copy('Gửi email thất bại', 'Email delivery failed'));
      })} /> : null}
    {!paid && status?.status === 'pending_payment' && emailVerified ? <Button label={copy('Mở thanh toán PayOS', 'Open PayOS checkout')} loading={operation.isPending}
      onPress={() => operation.mutate(async () => {
        const link = checkout?.expiresAt && checkout.expiresAt * 1000 > Date.now() ? checkout :
          (await PublicRegistrationApi.createPayosCheckout(tracking.id, tracking.token)).data as Checkout;
        setCheckout(link);
        await openPayosCheckout(link.checkoutUrl);
      })} /> : null}
    {paid && status?.provisioning_status === 'activation_pending' ? <Button label={copy('Gửi lại email kích hoạt', 'Resend activation email')}
      loading={operation.isPending} onPress={() => operation.mutate(async () => {
        setMessage('');
        const response = await PublicRegistrationApi.resendActivationEmail(tracking.id, tracking.token);
        setMessage(response.data?.sent ? copy('Đã gửi email', 'Email sent') : copy('Gửi email thất bại', 'Email delivery failed'));
      })} /> : null}
    {completed ? <Button label={copy('Đăng nhập', 'Sign in')} onPress={() => { clear(); router.replace('/(auth)/login' as never); }} /> : null}
  </WorkspaceScreen>;
}

export function SchoolActivation() {
  const copy = useCopy();
  const { token: initialToken } = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(typeof initialToken === 'string' ? initialToken : '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const action = useMutation({
    mutationFn: () => PublicRegistrationApi.completeSchoolAdminActivation(token.trim(), password),
    onSuccess: () => { setToken(''); setPassword(''); setConfirm(''); },
  });
  return <WorkspaceScreen title={copy('Kích hoạt School Admin', 'Activate School Admin')}>
    {action.isSuccess ? <ItemCard title={copy('Đã kích hoạt tài khoản', 'Account activated')}>
      <Button label={copy('Đăng nhập', 'Sign in')} onPress={() => router.replace('/(auth)/login' as never)} />
    </ItemCard> : <>
      <InputField label={copy('Token từ email kích hoạt', 'Token from activation email')} value={token} onChangeText={setToken} autoCapitalize="none" autoCorrect={false} secureTextEntry />
      <InputField label={copy('Mật khẩu mới (ít nhất 12 ký tự)', 'New password (at least 12 characters)')} value={password} onChangeText={setPassword} secureTextEntry />
      <InputField label={copy('Nhập lại mật khẩu', 'Confirm password')} value={confirm} onChangeText={setConfirm} secureTextEntry />
      <MutationError error={action.error} />
      <Button label={copy('Kích hoạt', 'Activate')} loading={action.isPending}
        disabled={!token.trim() || password.length < 12 || password !== confirm} onPress={() => action.mutate()} />
    </>}
  </WorkspaceScreen>;
}
