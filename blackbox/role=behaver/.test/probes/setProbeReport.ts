import * as fs from 'fs';
import * as path from 'path';

import { genTestGitRepo } from '../../../.test/infra';
import { findsertBhrainConsumerTemplate } from '../skill.init.behavior.guards.journey';

/**
 * .what = makes the template and one scene through the real paths, then reports where
 * .why = the clamp asserts the reported dirs are absent after the child run exits; the
 *        live-at-report flags prove the dirs ever existed, so an absent dir is a
 *        reclaim and never a probe that made naught
 *
 * .mock = the `pnpm install` step of the template build, and only that step
 * .why = the clamp proves the dir lifecycle, never the install; a real install costs ~35s
 *        unloaded and a registry call, and the install is not what leaks
 * .real = the journey suites run the real install on every acceptance run; the slot,
 *         claim, scene, and reclaim here are real too
 */
export const setProbeReport = (input: {
  name: string;
  reportDir: string;
}): void => {
  const template = findsertBhrainConsumerTemplate(
    {},
    {
      install: ({ repoDir }) =>
        fs.writeFileSync(path.join(repoDir, 'stub-installed'), 'stub'),
    },
  );
  const { repoDir: scene } = genTestGitRepo({ prefix: 'probe-scene-' });
  fs.writeFileSync(
    path.join(input.reportDir, `${input.name}.json`),
    JSON.stringify({
      template,
      scene,
      templateLiveAtReport: fs.existsSync(
        path.join(template, 'stub-installed'),
      ),
      sceneLiveAtReport: fs.existsSync(path.join(scene, '.git')),
    }),
  );
};
