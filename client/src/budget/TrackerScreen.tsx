import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { bankItRows } from '@/budget/bankIt';
import { BankItForm } from '@/budget/BankItForm';
import { BudgetRow } from '@/budget/BudgetRow';
import { BudgetForm, CategoryForm } from '@/budget/CategoryForm';
import { categoryDraftRow, trackerBudgetError, type CategoryDraft } from '@/budget/categoryDraft';
import { Figure, Figures } from '@/budget/Figures';
import { savingsMoveRow, type SavingsDirection, type SavingsMove } from '@/budget/savingsMoveDraft';
import { SavingsMoveForm } from '@/budget/SavingsMoveForm';
import {
  childrenOf,
  holdsPots,
  movesSavings,
  nearlySpent,
  potPlan,
  takesSubcategories,
  unbankedPlan,
} from '@/budget/trackers';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadStatus } from '@/components/LoadStatus';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Sheet, useSheet } from '@/components/Sheet';
import { useToast } from '@/components/Toast';
import { ContributeSheetContent } from '@/contributions/ContributeSheetContent';
import { today, type OwnershipType } from '@/domain/entities';
import type { CategoryView } from '@/domain/readModels';
import { useCommands, useRepositories, useRows } from '@/hooks/repositories';
import { messageOf } from '@/hooks/submit';
import { nameOptions } from '@/lookups';
import type { Contribution } from '@/ports/commands';
import { formatAmount, parseAmount } from '@/theme/formatAmount';
import { SPACING } from '@/theme/tokens';

type TrackerScreenProps = { ownership: OwnershipType };

/** What each kind of sheet is opened with, besides its kind. */
type SheetOptions = {
  budget: object;
  new: object;
  bank: object;
  contribute: object;
  savings: { direction: SavingsDirection };
};

/**
 * What the sheet is for: the tracker's budget, a new subcategory, banking pots, contributing, or
 * moving money into or out of savings.
 */
type SheetTarget<K extends keyof SheetOptions = keyof SheetOptions> = {
  [P in K]: { kind: P } & SheetOptions[P];
}[K];

/** One kind of sheet: its title, and its content. */
type SheetEntry<K extends keyof SheetOptions> = {
  title: (target: SheetTarget<K>) => string;
  render: (target: SheetTarget<K>) => ReactNode;
};

type SheetEntries = { [K in keyof SheetOptions]: SheetEntry<K> };

/** The title and content of the sheet for `target`. */
function sheetFor<K extends keyof SheetOptions>(entries: SheetEntries, target: SheetTarget<K>) {
  const entry: SheetEntry<K> = entries[target.kind];
  return { title: entry.title(target), content: entry.render(target) };
}

/** One budget tracker: its figures for the month, and the subcategories it is broken into. */
export function TrackerScreen({ ownership }: TrackerScreenProps) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const repositories = useRepositories();
  const commands = useCommands();
  const categoriesRepository = repositories.categories(ownership);
  const categories = useRows(categoriesRepository);
  const paymentsRepository = repositories.payments(ownership);
  const payments = useRows(paymentsRepository);
  const bankAccounts = useRows(repositories.bankAccounts(ownership));
  const jointAccounts = useRows(repositories.jointAccounts());
  const { notify } = useToast();
  const router = useRouter();
  const sheet = useSheet<SheetTarget>();

  const tracker = categories.data?.find((category) => category.id === id);
  if (categories.status !== 'success' || !tracker) {
    return (
      <Screen title="Budget" back>
        {categories.status === 'success' ? (
          <AppText tone="muted">This tracker no longer exists.</AppText>
        ) : (
          <LoadStatus load={categories} what="this tracker" />
        )}
      </Screen>
    );
  }

  const pots = holdsPots(tracker);
  const subcategories = childrenOf(categories.data, tracker.id);
  const adds = takesSubcategories(tracker);
  const allocated = subcategories.reduce((total, category) => total + category.budget, 0);
  // Each pot's plan still to bank this month, once the payments are in to tell what is banked.
  const now = today();
  const unbanked = new Map(
    pots && payments.data
      ? subcategories.map((pot) => [pot.id, unbankedPlan(payments.data, pot, now)])
      : [],
  );
  const toBank = [...unbanked.values()].reduce((total, amount) => total + amount, 0);
  const projected = tracker.budget > 0 ? ((tracker.accrued + toBank) / tracker.budget) * 100 : 0;
  const bankable = subcategories.filter((category) => category.budget > 0);
  const jointAccount = jointAccounts.data?.[0];
  const contributes = ownership === 'personal' && tracker.name === 'Joint' && jointAccount;
  const savings = movesSavings(tracker);

  async function addCategory(draft: CategoryDraft) {
    if (!tracker) return;
    const row = categoryDraftRow(draft, tracker, pots, null);
    await categoriesRepository.put([row]);
    sheet.close();
  }

  function show(category: CategoryView) {
    router.push(
      ownership === 'personal'
        ? { pathname: '/personal/category/[id]', params: { id: category.id } }
        : { pathname: '/joint/category/[id]', params: { id: category.id } },
    );
  }

  async function saveBudget(text: string) {
    if (!tracker) return;
    const row = { ...tracker, budget: parseAmount(text) ?? 0 };
    await categoriesRepository.put([row]);
    sheet.close();
  }

  async function bank(chosen: CategoryView[], bankAccountId: string) {
    const rows = bankItRows(chosen, bankAccountId, today());
    const banked = await paymentsRepository.put(rows.payments);
    sheet.close();
    const total = formatAmount(banked.reduce((sum, payment) => sum + payment.expense, 0));
    try {
      await categoriesRepository.put(rows.plans);
      notify(`${total} banked`);
    } catch (error) {
      notify(`${total} banked, but the plans couldn’t be cleared: ${messageOf(error)}`);
    }
  }

  async function contribute(contribution: Contribution) {
    await commands.contributeToJoint(contribution);
    sheet.close();
    notify(`${formatAmount(contribution.amount)} contributed to ${jointAccount?.name}`);
  }

  async function move(savingsMove: SavingsMove) {
    if (!tracker) return;
    await paymentsRepository.put([savingsMoveRow(tracker, savingsMove)]);
    sheet.close();
    const verb = savingsMove.direction === 'deposit' ? 'deposited' : 'withdrawn';
    notify(`${formatAmount(savingsMove.amount)} ${verb}`);
  }

  const sheets: SheetEntries = {
    budget: {
      title: () => `${tracker.name} budget`,
      render: () => (
        <BudgetForm
          tracker={tracker}
          validate={trackerBudgetError}
          onSave={saveBudget}
          onCancel={sheet.close}
        />
      ),
    },
    new: {
      title: () => (pots ? 'New pot' : 'New subcategory'),
      render: () => (
        <CategoryForm
          category={null}
          root={tracker}
          pot={pots}
          onSave={addCategory}
          onDelete={() => Promise.resolve()}
          onCancel={sheet.close}
        />
      ),
    },
    bank: {
      title: () => 'Bank it',
      render: () => (
        <BankItForm
          pots={bankable}
          bankAccounts={nameOptions(bankAccounts.data ?? [])}
          onBank={bank}
          onCancel={sheet.close}
        />
      ),
    },
    contribute: {
      title: () => 'Contribute',
      render: () => <ContributeSheetContent onContribute={contribute} onCancel={sheet.close} />,
    },
    savings: {
      title: ({ direction }) => (direction === 'deposit' ? 'Deposit' : 'Withdraw'),
      render: ({ direction }) => (
        <SavingsMoveForm
          direction={direction}
          bankAccounts={nameOptions(bankAccounts.data ?? [])}
          onSubmit={move}
          onCancel={sheet.close}
        />
      ),
    },
  };
  const shown = sheet.target ? sheetFor(sheets, sheet.target) : null;

  return (
    <>
      <Screen title={tracker.name} back>
        <Card>
          <Figures>
            <Figure label="Budget" value={tracker.budget} />
            <Figure label="Spent" value={tracker.accrued} />
            <Figure
              label={tracker.remaining < 0 ? 'Over budget' : 'Left'}
              value={tracker.remaining}
              negative={tracker.remaining < 0}
            />
          </Figures>
          <ProgressBar
            progress={tracker.progress / 100}
            planned={toBank > 0 ? (projected - tracker.progress) / 100 : 0}
            warn={nearlySpent(tracker) || tracker.remaining < 0 || toBank > tracker.remaining}
            labels={{
              progress: `Spent ${formatAmount(tracker.accrued)}`,
              planned: `Plans to bank ${formatAmount(toBank)}`,
              rest:
                toBank > 0
                  ? `Left after plans ${formatAmount(tracker.remaining - toBank)}`
                  : `Left ${formatAmount(tracker.remaining)}`,
            }}
          />
          <AppText variant="caption" tone="muted">
            {Math.round(tracker.progress)}% used
            {toBank > 0 ? ` · ${Math.round(projected)}% once plans are banked` : ''} ·{' '}
            {Math.round(tracker.split)}% of income
          </AppText>
          <Button
            title="Change budget"
            variant="secondary"
            onPress={() => sheet.open({ kind: 'budget' })}
          />
        </Card>

        {subcategories.length > 0 || adds ? (
          <Card
            title={
              subcategories.length > 0
                ? `${pots ? 'Pots' : 'Subcategories'} · ${formatAmount(allocated)} ${pots ? 'planned' : 'budgeted'}`
                : pots
                  ? 'Pots'
                  : 'Subcategories'
            }
            list
          >
            {subcategories.length === 0 ? (
              <AppText tone="muted" style={styles.empty}>
                {pots
                  ? 'No pots yet. Add one for something you’re saving up for.'
                  : 'No subcategories yet. Add one to break this tracker down.'}
              </AppText>
            ) : (
              subcategories.map((category) => {
                const toBankHere = unbanked.get(category.id);
                const plan =
                  pots && toBankHere !== undefined ? potPlan(category, toBankHere) : null;
                return pots ? (
                  <BudgetRow
                    key={category.id}
                    title={category.name}
                    caption={`${formatAmount(category.accrued)} of ${formatAmount(category.cost)} saved · ${formatAmount(category.budget)} planned`}
                    note={plan?.summary}
                    plannedProgress={plan?.plannedProgress}
                    barLabels={{
                      progress: `Saved ${formatAmount(category.accrued)}`,
                      planned: plan ? `To bank ${formatAmount(plan.planned)}` : undefined,
                      rest: plan
                        ? `To go after plan ${formatAmount(plan.after)}`
                        : `To go ${formatAmount(category.remaining)}`,
                    }}
                    left={category.remaining}
                    leftLabel="to go"
                    goal
                    progress={category.progress}
                    onPress={() => show(category)}
                  />
                ) : (
                  <BudgetRow
                    key={category.id}
                    title={category.name}
                    caption={`${formatAmount(category.accrued)} of ${formatAmount(category.budget)} spent · ${Math.round(category.split)}% of ${tracker.name}`}
                    left={category.remaining}
                    progress={category.progress}
                    warn={nearlySpent(category)}
                    barLabels={{
                      progress: `Spent ${formatAmount(category.accrued)}`,
                      rest: `Left ${formatAmount(category.remaining)}`,
                    }}
                    onPress={() => show(category)}
                  />
                );
              })
            )}
          </Card>
        ) : null}

        {savings ? (
          <View style={styles.pair}>
            <View style={styles.half}>
              <Button
                title="Deposit"
                onPress={() => sheet.open({ kind: 'savings', direction: 'deposit' })}
              />
            </View>
            <View style={styles.half}>
              <Button
                title="Withdraw"
                variant="secondary"
                onPress={() => sheet.open({ kind: 'savings', direction: 'withdraw' })}
              />
            </View>
          </View>
        ) : null}
        {contributes ? (
          <Button title="Contribute" onPress={() => sheet.open({ kind: 'contribute' })} />
        ) : null}
        {pots && subcategories.length > 0 ? (
          <Button title="Bank it" onPress={() => sheet.open({ kind: 'bank' })} />
        ) : null}
        {adds ? (
          <Button
            title={pots ? 'Add a pot' : 'Add a subcategory'}
            variant="secondary"
            onPress={() => sheet.open({ kind: 'new' })}
          />
        ) : null}
      </Screen>

      <Sheet visible={sheet.visible} onClose={sheet.close} title={shown?.title ?? ''}>
        <Fragment key={sheet.key}>{shown?.content}</Fragment>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  empty: { padding: SPACING.lg },
  pair: { flexDirection: 'row', gap: SPACING.md },
  half: { flex: 1 },
});
