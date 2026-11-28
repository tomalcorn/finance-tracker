import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { MissingProviderError } from '@/hooks/MissingProviderError';
import { useAllRows, useRepositories } from '@/hooks/repositories';

/** A read that comes back with `rows`. */
function loaded<ViewT>(name: string, rows: ViewT[]) {
  return { cacheKey: [name], rows: () => Promise.resolve(rows) };
}

/** A read that fails with `message`. */
function failing(name: string, message: string) {
  return { cacheKey: [name], rows: () => Promise.reject(new Error(message)) };
}

/** A read that never comes back. */
function loading(name: string) {
  return { cacheKey: [name], rows: () => new Promise<never>(() => {}) };
}

let queryClient: QueryClient;

beforeEach(() => {
  // No garbage collection, whose timers would outlive the test.
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useRepositories', () => {
  it('names the provider it needs when used outside one', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useRepositories())).rejects.toMatchObject({
      constructor: MissingProviderError,
      hook: 'useRepositories',
      provider: 'DataProvider',
    });
  });
});

describe('useAllRows', () => {
  it('is loading while any read is still under way', async () => {
    const { result } = await renderHook(
      () => useAllRows(loaded('accounts', [1]), loading('payments')),
      { wrapper },
    );
    await waitFor(() => expect(queryClient.getQueryState(['accounts'])?.status).toBe('success'));

    expect(result.current).toEqual({ status: 'pending', error: null, data: undefined });
  });

  it('fails with the first failed read, in the order given', async () => {
    const { result } = await renderHook(
      () =>
        useAllRows(
          loaded('accounts', [1]),
          failing('categories', 'Categories down'),
          failing('payments', 'Payments down'),
        ),
      { wrapper },
    );

    await waitFor(() => expect(result.current.error?.message).toBe('Categories down'));
  });

  it('fails even while another read is still under way', async () => {
    const { result } = await renderHook(
      () => useAllRows(loading('accounts'), failing('payments', 'Payments down')),
      { wrapper },
    );

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('gives each read’s rows, in the order given, once all are in', async () => {
    const { result } = await renderHook(
      () => useAllRows(loaded('accounts', [1, 2]), loaded('payments', ['coffee'])),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual([[1, 2], ['coffee']]));
  });
});
