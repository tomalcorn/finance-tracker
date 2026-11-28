import { Button } from '@/components/Button';
import { LoadStatus } from '@/components/LoadStatus';
import { ContributeForm } from '@/contributions/ContributeForm';
import { useAllRows, useRepositories } from '@/hooks/repositories';
import { nameOptions } from '@/lookups';
import type { Contribution } from '@/ports/repositories';

type ContributeSheetContentProps = {
  onContribute: (contribution: Contribution) => Promise<void>;
  onCancel: () => void;
};

/** The contribution form, once both halves' accounts and the joint income sources have loaded. */
export function ContributeSheetContent({ onContribute, onCancel }: ContributeSheetContentProps) {
  const repositories = useRepositories();
  const rows = useAllRows(
    repositories.bankAccounts('personal'),
    repositories.bankAccounts('joint'),
    repositories.incomeSources('joint'),
  );

  if (rows.status !== 'success') {
    return (
      <>
        <LoadStatus load={rows} what="your accounts" />
        {rows.error ? <Button title="Close" variant="plain" onPress={onCancel} /> : null}
      </>
    );
  }
  const [personalAccounts, jointAccounts, incomeSources] = rows.data;
  return (
    <ContributeForm
      personalAccounts={nameOptions(personalAccounts)}
      jointAccounts={nameOptions(jointAccounts)}
      incomeSources={nameOptions(incomeSources)}
      onContribute={onContribute}
      onCancel={onCancel}
    />
  );
}
