/**
 * .what = clamps `refs.freeze`, the repo-local skill that freezes a ref tree
 *         shipped to ~/.rhx/refs into a dir inside this repo
 *
 * .why  = a route cites the frozen tree as evidence of what it built from, so
 *         every guarantee in the skill's header is load-central: the source
 *         bound, the destination bound, the drift refusal, the per-file
 *         re-hash, and the manifest. a hash or write that fails must halt,
 *         never report a verified freeze
 *
 * .how  = hermetic. each case gets a temp HOME (whose `.rhx/refs/` holds the
 *         fixture tree, a dotdir included) and a temp git repo as cwd, both
 *         from test-fns `genTempDir`, so this repo-level suite reaches into no
 *         domain's own test fixtures. jest collects no suite under `.agent/`,
 *         so the suite lives here
 */
import { spawnSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'fs';
import { dirname, join } from 'path';
import { genTempDir, given, then, useBeforeAll, when } from 'test-fns';

const PATH_SKILL = join(
  __dirname,
  '..',
  '..',
  '..',
  '.agent',
  'repo=.this',
  'role=any',
  'skills',
  'refs.freeze.sh',
);

/** .what = a temp HOME with a shipped ref tree, and a temp git repo beside it */
const genScene = (input: { slug: string }): { home: string; repo: string } => {
  const home = genTempDir({ slug: `${input.slug}-home` });
  const refs = join(home, '.rhx', 'refs', 'role=x', 'briefs');
  mkdirSync(join(refs, '.seeds'), { recursive: true });
  writeFileSync(join(refs, 'b.md'), 'bravo\n');
  writeFileSync(join(refs, 'a.md'), 'alpha\n');
  writeFileSync(join(refs, '.seeds', 's.md'), 'seed\n');
  const repo = genTempDir({ slug: `${input.slug}-repo`, git: true });
  return { home, repo };
};

/**
 * .what = the streams of one skill spawn; a spawn killed before it exited halts the case loud
 * .why  = a killed spawn has no status, and a bare `null` would read as a skill defect on an
 *         unrelated assertion rather than as the harness timeout it is
 */
const asRunOfSpawn = (input: {
  result: ReturnType<typeof spawnSync>;
}): { status: number; stdout: string; stderr: string } => {
  if (input.result.status === null)
    throw new MalfunctionError('refs.freeze was killed before it exited', {
      signal: input.result.signal,
      stderr: input.result.stderr?.toString() ?? '',
      hint: 'the run passed its 20s timeout; a freeze of the fixture tree takes well under a second',
    });
  return {
    status: input.result.status,
    stdout: input.result.stdout?.toString() ?? '',
    stderr: input.result.stderr?.toString() ?? '',
  };
};

/** .what = run the skill from a repo, under a given HOME and PATH */
const runFreeze = (input: {
  scene: { home: string; repo: string };
  args: string[];
  pathPrefix: string | null;
}): { status: number; stdout: string; stderr: string } =>
  asRunOfSpawn({
    result: spawnSync('bash', [PATH_SKILL, ...input.args], {
      cwd: input.scene.repo,
      env: {
        ...process.env,
        HOME: input.scene.home,
        PATH: input.pathPrefix
          ? `${input.pathPrefix}:${process.env.PATH}`
          : process.env.PATH,
      },
      timeout: 20_000,
    }),
  });

/**
 * .what = a stream with the scene's temp paths masked as `<home>` and `<repo>`
 * .why  = each run mints fresh temp dirs; a mask keeps the snapshot stable
 *         while it still shows the live render to review
 */
const getMaskedOutput = (input: {
  text: string;
  scene: { home: string; repo: string };
}): string =>
  input.text
    .split(realpathSync(input.scene.home))
    .join('<home>')
    .split(realpathSync(input.scene.repo))
    .join('<repo>');

/** .what = the args for the common case: the fixture tree into `refs/role=x` */
const argsCommon = (input: { home: string }): string[] => [
  '--from',
  join(input.home, '.rhx', 'refs', 'role=x'),
  '--into',
  'refs/role=x',
];

describe('refs.freeze', () => {
  given('[case1] a shipped ref tree and an empty destination', () => {
    const scene = genScene({ slug: 'freeze-fresh' });

    when('[t0] the tree is frozen', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null }),
      );

      then('it exits 0 and copies every file, the dotdir included', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('files: 3 (copied 3, kept 0)');
        expect(
          readFileSync(
            join(scene.repo, 'refs/role=x/briefs/.seeds/s.md'),
            'utf8',
          ),
        ).toEqual('seed\n');
      });

      then('the summary reads as reviewed', () => {
        expect(run.stdout).toContain('🐢 righteous!');
        expect(getMaskedOutput({ text: run.stdout, scene })).toMatchSnapshot();
      });

      then('the manifest holds one sorted line per file', () => {
        const manifest = readFileSync(
          join(scene.repo, 'refs/role=x/sha256.manifest.txt'),
          'utf8',
        );
        const paths = manifest
          .trim()
          .split('\n')
          .map((line) => line.split('  ')[1]);
        expect(paths).toEqual([
          'briefs/.seeds/s.md',
          'briefs/a.md',
          'briefs/b.md',
        ]);
        expect(manifest).toMatch(/^[0-9a-f]{64} {2}briefs\/a\.md$/m);
      });
    });

    when('[t1] the same tree is frozen again', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null }),
      );

      then('it keeps every file, a findsert', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('files: 3 (copied 0, kept 3)');
        expect(getMaskedOutput({ text: run.stdout, scene })).toMatchSnapshot();
      });
    });

    when('[t2] the source gains a file, and the tree is frozen again', () => {
      const run = useBeforeAll(async () => {
        writeFileSync(
          join(scene.home, '.rhx', 'refs', 'role=x', 'briefs', 'c.md'),
          'charlie\n',
        );
        return runFreeze({ scene, args: argsCommon(scene), pathPrefix: null });
      });

      then('it copies the new file and keeps the rest', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('files: 4 (copied 1, kept 3)');
        expect(
          readFileSync(join(scene.repo, 'refs/role=x/briefs/c.md'), 'utf8'),
        ).toEqual('charlie\n');
      });

      then('the manifest gains the new line', () => {
        const manifest = readFileSync(
          join(scene.repo, 'refs/role=x/sha256.manifest.txt'),
          'utf8',
        );
        expect(manifest).toMatch(/^[0-9a-f]{64} {2}briefs\/c\.md$/m);
        expect(manifest.trim().split('\n')).toHaveLength(4);
      });

      then('the mixed summary reads as reviewed', () => {
        expect(getMaskedOutput({ text: run.stdout, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case2] a destination file that drifted from its source', () => {
    const scene = genScene({ slug: 'freeze-drift' });

    when('[t0] the tree is frozen over it', () => {
      const run = useBeforeAll(async () => {
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null });
        writeFileSync(join(scene.repo, 'refs/role=x/briefs/a.md'), 'drift\n');
        return runFreeze({ scene, args: argsCommon(scene), pathPrefix: null });
      });

      then('it refuses with exit 2 and names the drifted file', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain('1 file(s) at --into differ');
        expect(run.stderr).toContain('briefs/a.md');
        expect(run.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2a] a destination file the source does not hold', () => {
    const scene = genScene({ slug: 'freeze-extra' });

    when('[t0] the tree is frozen over it', () => {
      const run = useBeforeAll(async () => {
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null });
        writeFileSync(join(scene.repo, 'refs/role=x/briefs/z.md'), 'stray\n');
        return runFreeze({ scene, args: argsCommon(scene), pathPrefix: null });
      });

      then('it refuses with exit 2 and names the extra file', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          '1 file(s) at --into have no source counterpart',
        );
        expect(run.stderr).toContain('briefs/z.md');
        expect(run.stdout).not.toContain('righteous');
        expect(run.stderr).toMatchSnapshot();
      });

      then('the manifest is left as the first freeze wrote it', () => {
        const manifest = readFileSync(
          join(scene.repo, 'refs/role=x/sha256.manifest.txt'),
          'utf8',
        );
        expect(manifest).not.toContain('briefs/z.md');
        expect(manifest.trim().split('\n')).toHaveLength(3);
      });
    });
  });

  given('[case3] arguments that break a bound', () => {
    const scene = genScene({ slug: 'freeze-bounds' });

    when('[t0] --from sits outside ~/.rhx/refs', () => {
      const run = useBeforeAll(async () =>
        runFreeze({
          scene,
          args: ['--from', scene.repo, '--into', 'refs/role=x'],
          pathPrefix: null,
        }),
      );

      then('it refuses with exit 2 and names the bound', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          '✋ ConstraintError: --from must sit under ~/.rhx/refs',
        );
        expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
      });
    });

    when('[t1] --into sits outside the repo', () => {
      const run = useBeforeAll(async () =>
        runFreeze({
          scene,
          args: [
            '--from',
            join(scene.home, '.rhx', 'refs', 'role=x'),
            '--into',
            join(scene.home, 'out'),
          ],
          pathPrefix: null,
        }),
      );

      then('it refuses with exit 2 and writes naught', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          '✋ ConstraintError: --into must sit inside this repo',
        );
        expect(existsSync(join(scene.home, 'out'))).toEqual(false);
        expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
      });
    });

    when('[t2] --into is the last token, with no value', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: ['--into'], pathPrefix: null }),
      );

      then('it refuses with exit 2 at once, never a loop on the flag', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          '✋ ConstraintError: --into needs a value',
        );
        expect(run.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case4] a host whose sha256sum yields no hash', () => {
    const scene = genScene({ slug: 'freeze-nohash' });
    const fakeBin = genTempDir({ slug: 'freeze-nohash-bin' });
    writeFileSync(join(fakeBin, 'sha256sum'), '#!/usr/bin/env bash\nexit 0\n', {
      mode: 0o755,
    });

    when('[t0] the tree is frozen', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: fakeBin }),
      );

      then('it halts as a malfunction, never reports a verified freeze', () => {
        expect(run.status).toEqual(1);
        expect(run.stderr).toContain(
          '💥 MalfunctionError: sha256sum gave no hash for:',
        );
        expect(run.stdout).not.toContain('every file matches its source');
        expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case4a] a host whose sha256sum fails or lies', () => {
    const cases: { slug: string; body: string; header: string }[] = [
      {
        slug: 'freeze-hashfail',
        body: '#!/usr/bin/env bash\nexit 1\n',
        header: '💥 MalfunctionError: sha256sum failed:',
      },
      {
        // a fresh hash per call, so the copy never matches its source
        slug: 'freeze-hashlie',
        body: "#!/usr/bin/env bash\nprintf '%064x  -\\n' \"$RANDOM$RANDOM\"\n",
        header: '💥 MalfunctionError: sha256 mismatch after copy:',
      },
    ];

    cases.map((thisCase, index) =>
      when(`[t${index}] the tree is frozen, via ${thisCase.slug}`, () => {
        const scene = genScene({ slug: thisCase.slug });
        const fakeBin = genTempDir({ slug: `${thisCase.slug}-bin` });
        writeFileSync(join(fakeBin, 'sha256sum'), thisCase.body, {
          mode: 0o755,
        });
        const run = useBeforeAll(async () =>
          runFreeze({ scene, args: argsCommon(scene), pathPrefix: fakeBin }),
        );

        then('it halts as a malfunction, never reports a verified freeze', () => {
          expect(run.status).toEqual(1);
          expect(run.stderr).toContain(thisCase.header);
          expect(run.stdout).not.toContain('righteous');
          expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case5a] a destination dir that cannot be written', () => {
    const scene = genScene({ slug: 'freeze-nocopy' });
    const briefs = join(scene.repo, 'refs/role=x/briefs');
    mkdirSync(briefs, { recursive: true });
    chmodSync(briefs, 0o555);
    afterAll(() => chmodSync(briefs, 0o755));

    when('[t0] the tree is frozen', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null }),
      );

      then('it halts as a malfunction and names the file it could not copy', () => {
        expect(run.status).toEqual(1);
        expect(run.stderr).toContain('💥 MalfunctionError: copy failed:');
        expect(run.stderr.startsWith('💥 MalfunctionError:')).toEqual(true);
        expect(run.stdout).not.toContain('righteous');
        expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a manifest path that cannot be written', () => {
    const scene = genScene({ slug: 'freeze-nomanifest' });
    // a dir where the manifest file must go, so the write fails
    mkdirSync(join(scene.repo, 'refs/role=x/sha256.manifest.txt'), {
      recursive: true,
    });

    when('[t0] the tree is frozen', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null }),
      );

      then('it halts as a malfunction, never reports success', () => {
        expect(run.status).toEqual(1);
        expect(run.stderr).toContain('💥 MalfunctionError: could not write');
        expect(run.stdout).not.toContain('righteous');
        expect(run.stderr.startsWith('💥 MalfunctionError:')).toEqual(true);
        expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case6] arguments the parse or the source check refuses', () => {
    const scene = genScene({ slug: 'freeze-refusals' });
    const refsRoot = join(scene.home, '.rhx', 'refs');
    writeFileSync(join(refsRoot, 'afile.md'), 'not a dir\n');
    mkdirSync(join(refsRoot, 'role=empty'), { recursive: true });

    const cases: { slug: string; args: string[]; header: string }[] = [
      {
        slug: '[t0] an unknown argument',
        args: ['--frm', 'x'],
        header: "✋ ConstraintError: unknown argument '--frm'",
      },
      {
        slug: '[t1] --from with no --into',
        args: ['--from', join(refsRoot, 'role=x')],
        header: '✋ ConstraintError: both --from and --into are required',
      },
      {
        slug: '[t2] a --from that is a file, not a dir',
        args: ['--from', join(refsRoot, 'afile.md'), '--into', 'refs/f'],
        header: '✋ ConstraintError: --from is not a directory',
      },
      {
        slug: '[t3] a --from dir that holds no files',
        args: ['--from', join(refsRoot, 'role=empty'), '--into', 'refs/e'],
        header: '✋ ConstraintError: no files under',
      },
      {
        slug: '[t4] a dispatch flag (--repo) as the last token, with no value',
        args: ['--repo'],
        header: '✋ ConstraintError: --repo needs a value',
      },
    ];

    cases.map((thisCase) =>
      when(thisCase.slug, () => {
        const run = useBeforeAll(async () =>
          runFreeze({ scene, args: thisCase.args, pathPrefix: null }),
        );

        then('it refuses with exit 2, writes naught, and reads as reviewed', () => {
          expect(run.status).toEqual(2);
          expect(run.stderr).toContain(thisCase.header);
          expect(run.stdout).toEqual('');
          expect(existsSync(join(scene.repo, 'refs'))).toEqual(false);
          expect(getMaskedOutput({ text: run.stderr, scene })).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case7] a caller who asks for help', () => {
    const scene = genScene({ slug: 'freeze-help' });

    when('[t0] --help is passed', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: ['--help'], pathPrefix: null }),
      );

      then('it exits 0, writes naught, and shows usage + guarantee', () => {
        expect(run.status).toEqual(0);
        expect(run.stderr).toEqual('');
        expect(run.stdout).toContain('usage:');
        expect(run.stdout).toContain('guarantee:');
        expect(existsSync(join(scene.repo, 'refs'))).toEqual(false);
      });

      then('the help reads as reviewed', () => {
        expect(getMaskedOutput({ text: run.stdout, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case8] a caller whose cwd sits in no git repo', () => {
    const scene = genScene({ slug: 'freeze-nogit' });
    const cwd = genTempDir({ slug: 'freeze-nogit-cwd' });

    when('[t0] the tree is frozen from there', () => {
      const run = useBeforeAll(async () => {
        // git's climb stops at the temp dir's parent, so no enclosed repo
        // (this one, if the temp root sits inside it) can answer for it
        return asRunOfSpawn({
          result: spawnSync('bash', [PATH_SKILL, ...argsCommon(scene)], {
            cwd,
            env: {
              ...process.env,
              HOME: scene.home,
              GIT_CEILING_DIRECTORIES: dirname(realpathSync(cwd)),
            },
            timeout: 20_000,
          }),
        });
      });

      then('it refuses with exit 2, writes naught, and reads as reviewed', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain('✋ ConstraintError: run inside a git repo');
        expect(run.stdout).toEqual('');
        expect(existsSync(join(cwd, 'refs'))).toEqual(false);
        expect(run.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case9] a shipped ref tree that holds a symlink', () => {
    const scene = genScene({ slug: 'freeze-symlink' });
    const briefs = join(scene.home, '.rhx', 'refs', 'role=x', 'briefs');
    symlinkSync('a.md', join(briefs, 'link.md'));

    when('[t0] the tree is frozen', () => {
      const run = useBeforeAll(async () =>
        runFreeze({ scene, args: argsCommon(scene), pathPrefix: null }),
      );

      then('the link is followed: its content lands as a plain file', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('files: 4 (copied 4, kept 0)');
        const dst = join(scene.repo, 'refs/role=x/briefs/link.md');
        expect(lstatSync(dst).isSymbolicLink()).toEqual(false);
        expect(readFileSync(dst, 'utf8')).toEqual('alpha\n');
      });

      then('the manifest names the link by its own path', () => {
        const manifest = readFileSync(
          join(scene.repo, 'refs/role=x/sha256.manifest.txt'),
          'utf8',
        );
        expect(manifest).toMatch(/^[0-9a-f]{64} {2}briefs\/link\.md$/m);
      });

      then('the summary reads as reviewed', () => {
        expect(getMaskedOutput({ text: run.stdout, scene })).toMatchSnapshot();
      });
    });
  });

  given('[case10] a local clone whose worktree holds the source branch', () => {
    const scene = genScene({ slug: 'freeze-tree' });
    const clone = join(scene.home, 'git', 'org', 'src');
    const worktree = join(scene.home, 'git', 'org', 'src.feat');

    // a clone with one commit on main, and a worktree on branch `feat` that
    // holds a role dir; the skill finds the worktree by the branch alone
    const runGit = (input: { args: string[]; cwd: string }): void => {
      const result = spawnSync(
        'git',
        [
          '-c',
          'user.name=Test Human',
          '-c',
          'user.email=human@test.com',
          ...input.args,
        ],
        { cwd: input.cwd },
      );
      if (result.status !== 0)
        throw new MalfunctionError('the fixture git call failed', {
          args: input.args,
          stderr: result.stderr.toString(),
          hint: 'the case builds its clone in a temp HOME; check that git is on the PATH and can init a repo there',
        });
    };
    mkdirSync(clone, { recursive: true });
    runGit({ args: ['init', '-q', '-b', 'main'], cwd: clone });
    runGit({ args: ['commit', '-q', '--allow-empty', '-m', 'init'], cwd: clone });
    runGit({
      args: ['worktree', 'add', '-q', '-b', 'feat', worktree],
      cwd: clone,
    });
    mkdirSync(join(worktree, 'role=y', 'briefs'), { recursive: true });
    writeFileSync(join(worktree, 'role=y', 'briefs', 'y.md'), 'yankee\n');

    const cases: {
      slug: string;
      args: string[];
      status: number;
      expected: string;
    }[] = [
      {
        slug: '[t0] a --from relative to the worktree of the branch',
        args: ['--tree', 'org/src@feat', '--from', 'role=y', '--into', 'refs/role=y'],
        status: 0,
        expected: 'files: 1 (copied 1, kept 0)',
      },
      {
        slug: '[t1] a branch no worktree holds',
        args: ['--tree', 'org/src@gone', '--from', 'role=y', '--into', 'refs/g'],
        status: 2,
        expected: "✋ ConstraintError: no worktree of org/src holds branch 'gone'",
      },
      {
        slug: '[t2] an org/repo with no local clone',
        args: ['--tree', 'org/absent@feat', '--from', 'role=y', '--into', 'refs/a'],
        status: 2,
        expected: '✋ ConstraintError: no local clone at ~/git/org/absent',
      },
      {
        slug: '[t3] a --from outside the worktree',
        args: ['--tree', 'org/src@feat', '--from', clone, '--into', 'refs/o'],
        status: 2,
        expected: '✋ ConstraintError: --from must sit under the worktree of org/src@feat',
      },
      {
        slug: '[t4] a --tree with no @branch',
        args: ['--tree', 'org/src', '--from', 'role=y', '--into', 'refs/m'],
        status: 2,
        expected: '✋ ConstraintError: --tree must read <org>/<repo>@<branch>',
      },
    ];

    cases.map((thisCase) =>
      when(thisCase.slug, () => {
        const run = useBeforeAll(async () =>
          runFreeze({ scene, args: thisCase.args, pathPrefix: null }),
        );

        then('it exits as declared and names what it did', () => {
          expect(run.status).toEqual(thisCase.status);
          expect(thisCase.status === 0 ? run.stdout : run.stderr).toContain(
            thisCase.expected,
          );
          expect(
            getMaskedOutput({
              text: thisCase.status === 0 ? run.stdout : run.stderr,
              scene,
            }),
          ).toMatchSnapshot();
        });
      }),
    );

    when('[t5] the frozen copy is read back', () => {
      then('it holds the worktree file, byte for byte', () => {
        expect(
          readFileSync(join(scene.repo, 'refs/role=y/briefs/y.md'), 'utf8'),
        ).toEqual('yankee\n');
      });
    });
  });
});
