import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '../../components/ui/Primitives';
import { ItemCard, ItemList, MutationError, WorkspaceScreen, useCopy } from '../../components/ui/WorkspaceScreen';
import { SchoolContextService } from '../../services/api/auth.service';
import { useSchoolStore } from '../../store/schoolStore';
import { BillingCyclePicker, openPayosCheckout, price, type BillingCycle, type Checkout, type Plan } from '../registration/RegistrationScreens';

type Transaction = { id: string; plan_name?: string; status: string; order_reference: string; amount: number };
type PendingCheckout = { planId: string; cycle: BillingCycle; link: Checkout };

export function SchoolBilling() {
  const copy = useCopy();
  const schoolId = useSchoolStore(s => s.currentTenant?.schoolId);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [pending, setPending] = useState<PendingCheckout>();
  const [checkedOrder, checkOrder] = useState('');
  const query = useQuery({
    queryKey: ['school-billing', schoolId],
    queryFn: SchoolContextService.getBillingPlans,
  });
  const payment = useQuery({
    queryKey: ['school-billing', schoolId, checkedOrder],
    queryFn: () => SchoolContextService.checkBillingStatus(checkedOrder),
    enabled: Boolean(checkedOrder),
    refetchInterval: query => query.state.data?.data?.transaction?.status === 'pending' ? 10_000 : false,
  });
  const checkout = useMutation({
    mutationFn: async (planId: string) => {
      const reusable = pending?.planId === planId && pending.cycle === cycle &&
        pending.link.expiresAt && pending.link.expiresAt * 1000 > Date.now();
      const link: Checkout = reusable ? pending.link :
        (await SchoolContextService.createBillingCheckout({ plan_id: planId, billing_cycle: cycle })).data;
      setPending({ planId, cycle, link });
      checkOrder(String(link.orderCode));
      await openPayosCheckout(link.checkoutUrl);
    },
    onSettled: () => query.refetch(),
  });
  const plans: Plan[] = query.data?.data?.plans ?? [];
  const transactions: Transaction[] = query.data?.data?.transactions ?? [];
  const transaction = payment.data?.data?.transaction;
  return <WorkspaceScreen title={copy('Gói dịch vụ và giao dịch', 'Plans and transactions')} query={query}>
    <MutationError error={checkout.error || payment.error} />
    {transaction ? <ItemCard title={copy('Trạng thái giao dịch', 'Transaction status')}
      detail={transaction.status === 'success' ? copy('Đã thanh toán', 'Paid') : String(transaction.status)} /> : null}
    <BillingCyclePicker value={cycle} onChange={setCycle} />
    <ItemList records={plans} render={plan => <ItemCard key={plan.id} title={plan.name} detail={plan.description}>
      <Button label={copy('Thanh toán ', 'Pay ') + price(cycle === 'monthly' ? plan.price_monthly : plan.price_yearly)}
        disabled={checkout.isPending} onPress={() => checkout.mutate(plan.id)} />
    </ItemCard>} />
    <ItemList records={transactions} render={row => <ItemCard key={row.id} title={String(row.plan_name ?? row.order_reference)}
      detail={price(row.amount) + ' · ' + row.status}>
      {row.status === 'pending' && /^\d+$/.test(row.order_reference) ? <Button label={copy('Kiểm tra giao dịch', 'Check status')} variant="ghost"
        loading={payment.isFetching && checkedOrder === row.order_reference}
        onPress={() => checkedOrder === row.order_reference ? void payment.refetch() : checkOrder(row.order_reference)} /> : null}
    </ItemCard>} />
  </WorkspaceScreen>;
}
