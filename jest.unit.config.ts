/**
 * @jest-config-loader esbuild-register
 */
import type { Config } from 'jest';

// ensure tests run in utc, like they will on cicd and on server; https://stackoverflow.com/a/56277249/15593329
process.env.TZ = 'UTC';

// ensure tests run like on local machines, so snapshots are equal on local && cicd
process.env.FORCE_COLOR = 'true';

// https://jestjs.io/docs/configuration
const config: Config = {
  verbose: true,
  testEnvironment: 'node',
  moduleFileExtensions: ['js', 'ts'],
  moduleNameMapper: {
    '^@src/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.(t|j)sx?$': '@swc/jest',
  },
  transformIgnorePatterns: [
    // here's an example of how to ignore esm module transformation, when needed
    // 'node_modules/(?!(@octokit|universal-user-agent|before-after-hook)/)',
  ],
  testMatch: [
    // note: order matters
    '**/*.test.ts',
    '!**/*.acceptance.test.ts',
    '!**/*.integration.test.ts',
    '!**/.yalc/**',
    // `.temp/` is gitignored scratch — a suite in there is not this repo's
    '!**/.temp/**',
    // 🔴 `.agent/` is the same class — linked role artifacts plus per-actor
    //    runtime scratch. `.agent/.actors/<actor>/brain/.claude/plugins/**`
    //    caches claude-code plugin marketplaces, whose own `*.test.ts` files
    //    import packages this repo lacks — so jest collected 6 such suites and
    //    all 6 died at module lookup, while every one of this repo's 521 tests
    //    passed. the integration config already carried this line; unit and
    //    acceptance had drifted without it.
    '!**/.agent/**',
  ],
  setupFilesAfterEnv: ['./jest.unit.env.ts'],

  // the pair is required: the setup stamps this run so every genTempDir dir names it,
  //    and the teardown reclaims the dirs this run stamped, pass or fail
  globalSetup: 'test-fns/autoprune.setup.jest',
  globalTeardown: 'test-fns/autoprune.teardown.jest',

  // use 50% of threads to leave headroom for other processes
  maxWorkers: '50%', // https://stackoverflow.com/questions/71287710/why-does-jest-run-faster-with-maxworkers-50
};

// eslint-disable-next-line import/no-default-export
export default config;
