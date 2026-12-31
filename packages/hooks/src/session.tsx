'use client';
import type { ApiClient } from '@ezitutor/api-client';
import type { Me } from '@ezitutor/contracts';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface Session {
  api: ApiClient;
  /** 'loading' until we know whether someone is logged in. */
  status: 'loading' | 'guest' | 'user';
  user: Me | null;
  /** Call after login, register or any change to the user. */
  setUser: (user: Me) => void;
  logout: (everywhere?: boolean) => Promise<void>;
}
const Context = createContext<Session | null>(null);

/** Place inside QueryClientProvider. Works the same in Next.js and React Native. */
export function SessionProvider({ api, children }: { api: ApiClient; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUserState] = useState<Me | null>(null);
  const [status, setStatus] = useState<Session['status']>('loading');

  const setUser = useCallback((next: Me) => {
    setUserState(next);
    setStatus('user');
  }, []);
  const clear = useCallback(() => {
    setUserState(null);
    setStatus('guest');
    // The next person on this device must not see cached private data.
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    const stop = api.session.onEnd(clear);
    api.session.restore().then(
      (me) => {
        if (!active) return;
        if (me) setUser(me);
        else setStatus((s) => (s === 'loading' ? 'guest' : s));
      },
      () => active && setStatus((s) => (s === 'loading' ? 'guest' : s)),
    );
    return () => {
      active = false;
      stop();
    };
  }, [api, clear, setUser]);

  const logout = useCallback(
    async (everywhere = false) => {
      try {
        await api.auth.logout(everywhere);
      } finally {
        clear();
      }
    },
    [api, clear],
  );

  const value = useMemo(
    () => ({ api, status, user, setUser, logout }),
    [api, status, user, setUser, logout],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession(): Session {
  const value = useContext(Context);
  if (!value) throw new Error('useSession needs a SessionProvider above it');
  return value;
}
export const useApi = () => useSession().api;
