/**
 * These packages load Nest with require(). Nest 12 is ESM only, and Vercel does not allow
 * require() of ESM. This bundles them as ESM, with Nest left outside.
 * Remove a package from here once it only uses import.
 */
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const bundled = /^(@nestjs\/throttler|@nest-lab\/throttler-storage-redis|tslib|nestjs-zod)$/;

/** Turns require('x') of an outside package into an import. */
const requireToImport = {
  name: 'require-to-import',
  setup(b) {
    b.onResolve({ filter: /^[^./]/ }, ({ path, kind, namespace }) => {
      if (bundled.test(path)) return undefined;
      if (kind === 'require-call' && namespace === 'file') return { path, namespace: 'outside' };
      return { path, external: true };
    });
    // nestjs-zod hides one require() from bundlers.
    b.onLoad({ filter: /nestjs-zod\/dist\/index\.mjs$/ }, async ({ path }) => {
      const code = await readFile(path, 'utf8');
      const hidden = '__require("@nestjs/swagger")';
      if (!code.includes(hidden)) throw new Error(`nestjs-zod changed: ${hidden} not found`);
      return { contents: code.replace(hidden, 'require("@nestjs/swagger")'), loader: 'js' };
    });
    b.onLoad({ filter: /.*/, namespace: 'outside' }, ({ path }) => ({
      contents: `export * from '${path}'; import * as all from '${path}'; export default all.default;`,
    }));
  },
};

await build({
  stdin: {
    contents: `
      export { SkipThrottle, Throttle, ThrottlerException, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
      export { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
      export { cleanupOpenApiDoc, createZodDto, ZodResponse, ZodSerializationException, ZodSerializerInterceptor, ZodValidationException, ZodValidationPipe } from 'nestjs-zod';`,
    resolveDir: import.meta.dirname,
  },
  outfile: 'dist/index.js',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  plugins: [requireToImport],
  logLevel: 'warning',
});
