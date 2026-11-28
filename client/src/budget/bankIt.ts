import type { RawRow } from '@/domain/entities';
import type { CategoryView } from '@/domain/readModels';

/** What banking pots writes, as `bankItRows` makes it. */
export type BankItRows = {
  /** One expense per pot, booked to the pot itself and paid from the chosen account. */
  payments: RawRow[];
  /** Each pot with its plan cleared to nothing, since it is done for the month. */
  plans: RawRow[];
};

/**
 * The rows that bank what is planned for each pot this month. A pot's balance is its starting
 * balance plus the payments booked to it, so the payment is all the money there is to write.
 *
 * Put the payments before the plans: if the second write fails, the money is banked and only the
 * plan still shows, which counts as nothing left to bank this month.
 */
export function bankItRows(
  pots: readonly CategoryView[],
  bankAccountId: string,
  paymentDate: string,
): BankItRows {
  return {
    payments: pots.map((pot) => ({
      payment_type: 'expense',
      name: `Bank: ${pot.name}`,
      expense: pot.budget,
      payment_date: paymentDate,
      bank_account_id: bankAccountId,
      category_id: pot.id,
    })),
    plans: pots.map((pot) => ({ ...pot, budget: 0 })),
  };
}
