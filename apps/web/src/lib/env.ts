/** A test site: shows a notice and stays out of search engines. Same setting as the API. */
export const TRIAL = process.env.TRIAL_MODE === 'true';
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(
  /\/$/,
  '',
);
