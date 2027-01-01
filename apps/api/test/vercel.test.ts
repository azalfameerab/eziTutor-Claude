import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { expect, it } from 'vitest';

// Vercel does not allow require() of ESM packages such as Nest 12. Node does, so without this
// test a package that does so would only fail on the live site.
it('loads without require() of ESM', async () => {
  const addons = import.meta.resolve('@ezitutor/nest-addons');
  const code = `
    const { createZodDto, ZodResponse } = await import(${JSON.stringify(addons)});
    const { z } = await import('zod');
    ZodResponse({ type: createZodDto(z.object({})) });
    for (const name of ['common', 'core', 'platform-express', 'schedule', 'swagger'])
      await import('@nestjs/' + name);
    console.log('loaded');`;
  const { stdout } = await promisify(execFile)(process.execPath, [
    '--no-experimental-require-module',
    '--input-type=module',
    '--eval',
    code,
  ]);
  expect(stdout).toContain('loaded');
});
