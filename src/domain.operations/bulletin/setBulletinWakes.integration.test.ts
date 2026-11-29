import { execFileSync } from 'child_process';
import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'fs';
import { MalfunctionError } from 'helpful-errors';
import { basename, join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { getAllPhoneMailboxEntries } from '@src/.test/utils/getAllPhoneMailboxEntries';
import { asGitWorktreeDirsFromPorcelain } from '@src/access/sdks/asGitWorktreeDirsFromPorcelain';
import type { PhoneTreeClone } from '@src/domain.objects/phone/PhoneTreeClone';

import type { PhoneContext } from '../phone/PhoneContext';
import { asPhoneWakeOfRecord } from '../phone/wake/asPhoneWakeOfRecord';
import { setBulletinWakes } from './setBulletinWakes';

const POST = { slug: 'swell-alert', saidAt: 'said-at-key', author: 'bert' };

/**
 * .what = a real repo with its main checkout and one worktree
 */
const genScene = (input: {
  slug: string;
}): { mainDir: string; treeDir: string } => {
  const root = genTempDir({ slug: input.slug });
  const mainDir = join(root, 'svc-lessons');
  const treeDir = join(root, 'svc-lessons.beav.feat-book-a-lesson');
  const git = (args: string[], cwd: string) =>
    execFileSync('git', args, { cwd, stdio: 'ignore' });
  mkdirSync(mainDir, { recursive: true });
  git(['init', '--quiet', '-b', 'main'], mainDir);
  git(
    [
      '-c',
      'user.name=Test Human',
      '-c',
      'user.email=human@test.com',
      'commit',
      '--quiet',
      '--allow-empty',
      '-m',
      'init',
    ],
    mainDir,
  );
  git(['worktree', 'add', '--quiet', '-b', 'feat', treeDir], mainDir);
  // git names each tree by its real path; the temp root sits behind a symlink
  return { mainDir: realpathSync(mainDir), treeDir: realpathSync(treeDir) };
};

/**
 * .what = a context whose roster per tree is given, keyed by the tree's dir
 * .fake = the `rhx clone list` / `rhx clone say` boundary (sdkClone) alone; the repo, its
 *         worktrees, the git read, and each inbox write are real
 * .real = sdkRhachetClone.integration.test.ts drives real rhachet; skill.bulletin.acceptance runs
 *         this drop through the built package (F11)
 */
const asContext = (input: {
  rosters: Record<string, PhoneTreeClone[] | 'unreadable' | 'defect'>;
}): Pick<PhoneContext, 'groveSelf' | 'sdkClone'> => ({
  groveSelf: 'bert-laptop',
  sdkClone: {
    getAllClones: async (call: { treeDir: string }) => {
      const roster = input.rosters[call.treeDir] ?? [];
      if (roster === 'unreadable')
        throw new MalfunctionError('roster unreadable in this test', {
          treeDir: call.treeDir,
          hint: 'the test scene marks this roster unreadable',
        });
      if (roster === 'defect')
        throw new TypeError('cannot read slug of undefined');
      return roster;
    },
    say: async () => {
      throw new MalfunctionError('setBulletinWakes must never say', {
        hint: 'a wake is said by the phone daemon, never by the post',
      });
    },
  },
});

/**
 * .what = runs the wakes as if from `cwd`, with the real git worktree read
 * .why = the shipped sdk reads git in the process cwd; a test aims it at its temp repo at the
 *        test's own spawn, so no cwd override lives in src (rule.forbid.cwd-override, test pattern)
 */
const runWakes = (
  input: { cwd: string } & Parameters<typeof setBulletinWakes>[0],
  context: Pick<PhoneContext, 'groveSelf' | 'sdkClone'>,
) => {
  const { cwd, ...inputOfWakes } = input;
  return setBulletinWakes(inputOfWakes, {
    ...context,
    sdkGitWorktree: {
      getAllTreeDirs: () =>
        asGitWorktreeDirsFromPorcelain({
          porcelain: execFileSync('git', ['worktree', 'list', '--porcelain'], {
            cwd,
            encoding: 'utf8',
          }),
        }),
    },
  });
};

describe('setBulletinWakes', () => {
  given('[case1] a repo with two trees, each with a crew', () => {
    when('[t0] a post for role=director lands', () => {
      const result = useThen('it drops one wake per director', async () => {
        const { mainDir, treeDir } = genScene({ slug: 'bulletin-wakes-case1' });
        const context = asContext({
          rosters: {
            [mainDir]: [
              { serial: 'serial-a', slug: 'director', reachState: 'LIVE' },
              { serial: 'serial-b', slug: 'mechanic', reachState: 'LIVE' },
            ],
            [treeDir]: [
              { serial: 'serial-c', slug: 'director', reachState: 'DEAF' },
              { serial: 'serial-d', slug: 'foreman', reachState: 'DEAD' },
            ],
          },
        });
        const outcome = await runWakes(
          { cwd: treeDir, tag: 'role=director', post: POST },
          context,
        );
        const inMain = await getAllPhoneMailboxEntries({
          treeDir: mainDir,
          clone: 'director',
        });
        const inTree = await getAllPhoneMailboxEntries({
          treeDir,
          clone: 'director',
        });
        const toMechanic = await getAllPhoneMailboxEntries({
          treeDir: mainDir,
          clone: 'mechanic',
        });
        return { outcome, mainDir, treeDir, inMain, inTree, toMechanic };
      });

      then(
        'each director in each tree has one wake that names the post',
        () => {
          expect(result.inMain.length).toEqual(1);
          expect(result.inTree.length).toEqual(1);
          const [entry] = result.inMain;
          if (!entry)
            throw new MalfunctionError('no wake in the main checkout', {
              hint: 'setBulletinWakes must drop one wake per director',
            });
          expect(asPhoneWakeOfRecord({ record: entry.record })).toEqual(POST);
        },
      );
      then('a seat of another role has no wake', () => {
        expect(result.toMechanic.length).toEqual(0);
      });
      then(
        'both trees are named for their daemon, and no fault is seen',
        () => {
          expect(result.outcome.treeDirsToWake.sort()).toEqual(
            [result.mainDir, result.treeDir].sort(),
          );
          expect(result.outcome.woken.length).toEqual(2);
          expect(result.outcome.faults).toEqual([]);
        },
      );
    });

    when('[t1] a post for @all lands, and one roster is unreadable', () => {
      const result = useThen('it wakes what it can', async () => {
        const { mainDir, treeDir } = genScene({
          slug: 'bulletin-wakes-case1-t1',
        });
        const context = asContext({
          rosters: {
            [mainDir]: [
              { serial: 'serial-a', slug: 'director', reachState: 'LIVE' },
              { serial: 'serial-b', slug: null, reachState: 'LIVE' },
              { serial: 'serial-e', slug: 'foreman', reachState: 'DEAD' },
            ],
            [treeDir]: 'unreadable',
          },
        });
        const outcome = await runWakes(
          { cwd: mainDir, tag: '@all', post: POST },
          context,
        );
        const bySerial = await getAllPhoneMailboxEntries({
          treeDir: mainDir,
          clone: 'serial-b',
        });
        const toDead = await getAllPhoneMailboxEntries({
          treeDir: mainDir,
          clone: 'foreman',
        });
        return { outcome, bySerial, toDead };
      });

      then('every live seat is woken, a slugless one by its serial', () => {
        expect(result.outcome.woken.length).toEqual(2);
        expect(result.bySerial.length).toEqual(1);
      });
      then('a DEAD seat is skipped', () => {
        expect(result.toDead.length).toEqual(0);
      });
      then('the unreadable roster is one fault, never a throw', () => {
        expect(result.outcome.faults.length).toEqual(1);
        expect(result.outcome.faults[0]).toContain('roster unreadable');
      });
    });
  });

  given('[case2] two posts for one seat', () => {
    when('[t0] each post lands in turn', () => {
      const result = useThen('it drops one wake per post', async () => {
        const { mainDir } = genScene({ slug: 'bulletin-wakes-case2' });
        const context = asContext({
          rosters: {
            [mainDir]: [
              { serial: 'serial-a', slug: 'director', reachState: 'LIVE' },
            ],
          },
        });
        const postTide = {
          slug: 'tide-chart',
          saidAt: 'said-at-other',
          author: 'bert',
        };
        await runWakes({ cwd: mainDir, tag: '@all', post: POST }, context);
        await runWakes({ cwd: mainDir, tag: '@all', post: postTide }, context);
        const entries = await getAllPhoneMailboxEntries({
          treeDir: mainDir,
          clone: 'director',
        });
        const slugs = entries
          .flatMap((entry) => {
            const post = asPhoneWakeOfRecord({ record: entry.record });
            return post ? [post.slug] : [];
          })
          .sort();
        const uuids = new Set(entries.flatMap((entry) => [entry.record.uuid]));
        return { entries, slugs, uuids };
      });
      then('the seat has two wakes, one for each post', () => {
        expect(result.entries.length).toEqual(2);
        expect(result.slugs).toEqual(['swell-alert', 'tide-chart']);
      });
      then(
        'each wake has its own uuid, so neither overwrites the other',
        () => {
          expect(result.uuids.size).toEqual(2);
        },
      );
    });
  });

  given('[case4] a roster read that throws a defect', () => {
    when('[t0] a post for @all lands', () => {
      then('the defect halts loud, never named as a wake fault', async () => {
        const { mainDir } = genScene({ slug: 'bulletin-wakes-case4' });
        const error = await getError(
          runWakes(
            { cwd: mainDir, tag: '@all', post: POST },
            asContext({ rosters: { [mainDir]: 'defect' } }),
          ),
        );
        expect(error).toBeInstanceOf(TypeError);
      });
    });
  });

  given('[case3] a worktree whose dir is gone', () => {
    when('[t0] a post for @all lands', () => {
      const result = useThen('it skips the gone tree', async () => {
        const { mainDir, treeDir } = genScene({ slug: 'bulletin-wakes-case3' });

        // git marks a worktree whose dir was removed as prunable
        rmSync(treeDir, { recursive: true, force: true });
        const director: PhoneTreeClone = {
          serial: 'serial-d',
          slug: 'director',
          reachState: 'LIVE',
        };
        const outcome = await runWakes(
          { cwd: mainDir, tag: '@all', post: POST },
          asContext({
            rosters: { [mainDir]: [director], [treeDir]: [director] },
          }),
        );
        return { outcome, mainDir };
      });
      then('only the main checkout is woken', () => {
        expect(result.outcome.woken).toEqual([
          `director in ${basename(result.mainDir)}`,
        ]);
        expect(result.outcome.treeDirsToWake).toEqual([result.mainDir]);
      });
      then('the gone tree is no fault', () => {
        expect(result.outcome.faults).toEqual([]);
      });
    });
  });

  given("[case5] a seat whose inbox can't be written", () => {
    when('[t0] a post for @all lands', () => {
      const result = useThen('it names the seat, and goes on', async () => {
        const { mainDir, treeDir } = genScene({ slug: 'bulletin-wakes-case5' });

        // a plain file where the director's mailbox dir must go: the write fails with an errno
        const cacheDir = join(
          mainDir,
          '.agent',
          '.cache',
          'repo=bhuild',
          'role=dispatcher',
          'skill=phone.text',
        );
        mkdirSync(cacheDir, { recursive: true });
        writeFileSync(join(cacheDir, 'clone=director'), 'not a dir\n');
        const director: PhoneTreeClone = {
          serial: 'serial-d',
          slug: 'director',
          reachState: 'LIVE',
        };
        const outcome = await runWakes(
          { cwd: mainDir, tag: '@all', post: POST },
          asContext({
            rosters: { [mainDir]: [director], [treeDir]: [director] },
          }),
        );
        return { outcome, treeDir };
      });
      then('the failed write is one named fault, never a throw', () => {
        expect(result.outcome.faults.length).toEqual(1);
        expect(result.outcome.faults[0]).toContain(
          'director in svc-lessons: inbox write failed (',
        );
      });
      then('the other tree is still woken', () => {
        expect(result.outcome.woken).toEqual([
          `director in ${basename(result.treeDir)}`,
        ]);
      });
    });
  });

  given('[case6] a tree whose crew has no seat the tag reaches', () => {
    when('[t0] a post for role=director lands', () => {
      const result = useThen('it skips the tree for its daemon', async () => {
        const { mainDir, treeDir } = genScene({ slug: 'bulletin-wakes-case6' });
        const outcome = await runWakes(
          { cwd: mainDir, tag: 'role=director', post: POST },
          asContext({
            rosters: {
              [mainDir]: [
                { serial: 'serial-a', slug: 'director', reachState: 'LIVE' },
              ],
              [treeDir]: [
                { serial: 'serial-b', slug: 'mechanic', reachState: 'LIVE' },
              ],
            },
          }),
        );
        return { outcome, mainDir };
      });
      then('only the tree with a reached seat is named for its daemon', () => {
        expect(result.outcome.treeDirsToWake).toEqual([result.mainDir]);
        expect(result.outcome.faults).toEqual([]);
      });
    });
  });
});
