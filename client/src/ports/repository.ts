import type { RawRow } from '@/domain/entities';

/** Identifies one cached read: what a screen's query is keyed by. */
export type CacheKey = readonly string[];

/** One entity per row: a tuple for a tuple of rows, so `const [one] = await put([row])` is typed. */
export type EntitiesFor<Rows extends readonly RawRow[], EntityT> = {
  -readonly [K in keyof Rows]: EntityT;
};

/**
 * Reads and writes one aggregate, in one ownership mode, for the signed-in user.
 *
 * Reads return view rows (`ViewT`), with the view's computed columns. Writes
 * take raw rows and validate each into an entity (`EntityT`) before anything is
 * written. To change a stored row, merge the change into its view row and `put`
 * that: a view row carries every writable column, and `put` drops the computed
 * ones.
 *
 * Every method throws `RepositoryError` on failure.
 */
export interface Repository<EntityT, ViewT> {
  /** The key this repository's `rows()` are cached under. */
  readonly cacheKey: CacheKey;

  /** Every row visible to the user in this repository's ownership mode. */
  rows(): Promise<ViewT[]>;

  /**
   * Complete raw rows with this repository's owner and ownership, validate
   * them into entities, then insert or update each by id and mark every cached
   * read affected by the write as out of date. The ownership fields always come
   * from the repository, never from the row. If any row fails, nothing is
   * written. An empty list does nothing.
   *
   * @returns The entities written: one per row, in the same order.
   * @throws {InvalidRowError} when a row fails its entity's rules.
   * @throws {NoJointAccountError} when a joint repository's user has no joint account.
   */
  put<const Rows extends readonly RawRow[]>(rows: Rows): Promise<EntitiesFor<Rows, EntityT>>;

  /** Delete the rows with these ids, then invalidate what that changes. An empty list does nothing. */
  delete(ids: readonly string[]): Promise<void>;
}
