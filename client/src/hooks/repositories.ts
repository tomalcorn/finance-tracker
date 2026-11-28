import { useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import type { OwnershipType } from '@/domain/entities';
import { MissingProviderError } from '@/hooks/MissingProviderError';
import type { Commands } from '@/ports/commands';
import type { Repositories } from '@/ports/repositories';
import type { Repository } from '@/ports/repository';

/** Holds the signed-in user's repositories. Filled in by composition's `DataProvider`. */
export const RepositoriesContext = createContext<Repositories | null>(null);

/**
 * The signed-in user's repositories.
 *
 * @throws {MissingProviderError} when called outside a `DataProvider`.
 */
export function useRepositories(): Repositories {
  const repositories = useContext(RepositoriesContext);
  if (!repositories) {
    throw new MissingProviderError('useRepositories', 'DataProvider');
  }
  return repositories;
}

/** Holds the signed-in user's commands. Filled in by composition's `DataProvider`. */
export const CommandsContext = createContext<Commands | null>(null);

/**
 * The signed-in user's commands.
 *
 * @throws {MissingProviderError} when called outside a `DataProvider`.
 */
export function useCommands(): Commands {
  const commands = useContext(CommandsContext);
  if (!commands) {
    throw new MissingProviderError('useCommands', 'DataProvider');
  }
  return commands;
}

/** How long a reconciliation or setup holds, rechecked when the app next comes back into focus after. */
const RECONCILED_FOR_MS = 60 * 60 * 1000;

/**
 * Reconcile both halves' subscriptions, at most once an hour however many screens ask. Without a
 * joint account the joint half has nothing to do.
 */
function reconciliationOptions(userId: string, commands: Commands) {
  return {
    queryKey: [userId, 'reconciliation'],
    queryFn: async () => {
      await commands.reconcileSubscriptions('personal');
      await commands.reconcileSubscriptions('joint');
      return null;
    },
    staleTime: RECONCILED_FOR_MS,
  };
}

/**
 * Set up one half's workspace, at most once an hour however many screens ask. Each half has its own
 * query, so a failure on the joint side can't block the personal one.
 */
function workspaceSetupOptions(userId: string, commands: Commands, ownership: OwnershipType) {
  return {
    queryKey: [userId, 'workspaceSetup', ownership],
    queryFn: async () => {
      await commands.initialiseWorkspace(ownership);
      return null;
    },
    staleTime: RECONCILED_FOR_MS,
  };
}

/** The outcome of setting up one half's workspace, for a screen to show if it failed. */
export function useWorkspaceSetup(ownership: OwnershipType): UseQueryResult<null> {
  return useQuery(workspaceSetupOptions(useRepositories().userId, useCommands(), ownership));
}

/** Keep both halves set up, without re-rendering when that finishes. */
export function useKeepWorkspaceSetUp(): void {
  const { userId } = useRepositories();
  const commands = useCommands();
  useQuery({ ...workspaceSetupOptions(userId, commands, 'personal'), notifyOnChangeProps: [] });
  useQuery({ ...workspaceSetupOptions(userId, commands, 'joint'), notifyOnChangeProps: [] });
}

/** The outcome of reconciling subscriptions, for a screen to show if it failed. */
export function useReconciliation(): UseQueryResult<null> {
  return useQuery(reconciliationOptions(useRepositories().userId, useCommands()));
}

/** Keep subscriptions reconciled, without re-rendering when that finishes. */
export function useKeepReconciled(): void {
  useQuery({
    ...reconciliationOptions(useRepositories().userId, useCommands()),
    notifyOnChangeProps: [],
  });
}

/** What rows are read from: any repository. */
type RowSource<ViewT> = Pick<Repository<object, ViewT>, 'cacheKey' | 'rows'>;

function rowsOptions<ViewT>(source: RowSource<ViewT>) {
  return { queryKey: source.cacheKey, queryFn: () => source.rows() };
}

/** A repository's rows, cached, and fetched again whenever made out of date by a write. */
export function useRows<ViewT>(repository: RowSource<ViewT>): UseQueryResult<ViewT[]> {
  return useQuery(rowsOptions(repository));
}

/**
 * Several repositories' rows read as one: failed if any read failed, loading until every one is in,
 * then each repository's rows in the order the repositories were given.
 */
export type AllRows<Data extends readonly unknown[]> =
  | { status: 'pending'; error: null; data: undefined }
  | { status: 'error'; error: Error; data: undefined }
  | { status: 'success'; error: null; data: Data };

type RowsOfEach<Sources extends readonly RowSource<unknown>[]> = {
  -readonly [K in keyof Sources]: Sources[K] extends RowSource<infer ViewT> ? ViewT[] : never;
};

function allRows(results: UseQueryResult<unknown[]>[]): AllRows<unknown[][]> {
  const error = results.find((result) => result.error)?.error;
  if (error) return { status: 'error', error, data: undefined };
  const data: unknown[][] = [];
  for (const result of results) {
    if (!result.isSuccess) return { status: 'pending', error: null, data: undefined };
    data.push(result.data);
  }
  return { status: 'success', error: null, data };
}

/**
 * Each repository's rows, as `useRows` reads them, with one status for them all. The first read to
 * fail, in the order given, is the error.
 */
export function useAllRows<Sources extends readonly RowSource<unknown>[]>(
  ...sources: Sources
): AllRows<RowsOfEach<Sources>> {
  return useQueries({ queries: sources.map(rowsOptions), combine: allRows }) as AllRows<
    RowsOfEach<Sources>
  >;
}
