/**
 * .what = clamps `git.worktrees.list`, the repo-local skill that lists every
 *         worktree of a local clone, with a count
 *
 * .why  = a sweep across another repo's trees cites this count as the number of
 *         trees it read, so the list must hold every worktree, the count must
 *         match the rows, and each refusal must name its fix
 *
 * .how  = hermetic. each case gets a temp HOME whose `git/<org>/<repo>` holds a
 *         fixture clone, from test-fns `genTempDir`. jest collects no suite under
 *         `.agent/`, so the suite lives here
 */
import { spawnSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import { mkdirSync, realpathSync } from 'fs';
import { join } from 'path';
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
  'git.worktrees.list.sh',
);

/**
 * .what = runs one git call in a fixture dir; a failure halts the case loud
 */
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

/**
 * .what = a temp HOME with a clone at `git/sandpine/svc-lessons`, on main, plus one worktree per branch given
 */
const genScene = (input: {
  slug: string;
  branches: string[];
}): { home: string } => {
  const home = genTempDir({ slug: `${input.slug}-home` });
  const clone = join(home, 'git', 'sandpine', 'svc-lessons');
  mkdirSync(clone, { recursive: true });
  runGit({ args: ['init', '-q', '-b', 'main'], cwd: clone });
  runGit({ args: ['commit', '-q', '--allow-empty', '-m', 'init'], cwd: clone });
  for (const branch of input.branches)
    runGit({
      args: [
        'worktree',
        'add',
        '-q',
        '-b',
        branch,
        join(home, 'git', 'sandpine', `svc-lessons.${branch}`),
      ],
      cwd: clone,
    });
  return { home };
};

/**
 * .what = runs the skill under a given HOME
 * .note = a spawn killed by its timeout has no status; it halts the case loud, never reads as an exit
 */
const runList = (input: {
  home: string;
  args: string[];
}): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync('bash', [PATH_SKILL, ...input.args], {
    env: { ...process.env, HOME: input.home },
    timeout: 20_000,
  });
  if (result.status === null)
    throw new MalfunctionError('git.worktrees.list was killed before it exited', {
      signal: result.signal,
      stderr: result.stderr.toString(),
      hint: 'the run passed its 20s timeout; a list of a fixture clone takes well under a second',
    });
  return {
    status: result.status,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
};

/** .what = a stream with the temp HOME masked as `<home>`, so a snapshot stays stable */
const getMaskedOutput = (input: { text: string; home: string }): string =>
  input.text.split(realpathSync(input.home)).join('<home>');

describe('git.worktrees.list', () => {
  given('[case1] a clone with two worktrees beside its main tree', () => {
    const scene = genScene({
      slug: 'worktrees-two',
      branches: ['book-a-lesson', 'coachbook'],
    });

    when('[t0] its trees are listed', () => {
      const run = useBeforeAll(async () =>
        runList({ home: scene.home, args: ['--of', 'sandpine/svc-lessons'] }),
      );

      then('it exits 0 and counts all three trees', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('count: 3');
        expect(run.stderr).toEqual('');
      });

      then('each tree is one row: its branch, then its dir name', () => {
        expect(run.stdout).toContain('main  svc-lessons');
        expect(run.stdout).toContain(
          'book-a-lesson  svc-lessons.book-a-lesson',
        );
        expect(run.stdout).toContain('coachbook  svc-lessons.coachbook');
      });

      then('the count equals the rows it prints', () => {
        const rows = run.stdout
          .split('\n')
          .filter((line) => /^ {6}[├└]─ /.test(line));
        expect(rows.length).toEqual(3);
      });

      then('the summary reads as reviewed', () => {
        expect(getMaskedOutput({ text: run.stdout, home: scene.home }))
          .toMatchSnapshot();
      });
    });
  });

  given('[case2] a clone with a detached worktree', () => {
    const scene = genScene({ slug: 'worktrees-detached', branches: [] });

    when('[t0] its trees are listed', () => {
      const run = useBeforeAll(async () => {
        runGit({
          args: [
            'worktree',
            'add',
            '-q',
            '--detach',
            join(scene.home, 'git', 'sandpine', 'svc-lessons.scratch'),
          ],
          cwd: join(scene.home, 'git', 'sandpine', 'svc-lessons'),
        });
        return runList({
          home: scene.home,
          args: ['--of', 'sandpine/svc-lessons'],
        });
      });

      then('the detached tree reads as (detached)', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('count: 2');
        expect(run.stdout).toContain('(detached)  svc-lessons.scratch');
      });

      then('the detached summary reads as reviewed', () => {
        expect(
          getMaskedOutput({ text: run.stdout, home: scene.home }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case2b] a plain clone with only its main tree', () => {
    const scene = genScene({ slug: 'worktrees-one', branches: [] });

    when('[t0] its trees are listed', () => {
      const run = useBeforeAll(async () =>
        runList({ home: scene.home, args: ['--of', 'sandpine/svc-lessons'] }),
      );

      then('it counts one tree, drawn as the last branch', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('count: 1');
        expect(run.stdout).toContain('└─ main  svc-lessons');
        expect(run.stdout).not.toMatch(/^ {6}├─ /m);
      });

      then('the one-tree summary reads as reviewed', () => {
        expect(
          getMaskedOutput({ text: run.stdout, home: scene.home }),
        ).toMatchSnapshot();
      });
    });
  });

  given('[case3] the refusals of a bad call', () => {
    const scene = genScene({ slug: 'worktrees-refusals', branches: [] });
    const cases: { slug: string; args: string[]; expected: string }[] = [
      {
        slug: 'no --of',
        args: [],
        expected: '✋ ConstraintError: --of must read <org>/<repo>',
      },
      {
        slug: '--of with no value',
        args: ['--of'],
        expected: '✋ ConstraintError: --of needs a value',
      },
      {
        slug: '--of not shaped <org>/<repo>',
        args: ['--of', 'svc-lessons'],
        expected: '✋ ConstraintError: --of must read <org>/<repo>',
      },
      {
        slug: 'an unknown argument',
        args: ['--of', 'sandpine/svc-lessons', '--all'],
        expected: "✋ ConstraintError: unknown argument '--all'",
      },
      {
        slug: 'no local clone',
        args: ['--of', 'sandpine/svc-boards'],
        expected: '✋ ConstraintError: no local clone at ~/git/sandpine/svc-boards',
      },
      {
        slug: 'a dispatch flag (--repo) as the last token, with no value',
        args: ['--of', 'sandpine/svc-lessons', '--repo'],
        expected: '✋ ConstraintError: --repo needs a value',
      },
    ];
    cases.map((thisCase, index) =>
      when(`[t${index}] the call holds ${thisCase.slug}`, () => {
        const run = useBeforeAll(async () =>
          runList({ home: scene.home, args: thisCase.args }),
        );

        then('it exits 2 and names the refusal and its fix', () => {
          expect(run.status).toEqual(2);
          expect(run.stderr).toContain(thisCase.expected);
          expect(run.stderr).toContain('└─ fix:');
          expect(run.stdout).toEqual('');
        });

        then('the refusal reads as reviewed', () => {
          expect(run.stderr).toMatchSnapshot();
        });
      }),
    );
  });

  given('[case4] a dir at the clone path that git cannot read', () => {
    const home = genTempDir({ slug: 'worktrees-notgit-home' });
    mkdirSync(join(home, 'git', 'sandpine', 'svc-lessons'), {
      recursive: true,
    });

    when('[t0] its trees are listed', () => {
      const run = useBeforeAll(async () =>
        runList({ home, args: ['--of', 'sandpine/svc-lessons'] }),
      );

      then('it exits 1, a MalfunctionError, and never a count', () => {
        expect(run.status).toEqual(1);
        expect(run.stderr).toContain(
          '💥 MalfunctionError: git worktree list failed for ~/git/sandpine/svc-lessons',
        );
        expect(run.stderr).toContain('└─ fix:');
        expect(run.stdout).not.toContain('count:');
      });

      then("the header opens the stream; git's own error rides under it", () => {
        expect(run.stderr.startsWith('💥 MalfunctionError:')).toBe(true);
        expect(run.stderr).toContain('├─ git: fatal: not a git repository');
      });

      then('the malfunction reads as reviewed', () => {
        expect(getMaskedOutput({ text: run.stderr, home })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a human asks for help', () => {
    when('[t0] --help is passed', () => {
      const run = useBeforeAll(async () =>
        runList({ home: genTempDir({ slug: 'worktrees-help' }), args: ['--help'] }),
      );

      then('it prints the header, # stripped, and exits 0', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('.what = list, read-only');
        expect(run.stdout).not.toContain('####');
        expect(run.stdout).not.toMatch(/^# /m);
        expect(run.stdout).toMatchSnapshot();
      });
    });
  });
});
