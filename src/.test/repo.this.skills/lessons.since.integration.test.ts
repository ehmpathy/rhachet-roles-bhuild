/**
 * .what = clamps `lessons.since`, the repo-local skill that lists every lesson
 *         (a brief) added or changed since a date, across every worktree of a clone
 *
 * .why  = a seat trusts this list as "all that the trees learned since I looked".
 *         a lesson left off is a lesson never read, so each rule of the count is
 *         pinned: committed since the date counts, before it does not, a non-brief
 *         never does, an uncommitted lesson counts by its file time, one content
 *         in many trees is one row, and @last reads the record of the prior check
 *
 * .how  = hermetic. each case gets a temp HOME whose `git/<org>/<repo>` holds a
 *         fixture clone with dated commits, and a temp caller repo whose `.temp/`
 *         holds the record of the check. TZ is UTC, so each printed date is stable
 */
import { spawnSync } from 'child_process';
import { MalfunctionError } from 'helpful-errors';
import { mkdirSync, writeFileSync } from 'fs';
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
  'lessons.since.sh',
);

const DIR_BRIEFS = join('.agent', 'repo=.this', 'role=any', 'briefs');

/**
 * .what = runs one git call in a fixture dir, at a given commit date; a failure halts the case loud
 */
const runGit = (input: {
  args: string[];
  cwd: string;
  date: string | null;
}): void => {
  const result = spawnSync(
    'git',
    [
      '-c',
      'user.name=Test Human',
      '-c',
      'user.email=human@test.com',
      ...input.args,
    ],
    {
      cwd: input.cwd,
      env: {
        ...process.env,
        ...(input.date
          ? { GIT_AUTHOR_DATE: input.date, GIT_COMMITTER_DATE: input.date }
          : {}),
      },
    },
  );
  if (result.status !== 0)
    throw new MalfunctionError('the fixture git call failed', {
      args: input.args,
      stderr: result.stderr.toString(),
      hint: 'the case builds its clone in a temp HOME; check that git is on the PATH and can init a repo there',
    });
};

/**
 * .what = writes one file into a fixture tree, its dirs made as needed
 */
const setFile = (input: { dir: string; path: string; text: string }): void => {
  mkdirSync(join(input.dir, input.path, '..'), { recursive: true });
  writeFileSync(join(input.dir, input.path), input.text);
};

/**
 * .what = a temp HOME with a clone at `git/sandpine/svc-lessons` and one worktree, `coachbook`
 * .note = main holds an old lesson (2026-01-01) and a new lesson plus a non-brief (2026-06-01);
 *         the worktree branches from main, so it holds the same two commits
 */
const genScene = (input: {
  slug: string;
}): { home: string; caller: string; clone: string; tree: string } => {
  const home = genTempDir({ slug: `${input.slug}-home` });
  const clone = join(home, 'git', 'sandpine', 'svc-lessons');
  const tree = join(home, 'git', 'sandpine', 'svc-lessons.coachbook');
  mkdirSync(clone, { recursive: true });
  runGit({ args: ['init', '-q', '-b', 'main'], cwd: clone, date: null });

  setFile({
    dir: clone,
    path: join(DIR_BRIEFS, 'rule.require.wax-the-board.md'),
    text: 'wax the board before each lesson\n',
  });
  runGit({ args: ['add', '-A'], cwd: clone, date: null });
  runGit({
    args: ['commit', '-q', '-m', 'old lesson'],
    cwd: clone,
    date: '2026-01-01T12:00:00Z',
  });

  setFile({
    dir: clone,
    path: join(DIR_BRIEFS, 'rule.forbid.lessons-in-a-riptide.md'),
    text: 'never hold a lesson where a riptide runs\n',
  });
  setFile({
    dir: clone,
    path: join('src', 'index.ts'),
    text: 'export const tide = 1;\n',
  });
  runGit({ args: ['add', '-A'], cwd: clone, date: null });
  runGit({
    args: ['commit', '-q', '-m', 'new lesson'],
    cwd: clone,
    date: '2026-06-01T12:00:00Z',
  });

  runGit({
    args: ['worktree', 'add', '-q', '-b', 'coachbook', tree],
    cwd: clone,
    date: null,
  });

  const caller = genTempDir({ slug: `${input.slug}-caller` });
  runGit({ args: ['init', '-q', '-b', 'main'], cwd: caller, date: null });
  return { home, caller, clone, tree };
};

/**
 * .what = runs the skill under a given HOME, from a given caller repo, in UTC
 * .note = a spawn killed by its timeout has no status; it halts the case loud, never reads as an exit
 */
const runSkill = (input: {
  home: string;
  caller: string;
  args: string[];
}): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync('bash', [PATH_SKILL, ...input.args], {
    cwd: input.caller,
    env: { ...process.env, HOME: input.home, TZ: 'UTC' },
    timeout: 20_000,
  });
  if (result.status === null)
    throw new MalfunctionError('lessons.since was killed before it exited', {
      signal: result.signal,
      stderr: result.stderr.toString(),
      hint: 'the run passed its 20s timeout; a fixture clone of two trees takes well under a second',
    });
  return {
    status: result.status,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
};

/**
 * .what = masks the clock of each rendered iso datetime, keeps its date
 * .why = a tracked snapshot must hold no time of day (rule.forbid.timestamps-in-tracked-files)
 */
const asClockMasked = (input: { text: string }): string =>
  input.text.replace(/T\d{2}:\d{2}:\d{2}(?:[+-]\d{4}|Z)/g, 'THH:MM:SSZ');

const ARGS_SINCE_MARCH = [
  '--of',
  'sandpine/svc-lessons',
  '--since',
  '2026-03-01',
];

describe('lessons.since', () => {
  given('[case1] a clone whose two trees share a new lesson, and one tree drafts another', () => {
    const scene = genScene({ slug: 'lessons-shared' });

    when('[t0] the lessons since march are listed', () => {
      const run = useBeforeAll(async () => {
        setFile({
          dir: scene.tree,
          path: join(DIR_BRIEFS, 'rule.require.a-leash-on-each-board.md'),
          text: 'each board wears a leash\n',
        });
        return runSkill({ ...scene, args: ARGS_SINCE_MARCH });
      });

      then('it exits 0, reads both trees, and counts two lessons', () => {
        expect(run.status).toEqual(0);
        expect(run.stderr).toEqual('');
        expect(run.stdout).toContain('trees read: 2');
        expect(run.stdout).toContain('lessons new or changed: 2');
      });

      then('the lesson committed since the date is one row, held by both trees', () => {
        expect(run.stdout).toContain('rule.forbid.lessons-in-a-riptide.md');
        expect(run.stdout).toContain(
          '2 trees: svc-lessons, svc-lessons.coachbook',
        );
      });

      then('the uncommitted draft counts, tagged as uncommitted', () => {
        expect(run.stdout).toContain('rule.require.a-leash-on-each-board.md');
        expect(run.stdout).toContain(
          '1 tree: svc-lessons.coachbook (uncommitted)',
        );
      });

      then('a lesson committed before the date and a non-brief are left out', () => {
        expect(run.stdout).not.toContain('rule.require.wax-the-board.md');
        expect(run.stdout).not.toContain('index.ts');
      });

      then('the list reads as reviewed', () => {
        expect(asClockMasked({ text: run.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case2] one lesson path whose content differs per tree', () => {
    const scene = genScene({ slug: 'lessons-variant' });

    when('[t0] the worktree edits the shared lesson and the list is read', () => {
      const run = useBeforeAll(async () => {
        setFile({
          dir: scene.tree,
          path: join(DIR_BRIEFS, 'rule.forbid.lessons-in-a-riptide.md'),
          text: 'never hold a lesson where a riptide runs, nor at dusk\n',
        });
        return runSkill({ ...scene, args: ARGS_SINCE_MARCH });
      });

      then('the path is one lesson with one variant per content', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('lessons new or changed: 1');
        expect(run.stdout).toContain('1 tree: svc-lessons\n');
        expect(run.stdout).toContain(
          '1 tree: svc-lessons.coachbook (uncommitted)',
        );
      });

      then('the variant list reads as reviewed', () => {
        expect(asClockMasked({ text: run.stdout })).toMatchSnapshot();
      });
    });
  });

  given('[case3] a second check that reads the record of the first', () => {
    const scene = genScene({ slug: 'lessons-last' });

    when('[t0] @last is asked before any check was recorded', () => {
      const run = useBeforeAll(async () =>
        runSkill({
          ...scene,
          args: ['--of', 'sandpine/svc-lessons', '--since', '@last'],
        }),
      );

      then('it exits 2 and names the fix: one dated check first', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          '✋ ConstraintError: no prior check of sandpine/svc-lessons is recorded',
        );
        expect(run.stderr).toContain('└─ fix:');
        expect(run.stdout).toEqual('');
      });
    });

    when('[t1] a dated check runs, then a check at @last', () => {
      const runs = useBeforeAll(async () => {
        const first = runSkill({ ...scene, args: ARGS_SINCE_MARCH });
        const second = runSkill({
          ...scene,
          args: ['--of', 'sandpine/svc-lessons', '--since', '@last'],
        });
        return { first, second };
      });

      then('the first check lists the new lesson', () => {
        expect(runs.first.status).toEqual(0);
        expect(runs.first.stdout).toContain('lessons new or changed: 1');
      });

      then('the second check starts where the first began, so naught is new', () => {
        expect(runs.second.status).toEqual(0);
        expect(runs.second.stdout).toContain('lessons new or changed: 0');
        expect(runs.second.stdout).toContain('└─ (none since ');
      });
    });
  });

  given('[case4] the refusals of a bad call', () => {
    const scene = genScene({ slug: 'lessons-refusals' });
    const cases: { slug: string; args: string[]; expected: string }[] = [
      {
        slug: 'no --of',
        args: ['--since', '2026-03-01'],
        expected: '✋ ConstraintError: --of must read <org>/<repo>',
      },
      {
        slug: 'no --since',
        args: ['--of', 'sandpine/svc-lessons'],
        expected: '✋ ConstraintError: --since is required',
      },
      {
        slug: 'a --since that is no date',
        args: ['--of', 'sandpine/svc-lessons', '--since', 'low tide'],
        expected: "✋ ConstraintError: --since 'low tide' is no date",
      },
      {
        slug: 'an unknown argument',
        args: [...ARGS_SINCE_MARCH, '--all'],
        expected: "✋ ConstraintError: unknown argument '--all'",
      },
      {
        slug: 'no local clone',
        args: ['--of', 'sandpine/svc-boards', '--since', '2026-03-01'],
        expected: '✋ ConstraintError: no local clone at ~/git/sandpine/svc-boards',
      },
    ];
    cases.map((thisCase, index) =>
      when(`[t${index}] the call holds ${thisCase.slug}`, () => {
        const run = useBeforeAll(async () =>
          runSkill({ ...scene, args: thisCase.args }),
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

  given('[case4b] a snapshot of lessons already read, named by --against', () => {
    const scene = genScene({ slug: 'lessons-against' });

    when('[t0] the snapshot holds one lesson as read, and another under its name but older', () => {
      const run = useBeforeAll(async () => {
        setFile({
          dir: scene.tree,
          path: join(DIR_BRIEFS, 'rule.require.a-leash-on-each-board.md'),
          text: 'each board wears a leash\n',
        });
        setFile({
          dir: scene.tree,
          path: join(DIR_BRIEFS, 'rule.forbid.boards-left-in-the-sun.md'),
          text: 'never leave a board in the sun, nor in the van\n',
        });
        setFile({
          dir: scene.caller,
          path: join('.temp', 'read', 'rule.require.a-leash-on-each-board.md'),
          text: 'each board wears a leash\n',
        });
        setFile({
          dir: scene.caller,
          path: join('.temp', 'read', 'rule.forbid.boards-left-in-the-sun.md'),
          text: 'never leave a board in the sun\n',
        });
        return runSkill({
          ...scene,
          args: [...ARGS_SINCE_MARCH, '--against', '.temp/read'],
        });
      });

      then('a lesson whose content was read is left out, and counted as left out', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).not.toContain('a-leash-on-each-board');
        expect(run.stdout).toContain('already read, left out: 1');
      });

      then('a read name with new content is tagged (changed); an unread name is tagged (new)', () => {
        expect(run.stdout).toContain('rule.forbid.boards-left-in-the-sun.md (changed)');
        expect(run.stdout).toContain('rule.forbid.lessons-in-a-riptide.md (new)');
        expect(run.stdout).toContain('lessons new or changed: 2');
      });

      then('the filtered list reads as reviewed', () => {
        expect(asClockMasked({ text: run.stdout })).toMatchSnapshot();
      });
    });

    when('[t1] --against names a dir that is absent', () => {
      const run = useBeforeAll(async () =>
        runSkill({
          ...scene,
          args: [...ARGS_SINCE_MARCH, '--against', '.temp/never'],
        }),
      );

      then('it exits 2 and names the fix', () => {
        expect(run.status).toEqual(2);
        expect(run.stderr).toContain(
          "✋ ConstraintError: --against '.temp/never' is no dir in this repo",
        );
        expect(run.stderr).toContain('└─ fix:');
      });
    });
  });

  given('[case5] a human asks for help', () => {
    when('[t0] --help is passed', () => {
      const run = useBeforeAll(async () =>
        runSkill({
          home: genTempDir({ slug: 'lessons-help-home' }),
          caller: genTempDir({ slug: 'lessons-help-caller' }),
          args: ['--help'],
        }),
      );

      then('it prints the header, # stripped, and exits 0', () => {
        expect(run.status).toEqual(0);
        expect(run.stdout).toContain('.what = list, read-only');
        expect(run.stdout).not.toContain('####');
        expect(run.stdout).not.toMatch(/^# /m);
        expect(asClockMasked({ text: run.stdout })).toMatchSnapshot();
      });
    });
  });
});
