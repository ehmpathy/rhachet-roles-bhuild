import { ConstraintError } from 'helpful-errors';
import { getError, given, then, useBeforeAll, when } from 'test-fns';

import { execSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getShipVerdict } from './getShipVerdict';

/**
 * .what = the github reads of the ship judges, run against the real github
 * .why = a stand-in `gh` proves only that the code reads the flags it passes. each case here reads
 *        the real service, so a drift in a field or an answer of github fails a run
 *
 * .note = every read only reads: no pull, issue, or comment is written
 * .note = a run with no token fails loud, as every real-github test of this repo does; cicd has the
 *         token by the keyrack, so the proof of these cases is its run
 */

/** the public demo repo, whose issue #1 stands */
const DEMO_REPO = 'ehmpathy/rhachet-roles-bhuild-demo';

/** this repo, whose pull #601 was approved and merged */
const THIS_REPO = 'ehmpathy/rhachet-roles-bhuild';

const asVerdictText = (verdict: { reason: string; lines: string[] }): string =>
  [verdict.reason, ...verdict.lines].join('\n');

/** the token `gh` reads: GH_TOKEN, from the test keyrack; absent fails loud */
const setTokenOfGh = (): (() => void) => {
  const token = process.env.EHMPATH_BEAVER_GITHUB_TOKEN;
  if (!token)
    throw new ConstraintError(
      'EHMPATH_BEAVER_GITHUB_TOKEN is required for this test; unlock it: rhx keyrack unlock --owner ehmpath --env test',
    );
  const before = process.env.GH_TOKEN;
  process.env.GH_TOKEN = token;
  return () => {
    if (before === undefined) delete process.env.GH_TOKEN;
    else process.env.GH_TOKEN = before;
  };
};

/** a temp repo whose remote names a github repo, with a route that has a `.cascades/` dir */
const genRepoOfGithub = (input: {
  github: string;
}): { repo: string; route: string } => {
  const repo = mkdtempSync(join(tmpdir(), 'ship-github-'));
  execSync('git init -q', { cwd: repo });
  execSync('git config user.email a@example.com', { cwd: repo });
  execSync('git config user.name a', { cwd: repo });
  execSync(`git remote add origin https://github.com/${input.github}.git`, {
    cwd: repo,
  });
  mkdirSync(join(repo, 'node_modules'));
  symlinkSync(
    join(process.cwd(), 'node_modules', 'rhachet-roles-bhrain'),
    join(repo, 'node_modules', 'rhachet-roles-bhrain'),
  );
  const route = join(repo, '.behavior', 'v2026_01_01.sample');
  mkdirSync(join(route, '.cascades'), { recursive: true });
  return { repo, route };
};

const asCascadeText = (input: { repo: string; task: string }): string =>
  [
    '---',
    'from: self',
    `repo: ${input.repo}`,
    `task: ${input.task}`,
    '---',
    '# the lesson reminder sends twice',
    '',
    'where: the reminder job',
  ].join('\n');

describe('getShipVerdict, against the real github', () => {
  given('[case1] a cascade whose task is an issue of the demo repo', () => {
    const scene = useBeforeAll(async () => {
      const restore = setTokenOfGh();
      const made = genRepoOfGithub({ github: DEMO_REPO });
      return {
        ...made,
        cleanup: () => {
          restore();
          rmSync(made.repo, { recursive: true, force: true });
        },
      };
    });
    afterAll(() => scene.cleanup());

    when('[t0] the task is an issue that stands', () => {
      then('dispatched? passes', async () => {
        writeFileSync(
          join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
          asCascadeText({ repo: DEMO_REPO, task: `${DEMO_REPO}#1` }),
        );
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(true);
      });
    });

    when('[t1] the task is an issue that github has no record of', () => {
      then('dispatched? reads it as not found, or not visible', async () => {
        writeFileSync(
          join(scene.route, '.cascades', 'CL001-reminder-twice.md'),
          asCascadeText({ repo: DEMO_REPO, task: `${DEMO_REPO}#999999999` }),
        );
        const verdict = await getShipVerdict({
          mechanism: 'dispatched?',
          readQueue: () => false,
          ...scene,
        });
        expect(verdict.passed).toEqual(false);
        expect(asVerdictText(verdict)).toContain(
          'not found, or not visible to',
        );
      });
    });
  });

  given('[case2] a merged pull of this repo that was approved', () => {
    const scene = useBeforeAll(async () => {
      const restore = setTokenOfGh();
      const made = genRepoOfGithub({ github: THIS_REPO });
      return {
        ...made,
        cleanup: () => {
          restore();
          rmSync(made.repo, { recursive: true, force: true });
        },
      };
    });
    afterAll(() => scene.cleanup());

    when('[t0] pull-approved? reads its real reviews', () => {
      then('it passes, and the reason opens with approved by', async () => {
        const verdict = await getShipVerdict({
          mechanism: 'pull-approved?',
          readQueue: () => false,
          ...scene,
          readPull: () => ({ number: 601, body: '' }),
        });
        expect(verdict.passed).toEqual(true);
        expect(verdict.reason).toMatch(/^approved by /);
      });
    });
  });

  given('[case3] a branch that has no pull, and a call owed', () => {
    const scene = useBeforeAll(async () => {
      const restore = setTokenOfGh();
      const made = genRepoOfGithub({ github: THIS_REPO });
      execSync('git checkout -q -b ship-test-branch-with-no-pull', {
        cwd: made.repo,
      });
      mkdirSync(join(made.route, '.fulcrums'));
      writeFileSync(
        join(
          made.route,
          '.fulcrums',
          'inventory.of=fulcrums.case=F012-reminder.md',
        ),
        '---\nrework: clean\nrevoke: one-way\nconfidence: 95%\nverdict: null\n---\n# send the reminder twice\n',
      );
      return {
        ...made,
        cleanup: () => {
          restore();
          rmSync(made.repo, { recursive: true, force: true });
        },
      };
    });
    afterAll(() => scene.cleanup());

    when('[t0] flagged? reads the pull of the branch', () => {
      then(
        'it reads no pull found for this branch, from the real gh',
        async () => {
          const error = await getError(() =>
            getShipVerdict({
              mechanism: 'flagged?',
              readQueue: () => false,
              ...scene,
            }),
          );
          expect(error).toBeInstanceOf(ConstraintError);
          expect((error as Error).message).toContain(
            'no pull found for this branch',
          );
        },
      );
    });
  });
});
