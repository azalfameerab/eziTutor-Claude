/**
 * Runs in the Vercel production build, after the code is built:
 * checks the settings, updates the database, and adds the lists to an empty database.
 */
import { spawnSync } from 'node:child_process';

/** Vercel mixes the logs of the website and the API, so a problem gets a title to search for. */
function stop(reason: string): never {
  const line = '='.repeat(60);
  console.error(
    `\n${line}\nEZITUTOR DEPLOY PROBLEM\n\n${reason}\n\nHelp: docs/vercel.md\n${line}\n`,
  );
  process.exit(1);
}

function run(command: string, args: string[]) {
  const { status, stdout, stderr } = spawnSync(command, args, { encoding: 'utf8' });
  const output = `${stdout ?? ''}${stderr ?? ''}`;
  console.log(output);
  return { ok: status === 0, output };
}

const DATABASE_HELP: Record<string, string> = {
  P1000: 'The user name or password in DATABASE_URL is wrong. Copy the full address again.',
  P1001:
    'The database in DATABASE_URL cannot be reached. It must be an online database, not localhost. On Supabase, use the "Session pooler" address.',
  P1003: 'The database named in DATABASE_URL does not exist.',
  P1013: 'DATABASE_URL is not a valid address. Special characters in the password must be encoded.',
  P3005: 'The database already has other tables. Use a new, empty database.',
  P3009: 'An earlier database update failed. Use a new, empty database, or repair this one.',
};

if (process.env.VERCEL_ENV !== 'production') {
  console.log('Not a production build: the database is not changed.');
} else {
  process.env.NODE_ENV = 'production';
  await import('../config.js').catch((e: Error) =>
    stop(`${e.message}\n\nFix these in Vercel: Settings, Environment Variables. Then redeploy.`),
  );

  const migrate = run('pnpm', ['exec', 'prisma', 'migrate', 'deploy']);
  if (!migrate.ok) {
    const code = /P\d{4}/.exec(migrate.output)?.[0] ?? '';
    stop(
      `The database could not be updated. ${code} ${DATABASE_HELP[code] ?? 'See the lines above.'}`,
    );
  }

  const { PrismaService } = await import('../common/prisma.service.js');
  const prisma = new PrismaService();
  const subjects = await prisma.subject
    .count()
    .catch((e: unknown) => stop(`The database did not answer: ${String(e)}`));
  await prisma.$disconnect();
  // Only once, so that items an admin deleted do not come back.
  if (subjects === 0 && !run('node', ['dist/scripts/seed.js', '--lists-only']).ok)
    stop('The subjects, classes and cities could not be added. See the lines above.');
}
