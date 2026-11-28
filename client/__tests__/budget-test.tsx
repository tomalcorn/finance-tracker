import { QueryClient } from '@tanstack/react-query';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';

import type { AuthClient } from '@/auth/authClient';
import { queryCache } from '@/composition/queryCache';
import type { Services } from '@/composition/createServices';
import { ServicesFactoryProvider } from '@/composition/ServicesProvider';
import { GatewayError, type StoredRow, type TableGateway } from '@/data/gateway';
import { createUserData } from '@/data/repositories';
import { today } from '@/domain/entities';

const APP_DIR = './src/app';
const USER_ID = 'auth0|test';
const CREATED_AT = '2026-10-01T09:30:12.345678+00:00';
const EXPENSES_ID = '1a2b3c4d-0000-4000-8000-000000000001';
const ONE_OFFS_ID = '1a2b3c4d-0000-4000-8000-000000000002';
const SAVINGS_ID = '1a2b3c4d-0000-4000-8000-000000000003';
const GROCERIES_ID = '1a2b3c4d-0000-4000-8000-000000000004';

const SIGNED_IN_AUTH: AuthClient = {
  handleRedirectCallback: async () => null,
  getUser: async () => ({ sub: USER_ID, email: 'test@example.com' }),
  getIdToken: async () => 'id-token',
  login: async () => {},
  logout: async () => {},
};

const OWNED = {
  user_id: USER_ID,
  _created_at: CREATED_AT,
  ownership_type: 'personal',
  joint_account_id: null,
};

/** A `categories_view` row, its computed columns filled in for a category with no payments. */
function viewRow(row: StoredRow): StoredRow {
  const budget = Number(row.budget ?? 0);
  return {
    accrual: 'monthly',
    cost: 0,
    starting_balance: 0,
    ...row,
    _created_at: CREATED_AT,
    accrued: 0,
    remaining: budget,
    progress: 0,
    split: 0,
  };
}

/** A table whose writes fail, to test what a screen does then. */
let failingTable: string | null;

/** A database in memory. A write to `categories` is mirrored into `categories_view`. */
function memoryGateway(tables: Record<string, StoredRow[]>): TableGateway {
  function store(table: string, rows: StoredRow[]) {
    const stored = tables[table] ?? [];
    for (const row of rows) {
      const index = stored.findIndex((existing) => existing.id === row.id);
      stored.splice(index === -1 ? stored.length : index, 1, { ...row, _created_at: CREATED_AT });
    }
    tables[table] = stored;
  }

  return {
    async select(source, eq) {
      return (tables[source] ?? []).filter((row) =>
        Object.entries(eq).every(([column, value]) => row[column] === value),
      );
    },
    async upsert(table, rows) {
      if (table === failingTable) throw new GatewayError('network down');
      store(table, rows as StoredRow[]);
      if (table === 'categories') store('categories_view', (rows as StoredRow[]).map(viewRow));
    },
    async delete(table, ids) {
      const keep = (row: StoredRow) => !ids.includes(row.id as string);
      tables[table] = (tables[table] ?? []).filter(keep);
      if (table === 'categories')
        tables.categories_view = (tables.categories_view ?? []).filter(keep);
    },
    async call() {},
  };
}

let tables: Record<string, StoredRow[]>;

function renderAt(initialUrl: string) {
  const create = (): Services => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const gateway = memoryGateway(tables);
    const cache = queryCache(queryClient);
    return {
      auth: SIGNED_IN_AUTH,
      queryClient,
      userData: (userId) => createUserData({ userId, gateway, cache }),
    };
  };
  return renderRouter(APP_DIR, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => (
      <ServicesFactoryProvider create={create}>{children}</ServicesFactoryProvider>
    ),
  });
}

beforeEach(() => {
  failingTable = null;
  tables = {
    categories_view: [
      viewRow({ ...OWNED, id: EXPENSES_ID, name: 'Expenses', parent_id: null, budget: 1200 }),
      viewRow({ ...OWNED, id: ONE_OFFS_ID, name: 'One-offs', parent_id: null, budget: 300 }),
      viewRow({ ...OWNED, id: SAVINGS_ID, name: 'Savings', parent_id: null, budget: 500 }),
      viewRow({
        ...OWNED,
        id: GROCERIES_ID,
        name: 'Groceries',
        parent_id: EXPENSES_ID,
        budget: 400,
      }),
    ],
    income_sources_view: [
      {
        ...OWNED,
        id: '2b3c4d5e-0000-4000-8000-000000000001',
        name: 'Salary',
        budget_tracker_ids: [EXPENSES_ID],
        current_month: 2500,
        income_roll_up_period: 'current_month',
      },
    ],
  };
});

describe('budget overview', () => {
  it('shows the income being split', async () => {
    await renderAt('/personal');

    expect(await screen.findByText('Unallocated £500.00')).toBeOnTheScreen();
  });

  it('lists the trackers, with what each has left', async () => {
    await renderAt('/personal');

    expect(await screen.findByText('£1,200.00 left')).toBeOnTheScreen();
  });

  it('opens a tracker’s detail', async () => {
    await renderAt('/personal');

    await fireEvent.press(await screen.findByRole('button', { name: 'Expenses' }));

    expect(await screen.findByRole('button', { name: 'Groceries' })).toBeOnTheScreen();
  });
});

describe('income split', () => {
  it('opens from the overview', async () => {
    await renderAt('/personal');

    await fireEvent.press(await screen.findByRole('button', { name: 'Income split' }));

    expect(await screen.findByText('Monthly budgets')).toBeOnTheScreen();
  });

  it('shows what is unallocated in the ring', async () => {
    await renderAt('/personal/allocation');

    expect(await screen.findByText('unallocated')).toBeOnTheScreen();
  });

  it('follows a budget as it is typed', async () => {
    await renderAt('/personal/allocation');

    await fireEvent.changeText(await screen.findByLabelText('Savings budget'), '1500');

    expect(await screen.findByText('over-allocated')).toBeOnTheScreen();
  });

  it('saves the budgets that changed', async () => {
    await renderAt('/personal/allocation');
    await fireEvent.changeText(await screen.findByLabelText('Savings budget'), '600');

    await fireEvent.press(screen.getByRole('button', { name: 'Save budgets' }));
    await screen.findByText('Budgets saved');

    expect(tables.categories).toEqual([expect.objectContaining({ id: SAVINGS_ID, budget: 600 })]);
  });

  it('won’t save until a budget changes', async () => {
    await renderAt('/personal/allocation');

    expect(await screen.findByRole('button', { name: 'Save budgets' })).toBeDisabled();
  });
});

describe('tracker detail', () => {
  it('adds a subcategory', async () => {
    await renderAt(`/personal/tracker/${EXPENSES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add a subcategory' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Transport');
    await fireEvent.changeText(screen.getByLabelText('Monthly budget'), '150');

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Transport' })).toBeOnTheScreen();
  });

  it('files a new subcategory under its tracker', async () => {
    await renderAt(`/personal/tracker/${EXPENSES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add a subcategory' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Transport');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await screen.findByRole('button', { name: 'Transport' });

    expect(tables.categories).toEqual([
      expect.objectContaining({ name: 'Transport', parent_id: EXPENSES_ID, accrual: 'monthly' }),
    ]);
  });

  it('adds pots to One-offs, accruing across months', async () => {
    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Add a pot' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Bike');
    await fireEvent.changeText(screen.getByLabelText('Cost'), '600');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await screen.findByRole('button', { name: 'Bike' });

    expect(tables.categories).toEqual([
      expect.objectContaining({ name: 'Bike', cost: 600, accrual: 'multi_month' }),
    ]);
  });

  it('changes the tracker’s budget', async () => {
    await renderAt(`/personal/tracker/${EXPENSES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Change budget' }));
    await fireEvent.changeText(screen.getByLabelText('Monthly budget'), '1300');

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('£1,300.00 budget')).toBeOnTheScreen();
  });

  it('offers no subcategories on a tracker that is one pot', async () => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await screen.findByRole('button', { name: 'Change budget' });

    expect(screen.queryByRole('button', { name: 'Add a subcategory' })).not.toBeOnTheScreen();
  });
});

/** A stored expense booked to a category. */
function expense(id: string, name: string, amount: number, date: string, categoryId: string) {
  return {
    ...OWNED,
    id,
    name,
    payment_date: date,
    payment_type: 'expense',
    expense: amount,
    income: 0,
    checked: false,
    bank_account_id: '3c4d5e6f-0000-4000-8000-000000000001',
    category_id: categoryId,
    income_source_id: null,
    subscription_id: null,
    linked_payment_id: null,
  };
}

describe('subcategory', () => {
  it('lists this month’s payments booked to it', async () => {
    tables.payments = [
      expense('4d5e6f70-0000-4000-8000-000000000001', 'Tesco', 46.2, today(), GROCERIES_ID),
      expense('4d5e6f70-0000-4000-8000-000000000002', 'Aldi', 30, '2020-01-15', GROCERIES_ID),
      expense('4d5e6f70-0000-4000-8000-000000000003', 'Bus', 2, today(), EXPENSES_ID),
    ];
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await screen.findByText('Tesco');

    expect(screen.queryByText('Aldi')).not.toBeOnTheScreen();
  });

  it('is opened from its tracker', async () => {
    await renderAt(`/personal/tracker/${EXPENSES_ID}`);

    await fireEvent.press(await screen.findByRole('button', { name: 'Groceries' }));

    expect(await screen.findByText('No payments this month.')).toBeOnTheScreen();
  });

  it('changes its budget in place', async () => {
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Budget £400.00, edit' }));
    await fireEvent.changeText(screen.getByLabelText('Budget'), '450');

    await fireEvent(screen.getByLabelText('Budget'), 'submitEditing');

    expect(await screen.findByRole('button', { name: 'Budget £450.00, edit' })).toBeOnTheScreen();
  });

  it('saves nothing on Escape', async () => {
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Budget £400.00, edit' }));
    const input = screen.getByLabelText('Budget');
    await fireEvent.changeText(input, '999');

    await fireEvent(input, 'keyPress', { nativeEvent: { key: 'Escape' } });
    await fireEvent(input, 'blur');

    expect(tables.categories).toBeUndefined();
  });

  it('won’t save an amount that isn’t one', async () => {
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Budget £400.00, edit' }));
    await fireEvent.changeText(screen.getByLabelText('Budget'), '-5');

    await fireEvent(screen.getByLabelText('Budget'), 'submitEditing');

    expect(screen.getByText('Enter an amount of 0 or more.')).toBeOnTheScreen();
  });

  it('is renamed from Edit', async () => {
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Food shop');

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Food shop' })).toBeOnTheScreen();
  });

  it('is deleted once confirmed', async () => {
    await renderAt(`/personal/category/${GROCERIES_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText(/No subcategories yet/)).toBeOnTheScreen();
  });
});

describe('pots', () => {
  it('change their plan in place', async () => {
    tables.categories_view?.push(
      viewRow({
        ...OWNED,
        id: '1a2b3c4d-0000-4000-8000-000000000007',
        name: 'Sofa',
        parent_id: ONE_OFFS_ID,
        accrual: 'multi_month',
        budget: 0,
        cost: 800,
      }),
    );
    await renderAt('/personal/category/1a2b3c4d-0000-4000-8000-000000000007');
    await fireEvent.press(await screen.findByRole('button', { name: 'Planned £0.00, edit' }));
    await fireEvent.changeText(screen.getByLabelText('Planned'), '75');
    await fireEvent(screen.getByLabelText('Planned'), 'submitEditing');
    await screen.findByRole('button', { name: 'Planned £75.00, edit' });

    expect(tables.categories).toEqual([
      expect.objectContaining({ name: 'Sofa', budget: 75, cost: 800 }),
    ]);
  });

  it('shows a pot saved beyond its cost as saved, not overspent', async () => {
    tables.categories_view?.push({
      ...viewRow({
        ...OWNED,
        id: '1a2b3c4d-0000-4000-8000-000000000005',
        name: 'Trainers',
        parent_id: ONE_OFFS_ID,
        accrual: 'multi_month',
        budget: 0,
        cost: 100,
      }),
      accrued: 120,
      remaining: -20,
      progress: 120,
    });

    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);

    expect(await screen.findByText('Saved, £20.00 extra')).toBeOnTheScreen();
  });
});

const SALARY_ID = '2b3c4d5e-0000-4000-8000-000000000001';
const BANK_ACCOUNT_ID = '3c4d5e6f-0000-4000-8000-000000000001';

/** A stored income from the salary. */
function income(id: string, name: string, amount: number, date: string) {
  return {
    ...expense(id, name, 0, date, EXPENSES_ID),
    payment_type: 'income',
    income: amount,
    category_id: null,
    income_source_id: SALARY_ID,
  };
}

describe('income sources', () => {
  it('are listed on the income split', async () => {
    await renderAt('/personal/allocation');

    expect(await screen.findByText('Funds Expenses')).toBeOnTheScreen();
  });

  it('are added with the trackers they fund', async () => {
    await renderAt('/personal/allocation');
    await fireEvent.press(await screen.findByRole('button', { name: 'Add an income source' }));
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Freelance');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Savings' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Freelance added');

    expect(tables.income_sources).toEqual([
      expect.objectContaining({ name: 'Freelance', budget_tracker_ids: [SAVINGS_ID] }),
    ]);
  });

  it('open on the month’s payments from them', async () => {
    tables.payments = [income('4d5e6f70-0000-4000-8000-000000000009', 'Payday', 2500, today())];

    await renderAt(`/personal/income/${SALARY_ID}`);

    expect(await screen.findByText('Payday')).toBeOnTheScreen();
  });

  it('can be deleted when nothing is booked to them', async () => {
    await renderAt(`/personal/income/${SALARY_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit' }));

    expect(await screen.findByRole('button', { name: 'Delete' })).toBeOnTheScreen();
  });

  it('can’t be deleted while payments are booked to them', async () => {
    tables.payments = [
      income('4d5e6f70-0000-4000-8000-000000000009', 'Payday', 2500, '2020-01-31'),
    ];
    await renderAt(`/personal/income/${SALARY_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Edit' }));

    expect(
      await screen.findByText('It can’t be deleted while payments are booked to it.'),
    ).toBeOnTheScreen();
  });
});

describe('bank it', () => {
  const BIKE_ID = '1a2b3c4d-0000-4000-8000-000000000006';

  beforeEach(() => {
    tables.categories_view?.push(
      viewRow({
        ...OWNED,
        id: BIKE_ID,
        name: 'Bike',
        parent_id: ONE_OFFS_ID,
        accrual: 'multi_month',
        budget: 50,
        cost: 600,
      }),
    );
    tables.bank_accounts_view = [
      { ...OWNED, id: BANK_ACCOUNT_ID, name: 'Current', starting_balance: 0, current_balance: 0 },
    ];
  });

  it('pays the planned amount into each chosen pot', async () => {
    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bank it' }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Bank £50.00' }));
    await screen.findByText('£50.00 banked');

    expect(tables.payments).toEqual([
      expect.objectContaining({
        name: 'Bank: Bike',
        expense: 50,
        category_id: BIKE_ID,
        bank_account_id: BANK_ACCOUNT_ID,
      }),
    ]);
  });

  it('clears the plan of each pot it banks', async () => {
    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bank it' }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Bank £50.00' }));
    await screen.findByText('£50.00 banked');

    expect(tables.categories).toEqual([expect.objectContaining({ id: BIKE_ID, budget: 0 })]);
  });

  it('says the pots were banked when their plans could not be cleared', async () => {
    failingTable = 'categories';
    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bank it' }));

    await fireEvent.press(await screen.findByRole('button', { name: 'Bank £50.00' }));

    expect(
      await screen.findByText(
        '£50.00 banked, but the plans couldn’t be cleared: Writing categories failed: network down',
      ),
    ).toBeOnTheScreen();
  });

  it('banks nothing once every pot is unticked', async () => {
    await renderAt(`/personal/tracker/${ONE_OFFS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Bank it' }));

    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Bike' }));

    expect(screen.getByRole('button', { name: 'Bank' })).toBeDisabled();
  });
});

describe('savings deposits and withdrawals', () => {
  beforeEach(() => {
    tables.bank_accounts_view = [
      { ...OWNED, id: BANK_ACCOUNT_ID, name: 'Current', starting_balance: 0, current_balance: 0 },
    ];
  });

  it('deposits into savings from the chosen account', async () => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Deposit' }));
    await fireEvent.changeText(screen.getByLabelText('Amount'), '50');

    await fireEvent.press(screen.getByRole('button', { name: 'Deposit £50.00' }));
    await screen.findByText('£50.00 deposited');

    expect(tables.payments).toEqual([
      expect.objectContaining({
        name: 'Savings deposit',
        expense: 50,
        category_id: SAVINGS_ID,
        bank_account_id: BANK_ACCOUNT_ID,
      }),
    ]);
  });

  it('withdraws from savings as a negative payment', async () => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Withdraw' }));
    await fireEvent.changeText(screen.getByLabelText('Amount'), '30');

    await fireEvent.press(screen.getByRole('button', { name: 'Withdraw £30.00' }));
    await screen.findByText('£30.00 withdrawn');

    expect(tables.payments).toEqual([
      expect.objectContaining({
        name: 'Savings withdrawal',
        expense: -30,
        category_id: SAVINGS_ID,
      }),
    ]);
  });

  it('names the payment as typed', async () => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Deposit' }));
    await fireEvent.changeText(screen.getByLabelText('Amount'), '50');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Bonus');

    await fireEvent.press(screen.getByRole('button', { name: 'Deposit £50.00' }));
    await screen.findByText('£50.00 deposited');

    expect(tables.payments).toEqual([expect.objectContaining({ name: 'Bonus' })]);
  });

  it.each(['0', '-20'])('won’t move an amount of %s', async (amount) => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Deposit' }));

    await fireEvent.changeText(screen.getByLabelText('Amount'), amount);

    expect(screen.getByText('Enter an amount above zero.')).toBeOnTheScreen();
  });

  it('won’t move an amount that isn’t a number', async () => {
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);
    await fireEvent.press(await screen.findByRole('button', { name: 'Deposit' }));

    await fireEvent.changeText(screen.getByLabelText('Amount'), 'lots');

    expect(screen.getByText('Enter an amount in pounds, e.g. 12.50.')).toBeOnTheScreen();
  });

  it('asks for a bank account first when there is none', async () => {
    tables.bank_accounts_view = [];
    await renderAt(`/personal/tracker/${SAVINGS_ID}`);

    await fireEvent.press(await screen.findByRole('button', { name: 'Deposit' }));

    expect(await screen.findByText('You need a bank account to deposit from.')).toBeOnTheScreen();
  });

  it('offers no deposits on other trackers', async () => {
    await renderAt(`/personal/tracker/${EXPENSES_ID}`);
    await screen.findByRole('button', { name: 'Change budget' });

    expect(screen.queryByRole('button', { name: 'Deposit' })).not.toBeOnTheScreen();
  });
});
