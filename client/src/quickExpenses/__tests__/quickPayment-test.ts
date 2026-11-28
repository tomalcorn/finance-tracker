import type { QuickButtonView } from '@/domain/readModels';
import { missingFields, presetPayment, quickPaymentRow } from '@/quickExpenses/quickPayment';

const BANK_ACCOUNT_ID = '0c4e7a2d-1b5f-4e8a-a3c6-9d2f8b1e4a07';
const OTHER_BANK_ACCOUNT_ID = '7e1a4c2b-9d3f-4a6e-8b5c-2f1d7a9e3b04';

const LOG_BUTTON: QuickButtonView = {
  id: '5f2b1c9e-8d3a-4b6f-9e1d-2c7a4b8e6f01',
  user_id: 'auth0|65f0c2a1b3d4e5f6a7b8c9d0',
  name: 'Coffee',
  _created_at: '2026-10-01T09:30:12.345678+00:00',
  ownership_type: 'personal',
  joint_account_id: null,
  mode: 'log',
  payment_name: null,
  expense: 3.4,
  bank_account_id: BANK_ACCOUNT_ID,
  category_id: null,
  icon: '☕',
  display_order: 0,
};

const PROMPT_BUTTON: QuickButtonView = {
  ...LOG_BUTTON,
  name: 'Groceries',
  mode: 'prompt',
  expense: null,
};

describe('quickPaymentRow', () => {
  it('writes a log button’s preset as an expense on the date given', () => {
    expect(quickPaymentRow(LOG_BUTTON, {}, '2026-11-01')).toEqual({
      payment_type: 'expense',
      name: 'Coffee',
      expense: 3.4,
      bank_account_id: BANK_ACCOUNT_ID,
      category_id: null,
      payment_date: '2026-11-01',
    });
  });

  it('prefers the preset payment name over the button’s', () => {
    const row = quickPaymentRow({ ...LOG_BUTTON, payment_name: 'Pret' }, {}, '2026-11-01');

    expect(row.name).toBe('Pret');
  });

  it('logs a negative amount, for money coming back', () => {
    const row = quickPaymentRow({ ...LOG_BUTTON, expense: -2.5 }, {}, '2026-11-01');

    expect(row.expense).toBe(-2.5);
  });

  it('lays what the form filled in over the preset', () => {
    const row = quickPaymentRow(
      PROMPT_BUTTON,
      { name: 'Tesco', expense: 46.2, bank_account_id: OTHER_BANK_ACCOUNT_ID },
      '2026-11-01',
    );

    expect(row).toMatchObject({
      name: 'Tesco',
      expense: 46.2,
      bank_account_id: OTHER_BANK_ACCOUNT_ID,
    });
  });
});

describe('missingFields', () => {
  it('names what a prompt button leaves out', () => {
    expect(missingFields(presetPayment(PROMPT_BUTTON))).toEqual(['a name', 'an amount']);
  });

  it('does not borrow a prompt button’s label as the payment name', () => {
    expect(missingFields({ ...presetPayment(PROMPT_BUTTON), expense: 12 })).toEqual(['a name']);
  });

  it('finds nothing missing from a log button’s preset', () => {
    expect(missingFields(presetPayment(LOG_BUTTON))).toEqual([]);
  });

  it('asks for a bank account when there is none', () => {
    expect(missingFields({ name: 'Coffee', expense: 3.4, bank_account_id: null })).toEqual([
      'a bank account',
    ]);
  });
});
