// Only this explicit test server uses the alias. Production has no mock/auth switch.
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url));
const runtime = fileURLToPath(new URL('../../src/server/runtime', import.meta.url));
export default defineConfig({
  root, output: 'server', adapter: node({ mode: 'standalone' }),
  srcDir: fileURLToPath(new URL('../../src/', import.meta.url)),
  publicDir: fileURLToPath(new URL('../../public/', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../../.cache/browser-astro/', import.meta.url)),
  vite: { plugins: [{ name: 'f4-memory-runtime', enforce: 'pre', resolveId(source, importer) {
    if (importer && source.startsWith('.') && resolve(dirname(importer), source).replace(/\.ts$/, '') === runtime) {
      return fileURLToPath(new URL('./runtime.ts', import.meta.url));
    }
  } }] },
});
