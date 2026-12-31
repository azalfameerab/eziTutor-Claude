'use client';
import { ApiError, createApiClient } from '@ezitutor/api-client';
import { SessionProvider } from '@ezitutor/hooks';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { API_URL } from '@/lib/env';

const KEY = 'ezitutor.loggedIn';
/** Holds only "1", so visitors skip the login check. The token is in an httpOnly cookie. */
const store = {
  get: () => localStorage.getItem(KEY),
  set: (value: string) => localStorage.setItem(KEY, value),
  clear: () => localStorage.removeItem(KEY),
};

export function Providers({ children }: { children: ReactNode }) {
  const [api] = useState(() => createApiClient({ baseUrl: API_URL, platform: 'web', store }));
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            // Trying again only helps when the connection or server failed.
            retry: (count, e) =>
              count < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500),
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider api={api}>{children}</SessionProvider>
    </QueryClientProvider>
  );
}
