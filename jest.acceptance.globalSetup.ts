import { genTempDir } from 'test-fns';
import setupAutoprune from 'test-fns/autoprune.setup.jest';

// relative, never `@src`: jest loads a globalSetup outside its module mapper
import { BHRAIN_CONSUMER_SLOT_ENV_KEY } from './blackbox/.test/infra/bhrainConsumerSlot';

/**
 * .what = the acceptance globalSetup — stamps this run, then mints the template slot
 * .why = the slot is made by `genTempDir` under this run's stamp, so the run's own
 *        autoprune teardown removes it, pass or fail; no outside sweep, no dist-keyed
 *        dir that no later run ever reuses
 *
 * .note = jest passes a globalSetup no list of the suites in scope, so the slot is
 *         minted empty on every run; the first journey worker to need it builds the
 *         template inside it. an empty slot costs naught
 *
 * .note = workers inherit the env this sets, since it runs in the main process
 *         before the first fork
 */
// biome-ignore lint/style/noDefaultExport: jest globalSetup api requires default export
export default async (
  globalConfig: Parameters<typeof setupAutoprune>[0],
): Promise<void> => {
  // stamp this run, then arm the teardown beside it
  await setupAutoprune(globalConfig);

  // mint the slot under that stamp, and hand it to every worker
  // .note = deliberate mutation: env is the one channel from this main process to the forked workers
  process.env[BHRAIN_CONSUMER_SLOT_ENV_KEY] = genTempDir({
    slug: 'bhrain-consumer',
  });
};
