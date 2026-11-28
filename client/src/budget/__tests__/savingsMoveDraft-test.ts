import {
  savingsMoveDraftErrors,
  savingsMoveDraftOf,
  savingsMoveOf,
  savingsMoveRow,
  type SavingsMove,
  type SavingsMoveDraft,
} from '@/budget/savingsMoveDraft';
import type { CategoryView } from '@/domain/readModels';

const CURRENT = { value: 'current', label: 'Current' };
const EVERYDAY = { value: 'everyday', label: 'Everyday' };

function draft(overrides: Partial<SavingsMoveDraft> = {}): SavingsMoveDraft {
  return {
    amount: '50',
    bankAccountId: 'current',
    date: '2026-11-01',
    name: '',
    ...overrides,
  };
}

describe('savingsMoveDraftOf', () => {
  it('starts on the date given', () => {
    expect(savingsMoveDraftOf('2026-11-01', [CURRENT]).date).toBe('2026-11-01');
  });

  it('chooses the first account', () => {
    expect(savingsMoveDraftOf('2026-11-01', [CURRENT, EVERYDAY]).bankAccountId).toBe('current');
  });

  it('chooses no account when there is none', () => {
    expect(savingsMoveDraftOf('2026-11-01', []).bankAccountId).toBeNull();
  });
});

describe('savingsMoveDraftErrors', () => {
  it('finds nothing wrong with a complete draft', () => {
    expect(savingsMoveDraftErrors(draft())).toEqual({});
  });

  it('finds nothing wrong with an amount not typed yet', () => {
    expect(savingsMoveDraftErrors(draft({ amount: '' }))).toEqual({});
  });

  it.each([
    ['an amount that isn’t one', { amount: 'lots' }, 'amount'],
    ['a zero amount', { amount: '0' }, 'amount'],
    ['a negative amount', { amount: '-20' }, 'amount'],
    ['no account', { bankAccountId: null }, 'bankAccountId'],
    ['a date that isn’t one', { date: '2026-13-01' }, 'date'],
  ])('flags %s', (_case, overrides, field) => {
    expect(Object.keys(savingsMoveDraftErrors(draft(overrides)))).toEqual([field]);
  });
});

describe('savingsMoveOf', () => {
  it('reads a valid draft', () => {
    expect(savingsMoveOf(draft({ amount: '£1,200.50', name: 'Bonus' }), 'deposit')).toEqual({
      direction: 'deposit',
      amount: 1200.5,
      bankAccountId: 'current',
      paymentDate: '2026-11-01',
      name: 'Bonus',
    });
  });

  it('trims the name typed', () => {
    expect(savingsMoveOf(draft({ name: '  Bonus  ' }), 'deposit')?.name).toBe('Bonus');
  });

  it.each([
    ['deposit', 'Savings deposit'],
    ['withdraw', 'Savings withdrawal'],
  ] as const)('names a %s with no name typed %p', (direction, name) => {
    expect(savingsMoveOf(draft({ name: '   ' }), direction)?.name).toBe(name);
  });

  it('gives nothing before an amount is typed', () => {
    expect(savingsMoveOf(draft({ amount: '' }), 'deposit')).toBeNull();
  });

  it('gives nothing for a draft with a problem', () => {
    expect(savingsMoveOf(draft({ amount: '-20' }), 'withdraw')).toBeNull();
  });
});

describe('savingsMoveRow', () => {
  const BANK_ACCOUNT_ID = '0c4e7a2d-1b5f-4e8a-a3c6-9d2f8b1e4a07';
  const SAVINGS: CategoryView = {
    id: '1a2b3c4d-0000-4000-8000-000000000003',
    user_id: 'auth0|65f0c2a1b3d4e5f6a7b8c9d0',
    name: 'Savings',
    _created_at: '2026-10-01T09:30:12.345678+00:00',
    ownership_type: 'personal',
    joint_account_id: null,
    parent_id: null,
    accrual: 'monthly',
    budget: 500,
    cost: 0,
    starting_balance: 0,
    accrued: 0,
    remaining: 500,
    progress: 0,
    split: 0,
  };
  const DEPOSIT: SavingsMove = {
    direction: 'deposit',
    amount: 50,
    bankAccountId: BANK_ACCOUNT_ID,
    paymentDate: '2026-11-01',
    name: 'Savings deposit',
  };

  it('books a deposit as an expense to savings, from the chosen account', () => {
    expect(savingsMoveRow(SAVINGS, DEPOSIT)).toEqual({
      payment_type: 'expense',
      name: 'Savings deposit',
      expense: 50,
      payment_date: '2026-11-01',
      bank_account_id: BANK_ACCOUNT_ID,
      category_id: SAVINGS.id,
    });
  });

  it('books a withdrawal as a negative expense to savings', () => {
    const row = savingsMoveRow(SAVINGS, { ...DEPOSIT, direction: 'withdraw' });

    expect(row.expense).toBe(-50);
  });

  it('dates the payment as asked', () => {
    const row = savingsMoveRow(SAVINGS, { ...DEPOSIT, paymentDate: '2026-10-31' });

    expect(row.payment_date).toBe('2026-10-31');
  });

  it('names the payment as asked', () => {
    const row = savingsMoveRow(SAVINGS, { ...DEPOSIT, name: 'Rainy day' });

    expect(row.name).toBe('Rainy day');
  });
});
