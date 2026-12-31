/**
 * Builds packages/* for Vercel. Vercel may build the website and the API at the same time,
 * and both need these packages, so the second one waits instead of writing the same files.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const id = process.env.VERCEL_DEPLOYMENT_ID;
const lock = join(tmpdir(), `ezitutor-shared-${id ?? 'local'}.lock`);
const done = join(tmpdir(), `ezitutor-shared-${id}.done`);

const giveUp = Date.now() + 5 * 60_000;
for (;;) {
  try {
    mkdirSync(lock);
    break;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    if (Date.now() > giveUp)
      throw new Error(`Waited too long. Delete ${lock} and try again.`, { cause: e });
    await sleep(300);
  }
}
try {
  if (id && existsSync(done)) {
    console.log('Shared packages are already built.');
  } else {
    const { status } = spawnSync(
      'pnpm',
      ['exec', 'turbo', 'run', 'build', '--filter=./packages/*'],
      {
        cwd: fileURLToPath(new URL('..', import.meta.url)),
        stdio: 'inherit',
      },
    );
    if (status === 0) writeFileSync(done, '');
    else {
      console.error(
        'EZITUTOR DEPLOY PROBLEM: the shared packages did not build. See the lines above.',
      );
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(lock, { recursive: true, force: true });
}
