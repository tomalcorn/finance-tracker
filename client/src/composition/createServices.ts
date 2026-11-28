import { QueryClient } from '@tanstack/react-query';

import type { AuthClient } from '@/auth/authClient';
import { createAuthClient } from '@/auth/createAuthClient';
import { queryCache } from '@/composition/queryCache';
import { loadConfig } from '@/config';
import { supabaseGateway } from '@/data/gateway';
import { createUserData, type UserData } from '@/data/repositories';
import { createSupabase } from '@/data/supabase';
import { InvalidRowError, NoJointAccountError } from '@/ports/errors';

/** The app's outbound dependencies, built once per page load. */
export type Services = {
  auth: AuthClient;
  /** Caches every read made by screens. */
  queryClient: QueryClient;
  /** The signed-in user's repositories and commands: the same objects on every call for the same user. */
  userData(userId: string): UserData;
};

/** Retry a failed read unless it would only fail the same way again. */
function shouldRetry(failureCount: number, error: Error): boolean {
  return (
    !(error instanceof InvalidRowError || error instanceof NoJointAccountError) && failureCount < 3
  );
}

/**
 * Build the real services from the bundled configuration.
 *
 * @throws {ConfigError} when the configuration is incomplete.
 */
export function createServices(): Services {
  const config = loadConfig();
  const auth = createAuthClient(config);
  const gateway = supabaseGateway(createSupabase(config, () => auth.getIdToken()));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });
  const cache = queryCache(queryClient);
  const dataByUser = new Map<string, UserData>();
  return {
    auth,
    queryClient,
    userData(userId) {
      let data = dataByUser.get(userId);
      if (!data) {
        data = createUserData({ userId, gateway, cache });
        dataByUser.set(userId, data);
      }
      return data;
    },
  };
}
