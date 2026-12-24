import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { genTempDir, given, then, useThen, when } from 'test-fns';

/**
 * .what = a stamp built from parts at runtime
 * .why = the gate halts a clock in any tracked file, this one included, so no stamp sits in source
 */
const STAMP = ['2026-09-29', ['09', '30', '00Z'].join(':')].join('T');

/**
 * .what = stage one file in a fresh git repo, then run this repo's real timestamp gate on it
 * .why = the gate is what a human meets at commit; its exit code and its words are the contract
 */
const runGateOnStaged = (input: {
  slug: string;
  file: string;
  content: string;
  before?: (args: { cwd: string }) => void;
}): { status: number | null; stdout: string; stderr: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  input.before?.({ cwd });
  const run = spawnSync('bash', [path.join(__dirname, 'check.timestamps.sh')], {
    cwd,
  });
  return {
    status: run.status,
    stdout: run.stdout.toString('utf-8'),
    stderr: run.stderr.toString('utf-8'),
  };
};

/**
 * .what = stage one file in a fresh git repo wired to this repo's pre-commit, then `git commit`
 * .why = production sources the gate from pre-commit, under `sh`; a bash run alone would miss a
 *        gate that only breaks once sourced (e.g. its `set -eu` in the hook shell)
 * .note = the temp repo's pre-commit drops the lock and the secrets scan: the lock compares the
 *         hook to the practice's blob id and needs the hook staged, and the secrets scan has its
 *         own tests. the timestamp gate runs sourced, as in production
 */
const runCommitOnStaged = (input: {
  slug: string;
  file: string;
  content: string;
}): { status: number | null; stderr: string; staged: string } => {
  const cwd = genTempDir({ slug: input.slug, git: true });

  // wire the real hooks in; husky's own loader is a stub, as an installed husky leaves it
  const dirHooks = path.join(cwd, '.husky');
  fs.mkdirSync(path.join(dirHooks, '_'), { recursive: true });
  fs.writeFileSync(path.join(dirHooks, '_', 'husky.sh'), '');
  ['check.yalc.sh', 'check.timestamps.sh'].forEach((name) => {
    fs.copyFileSync(path.join(__dirname, name), path.join(dirHooks, name));
    fs.chmodSync(path.join(dirHooks, name), 0o755);
  });
  const preCommit = fs
    .readFileSync(path.join(__dirname, 'pre-commit'), 'utf-8')
    .split('\n')
    .filter(
      (line) =>
        !line.includes('check.timestamps.lock.sh') &&
        !line.includes('check.secrets.sh'),
    )
    .join('\n');
  fs.writeFileSync(path.join(dirHooks, 'pre-commit'), preCommit);
  fs.chmodSync(path.join(dirHooks, 'pre-commit'), 0o755);
  execSync('git config core.hooksPath .husky', { cwd });

  // stage the one file under test, then commit it as a human would
  fs.writeFileSync(path.join(cwd, input.file), input.content);
  execSync(`git add ${input.file}`, { cwd });
  const run = spawnSync(
    'git',
    [
      '-c',
      'user.name=bert',
      '-c',
      'user.email=bert@example.com',
      'commit',
      '-m',
      'lesson notes',
    ],
    { cwd },
  );
  return {
    status: run.status,
    stderr: run.stderr.toString('utf-8'),
    staged: execSync('git diff --cached --name-only', { cwd })
      .toString('utf-8')
      .trim(),
  };
};

/**
 * .what = mask each line git itself printed, keep the gate's own lines
 * .why = git's words vary by version and name a blob sha; the gate's words are the contract
 */
const asMaskedGitLines = (input: { text: string }): string =>
  input.text
    .split('\n')
    .flatMap((line) =>
      line.startsWith('💥') || line.startsWith('   ') || line === ''
        ? [line]
        : ['<a line from git>'],
    )
    .join('\n');

describe('check.timestamps', () => {
  given('[case1] a staged markdown file that carries a timestamp', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-stamp',
          file: 'lessons.md',
          content: `# sandpine lessons\n\nbook-a-lesson reminder sent ${STAMP}\n`,
        }),
      );

      then('it exits 2, a constraint', () => {
        expect(result.status).toEqual(2);
      });

      then('it names the class, the file, and the line, on stderr', () => {
        expect(result.stderr).toContain('✋ ConstraintError:');
        expect(result.stderr).toContain('file: lessons.md:3');
        expect(result.stdout).toEqual('');
      });

      then('it prints the line number only, never the matched line', () => {
        expect(result.stderr).not.toContain('book-a-lesson reminder');
        expect(result.stderr).not.toContain(STAMP);
      });

      then('the words a human reads are pinned', () => {
        expect(result.stderr).toMatchSnapshot();
      });
    });
  });

  given('[case2] a staged markdown file that carries only a datestamp', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-date',
          file: 'lessons.md',
          content: '# sandpine lessons\n\npushed_at: 2026-09-29\n',
        }),
      );

      then('it exits 0 and says naught', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });
  });

  given('[case3] a staged .ts file that carries a timestamp', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-ts',
          file: 'lesson.ts',
          content: `export const bookedAt = '${STAMP}';\n`,
        }),
      );

      then('it exits 2, since no file kind is exempt', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('file: lesson.ts:1');
      });
    });
  });

  given('[case4] a staged file whose blob git cannot read', () => {
    when('[t0] the gate runs', () => {
      const result = useThen('it fails', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-unreadable',
          file: 'lessons.md',
          content: '# sandpine lessons\n',
          before: ({ cwd }) => {
            // drop the staged blob's object, so git show cannot read it
            const sha = execSync('git rev-parse :lessons.md', { cwd })
              .toString('utf-8')
              .trim();
            fs.rmSync(
              path.join(cwd, '.git', 'objects', sha.slice(0, 2), sha.slice(2)),
            );
          },
        }),
      );

      then('it exits 1, a malfunction', () => {
        expect(result.status).toEqual(1);
      });

      then('it names the class and the file, on stderr', () => {
        expect(result.stderr).toContain(
          '💥 MalfunctionError: check.timestamps could not read the staged blob',
        );
        expect(result.stderr).toContain('file: lessons.md');
        expect(result.stdout).toEqual('');
      });

      then('git says why, above the header', () => {
        const [lineGit] = result.stderr.split('\n');
        expect(lineGit).toContain('fatal:');
      });

      then('the words a human reads are pinned', () => {
        expect(asMaskedGitLines({ text: result.stderr })).toMatchSnapshot();
      });
    });
  });

  given('[case5] a staged file whose path is not ascii', () => {
    when('[t0] it carries only a datestamp', () => {
      const result = useThen('it passes', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-nonascii-date',
          file: 'lecciones-ñ.md',
          content: '# sandpine lecciones\n\npushed_at: 2026-09-29\n',
        }),
      );

      then('it exits 0 and says naught — git can read the path', () => {
        expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      });
    });

    when('[t1] it carries a timestamp', () => {
      const result = useThen('it halts', async () =>
        runGateOnStaged({
          slug: 'check-timestamps-nonascii-stamp',
          file: 'lecciones-ñ.md',
          content: `# sandpine lecciones\n\nsent ${STAMP}\n`,
        }),
      );

      then('it exits 2, and names the path as the human typed it', () => {
        expect(result.status).toEqual(2);
        expect(result.stderr).toContain('lecciones-ñ.md:3');
      });
    });
  });

  given('[case6] a real git commit, through this repo pre-commit', () => {
    when('[t0] the staged file carries a timestamp', () => {
      const result = useThen('the commit is refused', async () =>
        runCommitOnStaged({
          slug: 'check-timestamps-commit-stamp',
          file: 'lessons.md',
          content: `# sandpine lessons\n\nbook-a-lesson reminder sent ${STAMP}\n`,
        }),
      );

      then('the commit fails, and the gate says why', () => {
        expect(result.status).not.toEqual(0);
        expect(result.stderr).toContain(
          '✋ ConstraintError: timestamps are forbidden in tracked files',
        );
      });

      then('the file stays staged, uncommitted', () => {
        expect(result.staged).toEqual('lessons.md');
      });
    });

    when('[t1] the staged file carries only a datestamp', () => {
      const result = useThen('the commit lands', async () =>
        runCommitOnStaged({
          slug: 'check-timestamps-commit-date',
          file: 'lessons.md',
          content: '# sandpine lessons\n\npushed_at: 2026-09-29\n',
        }),
      );

      then('the commit succeeds, and naught is left staged', () => {
        expect(result.status).toEqual(0);
        expect(result.staged).toEqual('');
      });
    });
  });
});
