export const WORKERS = 3;

/** Test files empty their database, so each worker has its own and the name must say "test". */
export function databaseUrl(worker: number | string) {
  const url = new URL(
    process.env.TEST_DATABASE_URL ?? 'postgresql://ezitutor:ezitutor@localhost:5432/ezitutor_test',
  );
  if (!url.pathname.includes('test'))
    throw new Error('TEST_DATABASE_URL must be a database with "test" in its name');
  url.pathname += `_${worker}`;
  return url.toString();
}
