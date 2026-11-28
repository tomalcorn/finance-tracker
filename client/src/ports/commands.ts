import type { OwnershipType } from '@/domain/entities';

/** Money moved from a personal account into the joint one, on one date. */
export type Contribution = {
  amount: number;
  fromBankAccountId: string;
  toBankAccountId: string;
  incomeSourceId: string;
  /** `YYYY-MM-DD`. */
  paymentDate: string;
};

/**
 * The signed-in user's operations that run in the database, across tables, rather than rows
 * written to one repository. Each marks what it changes in the cache as out of date.
 *
 * Every method throws `RepositoryError` on failure.
 */
export type Commands = {
  /**
   * Bring one half's subscriptions and their payments into line: book what is due, and remove
   * what no longer should be. Safe to run at any time.
   */
  reconcileSubscriptions(ownership: OwnershipType): Promise<void>;
  /**
   * Give one half whatever it is missing of its budget trackers and settings. What exists is left
   * alone, so it is safe to run at any time. Without a joint account the joint half has nothing to do.
   */
  initialiseWorkspace(ownership: OwnershipType): Promise<void>;
  /** Book a contribution in one go: a personal expense and a joint income, linked to each other. */
  contributeToJoint(contribution: Contribution): Promise<void>;
};
