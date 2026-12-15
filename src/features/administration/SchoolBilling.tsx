import { useEffect, useState } from 'react';
import { AppState, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { SchoolContextService, type BillingOffer } from '../../services/api/auth.service';
import { useSchoolStore } from '../../store/schoolStore';
import { getActiveSchoolId } from '../../store/tenantSession';
import { useAppTheme } from '../../theme/ThemeProvider';
import { BillingCyclePicker, openPayosCheckout, price, type BillingCycle, type Checkout } from '../registration/RegistrationScreens';

type Transaction = { id: string; plan_name?: string; status: string; order_reference: string; amount: number };

export function SchoolBilling() {
  const copy = useCopy();
  const { colors } = useAppTheme();
  const tenant = useSchoolStore(s => s.currentTenant);
  const refreshTenant = useSchoolStore(s => s.refreshTenant);
  const schoolId = tenant?.schoolId;
  const queryClient = useQueryClient();
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [selectedId, setSelectedId] = useState('');
  const [acceptance, setAcceptance] = useState('');
  const [pending, setPending] = useState<Checkout>();
  const [checkedOrder, checkOrder] = useState('');
  const [verificationError, setVerificationError] = useState<unknown>();
  const query = useQuery({
    queryKey: ['school-billing', schoolId],
    queryFn: SchoolContextService.getBillingPlans,
  });
  const payment = useQuery({
    queryKey: ['school-billing', schoolId, checkedOrder],
    queryFn: () => SchoolContextService.checkBillingStatus(checkedOrder),
    enabled: Boolean(schoolId && checkedOrder),
    refetchInterval: query => query.state.data?.data?.transaction?.status === 'pending' ? 10_000 : false,
  });
  const paymentStatus = payment.data?.data?.transaction?.status;
  const data = query.data?.data;
  const plans: BillingOffer[] = data?.plans ?? [];
  const transactions: Transaction[] = data?.transactions ?? [];
  const requiredSeats = Math.max(Number(data?.usage?.active_students ?? 0), Number(data?.campus?.projected_student_count ?? 0));
  const setupComplete = tenant?.setupCompleted === true || data?.campus?.setup_completed === true;
  const plan = plans.find(option => option.id === selectedId);
  const monthly = cycle === 'monthly';
  const cost = (option: BillingOffer) => Math.round(Number(monthly ? option.price_monthly : option.price_yearly));
  const available = (option: BillingOffer) => Boolean(option.terms_id && cost(option) > 0 &&
    (option.student_limit === null || option.student_limit >= requiredSeats) &&
    (data?.usage?.subscription_status !== 'active' || data.usage.is_expired || option.id === data.usage.plan_id ||
      (option.student_limit ?? Infinity) > (data.usage.student_limit ?? Infinity)));
  const offer = plan?.terms_id && available(plan) ? JSON.stringify([plan.id, plan.terms_id, cycle, cost(plan), plan.student_limit]) : '';
  const hasPending = paymentStatus === 'pending' || (Boolean(checkedOrder) && !paymentStatus);
  const checkout = useMutation({
    mutationFn: async () => {
      if (!plan?.terms_id || !offer || acceptance !== offer || !setupComplete || hasPending || getActiveSchoolId() !== schoolId) return;
      const response = await SchoolContextService.createBillingCheckout({
        plan_id: plan.id, billing_cycle: cycle, terms_id: plan.terms_id, accepted: true,
        reviewed_price: cost(plan), reviewed_student_limit: plan.student_limit,
      });
      if (getActiveSchoolId() !== schoolId) return;
      const link: Checkout = response.data;
      setPending(link);
      checkOrder(String(link.orderCode));
      await openPayosCheckout(link.checkoutUrl);
    },
    onSettled: () => {
      if (getActiveSchoolId() !== schoolId) return;
      setAcceptance('');
      void query.refetch();
    },
  });

  useEffect(() => {
    if (!checkedOrder) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void queryClient.invalidateQueries({ queryKey: ['school-billing', schoolId, checkedOrder] });
    });
    return () => subscription.remove();
  }, [checkedOrder, queryClient, schoolId]);

  useEffect(() => {
    if (paymentStatus !== 'success' || !schoolId) return;
    let active = true;
    void refreshTenant().then(context => {
      if (active && context?.schoolId === schoolId && context.academicAccess && context.role === 'school_admin') {
        void queryClient.invalidateQueries({ queryKey: ['school-billing', schoolId] });
        router.replace('/(school-admin)/school-admin' as never);
      }
    }).catch(error => { if (active) setVerificationError(error); });
    return () => { active = false; };
  }, [paymentStatus, queryClient, refreshTenant, schoolId]);

  return <WorkspaceScreen title={copy('Gói dịch vụ và giao dịch', 'Plans and transactions')} query={query}>
    <MutationError error={checkout.error || payment.error || verificationError} />
    {!setupComplete ? <ItemCard title={copy('Hoàn tất hồ sơ để thanh toán', 'Complete the campus profile before paying')}>
      <Button label={copy('Cập nhật hồ sơ', 'Update profile')} onPress={() => router.replace('/school-admin/settings' as never)} />
    </ItemCard> : null}
    {paymentStatus ? <ItemCard title={copy('Trạng thái giao dịch', 'Transaction status')}
      detail={paymentStatus === 'success' ? copy('Đã thanh toán', 'Paid') : paymentStatus} /> : null}
    {pending && String(pending.orderCode) === checkedOrder && paymentStatus === 'pending' ?
      <Button label={copy('Mở lại đơn PayOS', 'Reopen PayOS order')} variant="outline"
        onPress={() => {
          if (pending.expiresAt && pending.expiresAt * 1000 <= Date.now()) void payment.refetch();
          else void openPayosCheckout(pending.checkoutUrl).catch(setVerificationError);
        }} /> : null}
    {query.isSuccess && plans.length === 0 ? <ItemCard title={copy('Chưa có gói khả dụng', 'No available plans')}
      detail={copy('Liên hệ Manager để kiểm tra cấu hình gói cho cơ sở.', 'Contact the assigned Manager to check plan availability.')}>
      <Button label={copy('Gửi yêu cầu hỗ trợ', 'Request support')} variant="secondary"
        onPress={() => router.push('/school-admin/support' as never)} />
    </ItemCard> : null}
    <BillingCyclePicker value={cycle} onChange={value => { setCycle(value); setAcceptance(''); }} />
    <ItemList records={plans} render={option => <ItemCard key={option.id} title={option.name}
      detail={[option.description, option.student_limit === null ? copy('Không giới hạn', 'Unlimited') : copy('Hạn mức', 'Capacity') + ' · ' + option.student_limit,
        cost(option) > 0 ? price(cost(option)) : copy('Chu kỳ chưa có giá', 'Cycle not priced'),
        !option.terms_id ? copy('Chờ công bố điều khoản', 'Awaiting publication of terms') : undefined].filter(Boolean).join('\n')}>
      <Button label={selectedId === option.id ? copy('Đã chọn', 'Selected') : copy('Chọn gói', 'Select plan')} variant="outline"
        disabled={!available(option) || checkout.isPending} onPress={() => { setSelectedId(option.id); setAcceptance(''); }} />
    </ItemCard>} />
    {plan && offer ? <ItemCard title={copy('Điều khoản dịch vụ', 'Service terms') + ' · v' + plan.terms_version} detail={plan.terms_content ?? undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Switch accessibilityLabel={copy('Đồng ý điều khoản', 'Accept terms')} value={acceptance === offer}
          disabled={checkout.isPending} onValueChange={checked => setAcceptance(checked ? offer : '')} />
        <Text style={{ flex: 1, color: colors.text }}>{copy('Tôi đồng ý điều khoản, giá và hạn mức đã hiển thị.', 'I accept the displayed terms, price and capacity.')}</Text>
      </View>
      <Button label={copy('Thanh toán qua PayOS', 'Pay with PayOS')} loading={checkout.isPending}
        disabled={acceptance !== offer || !setupComplete || hasPending} onPress={() => checkout.mutate()} />
    </ItemCard> : null}
    <ItemList records={transactions} render={row => <ItemCard key={row.id} title={String(row.plan_name ?? row.order_reference)}
      detail={price(row.amount) + ' · ' + row.status}>
      {row.status === 'pending' && /^\d+$/.test(row.order_reference) ? <Button label={copy('Kiểm tra giao dịch', 'Check status')} variant="ghost"
        loading={payment.isFetching && checkedOrder === row.order_reference}
        onPress={() => checkedOrder === row.order_reference ? void payment.refetch() : checkOrder(row.order_reference)} /> : null}
    </ItemCard>} />
  </WorkspaceScreen>;
}
