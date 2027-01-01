import { spawnSync } from 'child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'fs';
import { ConstraintError } from 'helpful-errors';
import { join } from 'path';
import { genTempDir, getError, given, then, useThen, when } from 'test-fns';

import { genSdkPhoneGrove } from './sdkPhoneGrove';

const GROVE = 'grove-sandpine-v20260901';
const TREE = 'svc-lessons.beav.feat-book-a-lesson';

/**
 * .what = the login shells a peer grove may run the remote command under
 * .why = ssh hands the command to the grove's login shell. zsh refuses a line whose glob matches
 *        naught (nomatch); bash leaves it literal. the lookup must answer the same under both
 */
const SHELLS = [
  { name: 'zsh', run: 'zsh -f -c' },
  { name: 'bash', run: 'bash -c' },
] as const;

/**
 * .what = fails loud when a shell the clamp needs is absent on this host
 * .why = a clamp that skips on an absent shell proves naught; the fix is to install it
 */
const assertShellPresent = (input: { name: string }): void => {
  const probe = spawnSync(input.name, ['-c', 'true']);
  if (probe.status === 0) return;
  throw new ConstraintError(`${input.name} is required for this clamp`, {
    hint: `install ${input.name} on this host (e.g. apt-get install -y ${input.name})`,
  });
};

/**
 * .what = a stand-in grove: a git root, a grove registry, a stand-in ssh bin, and a stand-in node
 * .why = the stand-in ssh bin runs the remote command under the named shell on a fixture root, as
 *        a real grove's login shell would; the stand-in node answers with the dir the command cd'd
 *        into, so the lookup is proven apart from the inbox it hands off to
 */
const genGroveScene = (input: {
  slug: string;
  shell: (typeof SHELLS)[number];
  treeDirs: { rel: string; git: 'file' | 'dir' }[];
}) => {
  const base = genTempDir({ slug: input.slug });
  const gitRoot = join(base, 'git');
  const forestDir = join(base, 'forest');
  const binDir = join(base, 'bin');
  mkdirSync(gitRoot, { recursive: true });
  mkdirSync(join(forestDir, 'groves'), { recursive: true });
  mkdirSync(binDir, { recursive: true });

  // the trees on the grove: a worktree carries a .git file, a main checkout a .git dir
  for (const treeDir of input.treeDirs) {
    const dir = join(gitRoot, treeDir.rel);
    mkdirSync(dir, { recursive: true });
    if (treeDir.git === 'dir') mkdirSync(join(dir, '.git'));
    if (treeDir.git === 'file')
      writeFileSync(join(dir, '.git'), 'gitdir: /dev/null\n');
  }

  // the grove registry names the alias the stand-in ssh bin is called with
  writeFileSync(
    join(forestDir, 'groves', `${GROVE}.json`),
    JSON.stringify({ name: GROVE, sshAlias: GROVE }),
  );

  // the stand-in node answers with the dir it runs in and the verb it was handed
  const nodeBin = join(binDir, 'node');
  writeFileSync(
    nodeBin,
    [
      '#!/usr/bin/env bash',
      'cat > /dev/null',
      'printf \'{"outcome":"QUEUED","dir":"%s","verb":"%s"}\\n\' "$PWD" "${@: -1}"',
    ].join('\n'),
  );
  chmodSync(nodeBin, 0o755);

  // the stand-in ssh bin: $1 is the alias, $2 the remote command, run under the grove's shell
  const sshBin = join(binDir, 'ssh');
  writeFileSync(
    sshBin,
    [
      '#!/usr/bin/env bash',
      `export PATH="${binDir}:$PATH"`,
      `export PHONE_GIT_ROOT="${gitRoot}"`,
      'unset CREWWORK_GIT_ROOT',
      `exec ${input.shell.run} "$2"`,
    ].join('\n'),
  );
  chmodSync(sshBin, 0o755);

  return { gitRoot, sdk: genSdkPhoneGrove({ sshBin, forestDir }) };
};

describe('sdkPhoneGrove', () => {
  SHELLS.forEach((shell) => {
    given(`[case1] a grove whose login shell is ${shell.name}`, () => {
      beforeAll(() => assertShellPresent({ name: shell.name }));

      when('[t0] the tree is a worktree at <org>/_worktrees/<tree>', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-worktree`,
            shell,
            treeDirs: [
              { rel: `sandpine/_worktrees/${TREE}`, git: 'file' },
              { rel: 'sandpine/svc-lessons', git: 'dir' },
            ],
          });
          const answer = await scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'put',
            payload: {},
          });
          return { answer, scene };
        });

        then('it runs the inbox in that tree', () => {
          expect(result.answer).toEqual({
            outcome: 'QUEUED',
            dir: join(result.scene.gitRoot, 'sandpine', '_worktrees', TREE),
            verb: 'put',
          });
        });
      });

      when('[t1] the tree is a mirror at <org>/_mirrors/<tree>', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-mirror`,
            shell,
            treeDirs: [{ rel: `sandpine/_mirrors/${TREE}`, git: 'dir' }],
          });
          const answer = await scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'del',
            payload: {},
          });
          return { answer, scene };
        });

        then('it runs the inbox in that tree', () => {
          expect(result.answer).toEqual({
            outcome: 'QUEUED',
            dir: join(result.scene.gitRoot, 'sandpine', '_mirrors', TREE),
            verb: 'del',
          });
        });
      });

      when('[t2] the tree is a main checkout at <org>/<tree>', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-checkout`,
            shell,
            treeDirs: [{ rel: `sandpine/${TREE}`, git: 'dir' }],
          });
          const answer = await scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'set',
            payload: {},
          });
          return { answer, scene };
        });

        then('it runs the inbox in that tree', () => {
          expect(result.answer).toEqual({
            outcome: 'QUEUED',
            dir: join(result.scene.gitRoot, 'sandpine', TREE),
            verb: 'set',
          });
        });
      });

      when('[t3] no tree of that name is on the grove', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-absent`,
            shell,
            treeDirs: [{ rel: 'sandpine/svc-lessons', git: 'dir' }],
          });
          return scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'put',
            payload: {},
          });
        });

        then('it answers NO_TREE, never a shell error', () => {
          expect(result).toEqual({ outcome: 'NO_TREE' });
        });
      });

      when('[t4] two dirs answer to the tree name', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-twice`,
            shell,
            treeDirs: [
              { rel: `sandpine/_worktrees/${TREE}`, git: 'file' },
              { rel: `sandpine-archive/${TREE}`, git: 'dir' },
            ],
          });
          return scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'put',
            payload: {},
          });
        });

        then('it answers TWO_TREES, never a guess', () => {
          expect(result).toEqual({ outcome: 'TWO_TREES' });
        });
      });

      when('[t5] a dir of the tree name holds no .git', () => {
        const result = useThen('the call answers', async () => {
          const scene = genGroveScene({
            slug: `sdk-phone-grove-${shell.name}-bare`,
            shell,
            treeDirs: [],
          });
          mkdirSync(join(scene.gitRoot, 'sandpine', '_worktrees', TREE), {
            recursive: true,
          });
          return scene.sdk.call({
            grove: GROVE,
            tree: TREE,
            verb: 'put',
            payload: {},
          });
        });

        then('it answers NO_TREE', () => {
          expect(result).toEqual({ outcome: 'NO_TREE' });
        });
      });
    });
  });

  given('[case2] a tree name that could break the remote command', () => {
    when('[t0] the call is made', () => {
      then('it is refused before any ssh', async () => {
        const sdk = genSdkPhoneGrove({
          sshBin: '/bin/false',
          forestDir: genTempDir({ slug: 'sdk-phone-grove-badname' }),
        });
        const error = await getError(
          sdk.call({
            grove: GROVE,
            tree: 'x; rm -rf ~',
            verb: 'put',
            payload: {},
          }),
        );
        expect(error).toBeInstanceOf(ConstraintError);
        expect(error.message).toContain('tree name is not a plain name');
      });
    });
  });
});
