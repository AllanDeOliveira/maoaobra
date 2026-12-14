import { defineConfig } from 'vitest/config';

// Em process.env (e não em test.env) para valer também no globalSetup
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL:
    process.env.TEST_DATABASE_URL ?? 'postgres://maoaobra:maoaobra@localhost:5434/maoaobra_test',
  FIREBASE_PROJECT_ID: 'demo-maoaobra',
});

export default defineConfig({
  test: { globalSetup: './test/setup.ts', fileParallelism: false },
});
