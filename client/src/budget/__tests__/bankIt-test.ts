import { bankItRows } from '@/budget/bankIt';
import type { CategoryView } from '@/domain/readModels';

const BANK_ACCOUNT_ID = '0c4e7a2d-1b5f-4e8a-a3c6-9d2f8b1e4a07';

const BIKE: CategoryView = {
  id: '1a2b3c4d-0000-4000-8000-000000000006',
  user_id: 'auth0|65f0c2a1b3d4e5f6a7b8c9d0',
  name: 'Bike',
  _created_at: '2026-10-01T09:30:12.345678+00:00',
  ownership_type: 'personal',
  joint_account_id: null,
  parent_id: '1a2b3c4d-0000-4000-8000-000000000002',
  accrual: 'multi_month',
  budget: 50,
  cost: 600,
  starting_balance: 0,
  accrued: 0,
  remaining: 600,
  progress: 0,
  split: 0,
};

const HOLIDAY: CategoryView = {
  ...BIKE,
  id: '1a2b3c4d-0000-4000-8000-000000000007',
  name: 'Holiday',
  budget: 120,
};

describe('bankItRows', () => {
  it('pays each pot’s plan into it, from the chosen account', () => {
    const { payments } = bankItRows([BIKE, HOLIDAY], BANK_ACCOUNT_ID, '2026-11-01');

    expect(payments).toEqual([
      {
        payment_type: 'expense',
        name: 'Bank: Bike',
        expense: 50,
        payment_date: '2026-11-01',
        bank_account_id: BANK_ACCOUNT_ID,
        category_id: BIKE.id,
      },
      {
        payment_type: 'expense',
        name: 'Bank: Holiday',
        expense: 120,
        payment_date: '2026-11-01',
        bank_account_id: BANK_ACCOUNT_ID,
        category_id: HOLIDAY.id,
      },
    ]);
  });

  it('dates the payments as asked', () => {
    const { payments } = bankItRows([BIKE], BANK_ACCOUNT_ID, '2026-10-31');

    expect(payments[0]?.payment_date).toBe('2026-10-31');
  });

  it('clears the plan of each pot it banks, keeping the rest of the pot', () => {
    const { plans } = bankItRows([BIKE], BANK_ACCOUNT_ID, '2026-11-01');

    expect(plans).toEqual([{ ...BIKE, budget: 0 }]);
  });

  it('touches only the pots it is given', () => {
    const { plans } = bankItRows([HOLIDAY], BANK_ACCOUNT_ID, '2026-11-01');

    expect(plans.map((plan) => plan.id)).toEqual([HOLIDAY.id]);
  });
});
