/**
 * Runs in the Vercel production build, after the code is built:
 * checks the settings, updates the database, and adds the lists to an empty database.
 */
import { spawnSync } from 'node:child_process';

function run(command: string, args: string[]) {
  const { status } = spawnSync(command, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

if (process.env.VERCEL_ENV !== 'production') {
  console.log('Not a production build: the database is not changed.');
} else {
  process.env.NODE_ENV = 'production';
  try {
    await import('../config.js');
  } catch (e) {
    console.error(`\n${(e as Error).message}\n\nSee docs/vercel.md for each setting.\n`);
    process.exit(1);
  }
  run('pnpm', ['exec', 'prisma', 'migrate', 'deploy']);
  const { PrismaService } = await import('../common/prisma.service.js');
  const prisma = new PrismaService();
  const subjects = await prisma.subject.count();
  await prisma.$disconnect();
  // Only once, so that items an admin deleted do not come back.
  if (subjects === 0) run('node', ['dist/scripts/seed.js', '--lists-only']);
}
