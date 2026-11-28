import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { BalanceChart } from '@/bankAccounts/BalanceChart';
import { dailyBalances, TREND_MONTHS } from '@/bankAccounts/balanceTrend';
import { BankAccountForm } from '@/bankAccounts/BankAccountForm';
import { bankAccountRow, type BankAccountDraft } from '@/bankAccounts/bankAccountDraft';
import { isInUse } from '@/bankAccounts/bankAccountList';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { LoadStatus } from '@/components/LoadStatus';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { today, type OwnershipType } from '@/domain/entities';
import { useRepositories, useRows } from '@/hooks/repositories';
import { formatAmount } from '@/theme/formatAmount';

type BankAccountScreenProps = { ownership: OwnershipType };

/** One bank account: its balance charted over the last few months, and its fields to edit. */
export function BankAccountScreen({ ownership }: BankAccountScreenProps) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const repositories = useRepositories();
  const accountsRepository = repositories.bankAccounts(ownership);
  const accounts = useRows(accountsRepository);
  const payments = useRows(repositories.payments(ownership));
  const subscriptions = useRows(repositories.subscriptions(ownership));
  // A personal contribution's income leg can arrive in a joint account.
  const personalSubscriptions = useRows(repositories.subscriptions('personal'));
  const quickButtons = useRows(repositories.quickButtons(ownership));
  const { notify } = useToast();

  const account = accounts.data?.find((row) => row.id === id);
  if (accounts.status !== 'success' || !account) {
    return (
      <Screen title="Bank account" back>
        {accounts.status === 'success' ? (
          <AppText tone="muted">This account no longer exists.</AppText>
        ) : (
          <LoadStatus load={accounts} what="this account" />
        )}
      </Screen>
    );
  }
  const current = account;

  // Known only once everything that could use the account has loaded.
  const deletable =
    payments.data &&
    subscriptions.data &&
    personalSubscriptions.data &&
    !isInUse(current.id, payments.data, [...subscriptions.data, ...personalSubscriptions.data]);

  async function save(draft: BankAccountDraft) {
    const row = bankAccountRow(draft, current);
    await accountsRepository.save(await accountsRepository.build([row]));
    notify('Saved');
  }

  async function remove() {
    await accountsRepository.delete([current.id]);
    router.dismissTo(ownership === 'personal' ? '/personal' : '/joint');
  }

  return (
    <>
      <Screen title={current.name} back>
        <Card title={`Balance over the last ${TREND_MONTHS} months`}>
          {payments.data ? (
            <BalanceChart points={dailyBalances(current, payments.data, today())} />
          ) : (
            <>
              <AppText variant="title" style={styles.figure}>
                {formatAmount(current.current_balance)}
              </AppText>
              <LoadStatus load={payments} what="the payments" />
            </>
          )}
        </Card>

        <Card title="Details">
          <BankAccountForm
            key={current.id}
            account={current}
            quickButtons={
              (quickButtons.data ?? []).filter((button) => button.bank_account_id === current.id)
                .length
            }
            onSave={save}
            onDelete={deletable ? remove : undefined}
          />
        </Card>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  figure: { fontVariant: ['tabular-nums'] },
});
