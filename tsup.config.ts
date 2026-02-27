import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    cli: 'guardian/cli.ts',
    hook: 'guardian/hook.ts',
  },
  format: ['esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  bundle: true,
  shims: true,
  target: 'node20',
  platform: 'node',
});
