import { waitUntil } from '@vercel/functions';

/**
 * Work that goes on after the response is sent. On Vercel the function is kept awake
 * until it ends. On a normal server waitUntil does nothing and the work runs as usual.
 */
export const inBackground = (work: Promise<unknown>): void => waitUntil(work);
