import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const session = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  expiresIn: 900,
  user: { id: 'u' },
});

function setup(platform: 'mobile' | 'web', answer: (path: string, init: RequestInit) => Response) {
  let saved: string | null = null;
  const fetchFn = vi.fn(async (url: string, init: RequestInit) =>
    answer(url.replace('http://api', ''), init),
  );
  const client = createApiClient({
    baseUrl: 'http://api',
    platform,
    fetch: fetchFn as unknown as typeof fetch,
    store: { get: () => saved, set: (v) => void (saved = v), clear: () => void (saved = null) },
  });
  const calls = (path: string) => fetchFn.mock.calls.filter(([u]) => u.endsWith(path));
  return { client, calls, saved: () => saved };
}
const auth = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

describe('api client', () => {
  it('refreshes once for many failed calls, then repeats them', async () => {
    const { client, calls, saved } = setup('mobile', (path, init) => {
      if (path === '/auth/login') return json(200, session(1));
      if (path === '/auth/refresh') return json(200, session(2));
      return auth(init) === 'Bearer access-2' ? json(200, { ok: true }) : json(401, {});
    });
    await client.auth.login({ identifier: 'a@b.pk', password: 'x' });
    await Promise.all([client.me.get(), client.me.get(), client.parent.settings()]);
    expect(calls('/auth/refresh')).toHaveLength(1);
    expect(saved()).toBe('refresh-2');
  });

  it('ends the session when refresh is refused, but not when offline', async () => {
    let offline = true;
    const { client, saved } = setup('mobile', (path) => {
      if (path === '/auth/login') return json(200, session(1));
      if (path === '/auth/refresh' && offline) throw new TypeError('offline');
      return json(401, { code: 'UNAUTHENTICATED', message: 'no' });
    });
    const ended = vi.fn();
    client.session.onEnd(ended);
    await client.auth.login({ identifier: 'a@b.pk', password: 'x' });
    await expect(client.me.get()).rejects.toMatchObject({ code: 'NETWORK' });
    expect(saved()).toBe('refresh-1');
    offline = false;
    await expect(client.me.get()).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(saved()).toBeNull();
    expect(ended).toHaveBeenCalledOnce();
  });

  it('never stores a real token on web, and skips refresh for visitors', async () => {
    const { client, calls, saved } = setup('web', () => json(200, session(1)));
    expect(await client.session.restore()).toBeNull();
    expect(calls('/auth/refresh')).toHaveLength(0);
    await client.auth.login({ identifier: 'a@b.pk', password: 'x' });
    expect(saved()).toBe('1');
  });
});
