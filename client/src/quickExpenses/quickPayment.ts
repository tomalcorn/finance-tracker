import type { RawRow } from '@/domain/entities';
import type { QuickButtonView } from '@/domain/readModels';

/** The payment fields a tap may fill in over a button's preset. */
export type PaymentOverrides = {
  name?: string;
  expense?: number | null;
  bank_account_id?: string | null;
  category_id?: string | null;
};

/**
 * The name a button presets for its payment. Only a `log` button falls back to its label: it has
 * no form to be told a name in. A `prompt` button that presets none is asking to be given one.
 */
export function presetName(button: QuickButtonView): string {
  if (button.payment_name) return button.payment_name;
  return button.mode === 'log' ? button.name : '';
}

/** The payment row a button fills in by itself: complete for `log`, with gaps for `prompt`. */
export function presetPayment(button: QuickButtonView): Required<PaymentOverrides> {
  return {
    name: presetName(button),
    expense: button.expense,
    bank_account_id: button.bank_account_id,
    category_id: button.category_id,
  };
}

/** What a payment still lacks, in words, for the fields a payment cannot be written without. */
export function missingFields(payment: PaymentOverrides): string[] {
  const missing: string[] = [];
  if (!payment.name) missing.push('a name');
  if (payment.expense === null || payment.expense === undefined) missing.push('an amount');
  if (!payment.bank_account_id) missing.push('a bank account');
  return missing;
}

/**
 * The expense a quick button logs on `paymentDate`: its preset, with what a `prompt` button's
 * form collected laid over it as `overrides`.
 */
export function quickPaymentRow(
  button: QuickButtonView,
  overrides: PaymentOverrides,
  paymentDate: string,
): RawRow {
  return {
    ...presetPayment(button),
    ...overrides,
    payment_type: 'expense',
    payment_date: paymentDate,
  };
}
