import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { genTempDir } from 'test-fns';

const REPO = 'sandpine/svc-lessons';
const BRANCH = 'beav/feat-lesson-reminders';
const ROUTE = '.behavior/v2026_12_01.feat-lesson-reminders';

/**
 * .what = a crew's tree, on disk: a clone on its branch, a route one stone in, and an open pull
 * .why = a roadmap moves only when a tree it names moves, so a test of that move needs a tree;
 *        this one is read with real git and no network
 * .note = `gh` is a shim that answers the pull list alone, and git reads github.com from the
 *         clones dir, so no call leaves this host
 */
export const genCrewTreeOnDisk = (input: {
  slug: string;
}): {
  tree: { repo: string; branch: string };
  clones: string;
  bin: string;
  env: Record<string, string>;
} => {
  const clones = genTempDir({ slug: `${input.slug}-clones` });
  const clone = path.join(clones, REPO);
  fs.mkdirSync(path.join(clone, ROUTE, '.route'), { recursive: true });

  // a route of three stones, with the first passed
  for (const stone of ['1.vision', '4.1.roadmap', '5.1.execution'])
    fs.writeFileSync(path.join(clone, ROUTE, `${stone}.stone`), `${stone}\n`);
  fs.writeFileSync(
    path.join(clone, ROUTE, '.route', 'passage.jsonl'),
    `${JSON.stringify({ stone: '1.vision', status: 'passed' })}\n`,
  );

  // the clone, on the crew's branch, and its `.git` where a read of github.com lands
  const git = (args: string[]) =>
    execFileSync('git', ['-C', clone, ...args], { stdio: 'pipe' });
  git(['init', '--quiet']);
  git(['checkout', '--quiet', '-B', BRANCH]);
  git(['add', '--all']);
  git([
    ...['-c', 'user.name=Test Human', '-c', 'user.email=human@example.com'],
    ...['commit', '--quiet', '--no-verify', '-m', 'lesson reminders'],
  ]);
  fs.symlinkSync(path.join(clone, '.git'), `${clone}.git`);

  // the pull the crew opened
  const bin = genTempDir({ slug: `${input.slug}-bin` });
  const pulls = path.join(bin, 'pulls.json');
  fs.writeFileSync(
    pulls,
    JSON.stringify([
      {
        number: 42,
        url: `https://github.com/${REPO}/pull/42`,
        state: 'OPEN',
        isDraft: false,
        reviewDecision: '',
        statusCheckRollup: [],
        createdAt: '2026-12-04',
        headRefName: BRANCH,
        headRefOid: 'c0a57a1c0a57a1c0a57a1c0a57a1c0a57a1c0a57',
      },
    ]),
  );
  fs.writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash\nif [[ "$1" == "pr" ]]; then cat '${pulls}'; fi\nexit 0\n`,
    { mode: 0o755 },
  );

  return {
    tree: { repo: REPO, branch: BRANCH },
    clones,
    bin,
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      GIT_TERMINAL_PROMPT: '0',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.file://${clones}/.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/',
    },
  };
};
