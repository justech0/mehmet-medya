// @ts-check
import { defineConfig } from 'astro/config';

import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  // Keep styles external so the production CSP never needs unsafe-inline.
  build: { inlineStylesheets: 'never' },
  adapter: node({
    mode: 'standalone'
  })
});
