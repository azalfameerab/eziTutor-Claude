import type { ApiErrorBody, AuthResult, ErrorCode } from '@ezitutor/contracts';

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | 'NETWORK',
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Keeps the session between visits.
 * Mobile: secure storage (for example expo-secure-store) that holds the refresh token.
 * Web: localStorage that only holds "1". The real token is in an httpOnly cookie.
 */
export interface SessionStore {
  get(): string | null | Promise<string | null>;
  set(value: string): void | Promise<void>;
  clear(): void | Promise<void>;
}

export interface ApiClientOptions {
  /** For example https://api.example.com/api/v1 */
  baseUrl: string;
  platform: 'web' | 'mobile' | 'server';
  store?: SessionStore;
  /** Lets the website's server skip per-address limits. Never set this in a browser or app. */
  internalKey?: string;
  fetch?: typeof fetch;
}

type Query = Record<string, string | number | boolean | null | undefined>;
export interface RequestOptions {
  query?: Query;
  body?: unknown;
  /** Do not send a token or try to refresh. */
  anonymous?: boolean;
}

export class Http {
  private accessToken: string | null = null;
  private expiresAt = 0;
  private refreshing: Promise<AuthResult | null> | null = null;
  private readonly endListeners = new Set<() => void>();
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: ApiClientOptions) {
    this.fetchFn = options.fetch ?? ((...args) => fetch(...args));
  }

  /** Runs when the server says the session is over. Returns a function that stops listening. */
  onSessionEnd(listener: () => void): () => void {
    this.endListeners.add(listener);
    return () => this.endListeners.delete(listener);
  }

  async startSession(result: AuthResult): Promise<AuthResult> {
    this.accessToken = result.accessToken;
    // Refresh a little early, so a request never leaves with a token about to expire.
    this.expiresAt = Date.now() + (result.expiresIn - 30) * 1000;
    if (this.options.platform === 'web') await this.options.store?.set('1');
    else if (result.refreshToken) await this.options.store?.set(result.refreshToken);
    return result;
  }

  async endSession(): Promise<void> {
    const had = this.accessToken !== null;
    this.accessToken = null;
    await this.options.store?.clear();
    if (had) this.endListeners.forEach((l) => l());
  }

  /** Gets a new access token. Many callers at once share one request. Null = not logged in. */
  refresh(): Promise<AuthResult | null> {
    this.refreshing ??= this.doRefresh().finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  private async doRefresh(): Promise<AuthResult | null> {
    const saved = await this.options.store?.get();
    if (!saved) return null;
    try {
      const body = this.options.platform === 'web' ? {} : { refreshToken: saved };
      const result = await this.send<AuthResult>('POST', '/auth/refresh', {
        body,
        anonymous: true,
      });
      return await this.startSession(result);
    } catch (e) {
      // Only a clear "no" ends the session. A lost connection must not log people out.
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await this.endSession();
        return null;
      }
      throw e;
    }
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    if (options.anonymous || this.options.platform === 'server')
      return this.send<T>(method, path, options);
    if (this.accessToken && Date.now() > this.expiresAt) await this.refresh();
    try {
      return await this.send<T>(method, path, options);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) throw e;
      if (!(await this.refresh())) throw e;
      return this.send<T>(method, path, options);
    }
  }

  private async send<T>(method: string, path: string, options: RequestOptions): Promise<T> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(options.query ?? {}))
      if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    const qs = query.size ? `?${query}` : '';
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.options.platform === 'web') headers['X-Client'] = 'web';
    if (this.options.internalKey) headers['X-Internal-Key'] = this.options.internalKey;
    if (this.accessToken && !options.anonymous)
      headers.Authorization = `Bearer ${this.accessToken}`;

    let res: Response;
    try {
      res = await this.fetchFn(`${this.options.baseUrl}${path}${qs}`, {
        method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        ...(this.options.platform === 'web' && { credentials: 'include' as const }),
      });
    } catch {
      throw new ApiError('NETWORK', 0, 'Could not reach the server');
    }
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const err = data as ApiErrorBody | null;
      throw new ApiError(
        err?.code ?? 'INTERNAL',
        res.status,
        err?.message ?? 'Something went wrong',
        err?.fields,
        err?.details,
      );
    }
    return data as T;
  }
}
