import { QueryClient } from '@tanstack/react-query';
import { isAxiosError, isCancel } from 'axios';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) => failures < 1 && !isCancel(error) &&
        !(isAxiosError(error) && error.response && error.response.status < 500),
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    },
    mutations: {
      retry: 0,
    },
  },
});

export function clearAllTenantQueries(): void {
  queryClient.cancelQueries();
  queryClient.clear();
}
