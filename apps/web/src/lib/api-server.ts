import 'server-only';
import { ApiError, createApiClient } from '@ezitutor/api-client';
import { cache } from 'react';
import { API_URL, SITE_URL } from './env';

/** API_SERVICE_URL is the private address that Vercel gives (see vercel.json). */
const { API_INTERNAL_URL, API_SERVICE_URL } = process.env;
const baseUrl =
  API_INTERNAL_URL ||
  (API_SERVICE_URL && new URL('/api/v1', API_SERVICE_URL).href) ||
  new URL(API_URL, SITE_URL).href;

const client = (seconds: number) =>
  createApiClient({
    baseUrl,
    platform: 'server',
    internalKey: process.env.INTERNAL_API_KEY,
    fetch: (url, init) => fetch(url, { ...init, next: { revalidate: seconds } }),
  });

/** Public data only. Answers are reused for a short time, so hidden profiles disappear quickly. */
export const publicApi = client(30);
export const listsApi = client(300);

export const getTutor = cache(async (slug: string) => {
  try {
    return await publicApi.tutors.bySlug(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
});

/** Gives a fallback instead of failing, for parts a page can live without. */
export const orElse = <T>(promise: Promise<T>, fallback: T) =>
  promise.catch((e: unknown) => {
    console.error('Optional data did not load:', e);
    return fallback;
  });
